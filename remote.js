// BK Video Player — remote control over HTTP (the same as in BK Audio Player)
//   Stream Deck (or any app) on this PC:  http://127.0.0.1:PORT/api/next?k=KEY
//   Phone / tablet on the same Wi-Fi:     http://PC-ADDRESS:PORT/?k=KEY  (when "allow Wi-Fi" is on)
// Simple commands (Stream Deck): playpause play pause next prev stop fade volup voldown mute shuffle loop stopeach
//                                volume?v=0-100   seek?s=SECONDS   jump?s=±SECONDS (e.g. -10 = 10 seconds back)
//   video screen / Studio:       take black picture auto cut fadeon towindow   screen?n=N (0 = window, 1-9 = Screen N)
//                                preview?d=next|prev (show the next / previous queue item in the preview)
// The phone page also opens at /phone/
// Full remote (the phone / tablet page in remote-ui/):
//   /api/events  live updates (Server-Sent Events: the player pushes its state, the page reconnects by itself)
//   /api/q/NAME  requests answered by the player (queue, search, folders, playlists, actions…)
const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');

const COMMANDS = ['playpause', 'play', 'pause', 'next', 'prev', 'stop', 'fade', 'volup', 'voldown', 'mute', 'shuffle', 'loop', 'stopeach', 'volume', 'seek', 'jump',
  'take', 'black', 'picture', 'auto', 'cut', 'fadeon', 'towindow', 'screen', 'preview'];
const UI = path.join(__dirname, 'remote-ui');
const FILES = {             // the page's own files (no secrets in them: served without the key)
  '/app.js': [path.join(UI, 'app.js'), 'text/javascript; charset=utf-8'],
  '/app.css': [path.join(UI, 'app.css'), 'text/css; charset=utf-8'],
  '/icon.png': [path.join(__dirname, 'renderer', 'icon.png'), 'image/png'],
};
let server = null;
let state = {};
let current = null;   // { port, lan, key }
let ask = async () => ({ ok: false, error: 'the player is not ready' });
const clients = new Set();   // open live-update connections

// The PC's networks with their names, the one a phone most likely shares first (Wi-Fi / cable / VLAN before
// VPNs, ZeroTier, audio networks like Dante and virtual adapters). The user can pick another in Settings.
const VIRTUAL = /zerotier|tailscale|vpn|wireguard|virtual|vmware|vbox|vethernet|hyper-v|wsl|docker|loopback|bluetooth|dante|npcap|^tap|^tun|^utun|bridge|awdl|llw/i;
const PHYSICAL = /wi-?fi|wlan|wireless|ethernet|^eth|^en\d|^wl|lan/i;
function lanNets(opts) {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const i of list || []) {
      if (!i || i.family !== 'IPv4' || i.internal) continue;
      let score = 0;
      if (PHYSICAL.test(name)) score += 2;
      if (VIRTUAL.test(name)) score -= 3;
      if (/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)) score += 1;
      if (/^169\.254\./.test(i.address)) score -= 5;          // self-assigned: not really on a network
      out.push({ name, ip: i.address, url: `http://${i.address}:${opts.port}/?k=${opts.key}`, score });
    }
  }
  return out.sort((a, b) => b.score - a.score).map(({ score, ...n }) => n);
}
function urls(opts) {
  const list = [`http://127.0.0.1:${opts.port}/?k=${opts.key}`];
  if (opts.lan) for (const n of lanNets(opts)) list.push(n.url);
  return list;
}
const info = (opts) => ({ on: true, urls: urls(opts), nets: opts.lan ? lanNets(opts) : [] });

function stop() {
  return new Promise((resolve) => {
    if (!server) return resolve();
    const s = server; server = null; current = null;
    for (const c of clients) { try { c.end(); } catch {} }
    clients.clear();
    s.close(() => resolve());
    try { s.closeAllConnections(); } catch {}
    setTimeout(resolve, 500);
  });
}
// sendCommand(cmd, arg): simple commands; askPlayer(name, params) → Promise of the player's answer
async function start(opts, sendCommand, askPlayer) {
  await stop();
  if (askPlayer) ask = askPlayer;
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => handle(req, res, opts, sendCommand));
    s.on('error', (err) => resolve({ on: false, error: err.code === 'EADDRINUSE' ? `Port ${opts.port} is already in use` : err.message }));
    // only this PC can reach it, unless phones on the Wi-Fi are allowed
    s.listen(opts.port, opts.lan ? '0.0.0.0' : '127.0.0.1', () => {
      server = s; current = opts;
      resolve(info(opts));
    });
  });
}
function status() { return current ? info(current) : { on: false }; }
// the player's state: kept for /api/status and pushed at once to every open phone / tablet
function setState(s) {
  state = s || {};
  if (!clients.size) return;
  const msg = `event: state\ndata: ${JSON.stringify(state)}\n\n`;
  for (const c of clients) { try { c.write(msg); } catch {} }
}
// a message from the player ("Black screen: on", "Added 3 videos…"): shown on every open phone / tablet too
function toast(msg) {
  if (!clients.size || !msg) return;
  const ev = `event: toast\ndata: ${JSON.stringify({ msg: String(msg).slice(0, 300) })}\n\n`;
  for (const c of clients) { try { c.write(ev); } catch {} }
}

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req, limit = 200000) {
  return new Promise((resolve) => {
    let size = 0; const parts = [];
    req.on('data', (d) => { size += d.length; if (size > limit) { req.destroy(); resolve(''); } else parts.push(d); });
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
    req.on('error', () => resolve(''));
  });
}
// the value a simple command takes from its link (?v= volume, ?s= seconds, ?n= screen, ?d= direction)
function commandArg(cmd, q) {
  if (cmd === 'volume') return Number(q.get('v'));
  if (cmd === 'seek' || cmd === 'jump') return Number(q.get('s'));
  if (cmd === 'screen') return Number(q.get('n'));
  if (cmd === 'preview') return q.get('d') === 'prev' ? 'prev' : 'next';
  return undefined;
}
function handle(req, res, opts, sendCommand) {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, { ok: false }); }
  if (url.pathname === '/favicon.ico') return send(res, 204, '');
  const file = FILES[url.pathname];
  if (file) { try { return send(res, 200, fs.readFileSync(file[0]), file[1]); } catch { return send(res, 404, ''); } }
  // the page itself has no secrets: it takes the key from the link, or the one this phone remembered;
  // everything it asks (/api/…) still needs the key
  if (url.pathname === '/' || url.pathname === '/remote' || url.pathname === '/phone' || url.pathname === '/phone/') {
    try { return send(res, 200, fs.readFileSync(path.join(UI, 'index.html')), 'text/html; charset=utf-8'); } catch { return send(res, 500, 'remote page missing', 'text/plain'); }
  }
  const key = url.searchParams.get('k') || req.headers['x-key'];
  if (String(key) !== String(opts.key)) return send(res, 403, url.pathname.startsWith('/api') ? { ok: false, error: 'wrong key' } : forbiddenPage(), url.pathname.startsWith('/api') ? undefined : 'text/html; charset=utf-8');
  if (url.pathname === '/api/status') return send(res, 200, { ok: true, ...state });
  if (url.pathname === '/api/events') {          // live updates for the phone / tablet page
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write(`retry: 2000\n\nevent: state\ndata: ${JSON.stringify(state)}\n\n`);
    clients.add(res);
    const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch {} }, 15000);
    req.on('close', () => { clearInterval(ping); clients.delete(res); });
    return;
  }
  if (url.pathname.startsWith('/api/q/')) {      // a request the player answers (see remoteHandlers in renderer/app.js)
    const name = url.pathname.slice(7);
    if (!/^[a-zA-Z]{1,30}$/.test(name)) return send(res, 400, { ok: false, error: 'bad request' });
    (async () => {
      let params = {};
      try {
        const body = req.method === 'POST' ? await readBody(req) : '';
        params = body ? JSON.parse(body) : JSON.parse(url.searchParams.get('p') || '{}');
      } catch { return send(res, 400, { ok: false, error: 'bad request' }); }
      let r;
      try { r = await ask(name, params && typeof params === 'object' ? params : {}); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
      send(res, 200, r || { ok: false });
    })();
    return;
  }
  const m = url.pathname.match(/^\/api\/([a-z]+)$/);
  if (m && COMMANDS.includes(m[1])) {
    sendCommand(m[1], commandArg(m[1], url.searchParams));
    return send(res, 200, { ok: true, command: m[1] });
  }
  return send(res, 404, { ok: false, error: 'unknown command', commands: COMMANDS });
}

function forbiddenPage() {
  return `<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;background:#0f1117;color:#e7e9ee;padding:24px">
  <h3>BK Video Player remote</h3><p>This link is missing the remote key, or the key was changed. Open BK Video Player → Settings → Remote control and scan the QR code shown there.</p></body>`;
}

module.exports = { start, stop, status, setState, toast, COMMANDS };
