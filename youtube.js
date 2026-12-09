// BK Video Player — YouTube (runs in the main process)
//  • Stream: plays with YouTube's own player. A tiny local web page (http://127.0.0.1) hosts the
//    player, because YouTube's player does not work inside a page opened from a file.
//  • Download: saves the video with yt-dlp (fetched from its official GitHub page on first use and
//    kept up to date), then it plays like any other file.
const { net } = require('electron');
const http = require('http');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { spawn } = require('child_process');

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
// a channel's live page — whatever it streams live at that moment (as in BK Audio Player):
// youtube.com/channel/UC…/live · /@name/live · /c/name/live · /user/name/live → the page's address, or ''
// (the same in main.js and the window)
const LIVE_PAGE_RE = /^https?:\/\/(?:www\.|m\.)?youtube\.com\/((?:@[\w.-]+|channel\/[\w-]+|c\/[\w.-]+|user\/[\w.-]+))\/live\/?(?:[?#].*)?$/i;
function liveLinkOf(text) {
  let t = String(text || '').trim();
  if (t && !/^https?:/i.test(t)) t = 'https://' + t;
  const m = LIVE_PAGE_RE.exec(t);
  return m ? `https://www.youtube.com/${m[1]}/live` : '';
}
const isWin = process.platform === 'win32';

function parseTime(t) {
  if (!t) return 0;
  if (/^\d+$/.test(t)) return +t;
  const m = String(t).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
}
// understands youtube.com/watch?v=…, youtu.be/…, /shorts/…, /live/…, /embed/…, playlists
function parseUrl(u) {
  const live = liveLinkOf(u);
  if (live) return { id: null, list: null, playlist: false, live, start: 0, url: live };   // a channel's live page
  let url;
  try { url = new URL(String(u).trim()); } catch { return null; }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  let id = null;
  const list = url.searchParams.get('list');
  if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') id = url.searchParams.get('v');
    else { const m = url.pathname.match(/^\/(shorts|live|embed|v)\/([^/?#]+)/); if (m) id = m[2]; }
  } else return null;
  if (id && !ID_RE.test(id)) id = null;
  if (!id && !list) return null;
  return { id, list, playlist: !id && !!list, start: parseTime(url.searchParams.get('t') || url.searchParams.get('start')), url: url.href };
}

class YouTube {
  constructor(userDir, getFfmpeg, notify) {
    this.binDir = path.join(userDir, 'bin');
    this.bin = path.join(this.binDir, isWin ? 'yt-dlp.exe' : 'yt-dlp');
    this.getFfmpeg = getFfmpeg;
    this.notify = notify;             // (event) => send to the control window
    this.jobs = new Map();            // id -> { proc, cancelled }
    this.nextJob = 1;
    this.port = 0;
    this.installing = null;
  }

  // ---------- local page that hosts YouTube's player ----------
  startServer(hostFile) {
    return new Promise((resolve) => {
      const srv = http.createServer((req, res) => {
        if (req.method === 'GET' && req.url.split('?')[0] === '/yt.html') {
          fs.readFile(hostFile, (err, buf) => {
            if (err) { res.writeHead(500); res.end(); return; }
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end(buf);
          });
        } else { res.writeHead(404); res.end(); }
      });
      srv.on('error', () => resolve(0));
      srv.listen(0, '127.0.0.1', () => { this.port = srv.address().port; resolve(this.port); });
    });
  }
  get base() { return this.port ? `http://127.0.0.1:${this.port}` : ''; }

  // ---------- yt-dlp ----------
  get installed() { return fs.existsSync(this.bin); }
  asset() {
    if (isWin) return 'yt-dlp.exe';
    if (process.platform === 'darwin') return 'yt-dlp_macos';
    return process.arch === 'arm64' ? 'yt-dlp_linux_aarch64' : 'yt-dlp_linux';
  }
  async ensure(job) {
    if (this.installed) return this.bin;
    if (!this.installing) {
      this.installing = (async () => {
        if (job) this.notify({ job, state: 'setup', text: 'Getting the YouTube downloader (one time only)…' });
        const res = await net.fetch(`https://github.com/yt-dlp/yt-dlp/releases/latest/download/${this.asset()}`);
        if (!res.ok) throw new Error(`Could not get the YouTube downloader (HTTP ${res.status})`);
        const buf = Buffer.from(await res.arrayBuffer());
        await fsp.mkdir(this.binDir, { recursive: true });
        await fsp.writeFile(this.bin + '.part', buf);
        await fsp.rename(this.bin + '.part', this.bin);
        if (!isWin) await fsp.chmod(this.bin, 0o755);
        return this.bin;
      })().finally(() => { this.installing = null; });
    }
    return this.installing;
  }
  run(args, onLine) {
    return new Promise((resolve) => {
      let out = '', err = '', buf = { o: '', e: '' };
      let p;
      try { p = spawn(this.bin, args, { windowsHide: true }); } catch (e) { resolve({ code: -1, out, err: String(e) }); return; }
      const feed = (k, d) => {
        const s = d.toString();
        if (k === 'o') out += s; else err += s;
        if (!onLine) return;
        buf[k] += s;
        const lines = buf[k].split(/\r?\n|\r/);
        buf[k] = lines.pop();
        lines.forEach(l => onLine(l));
      };
      p.stdout.on('data', d => feed('o', d));
      p.stderr.on('data', d => feed('e', d));
      p.on('error', (e) => resolve({ code: -1, out, err: err + String(e) }));
      p.on('close', (code) => { if (onLine) { if (buf.o) onLine(buf.o); if (buf.e) onLine(buf.e); } resolve({ code, out, err, proc: p }); });
      if (onLine) onLine.proc = p;
      this.lastProc = p;
    });
  }
  async version() {
    if (!this.installed) return '';
    const r = await this.run(['--version']);
    return (r.out || '').trim();
  }
  async update() {
    await this.ensure();
    const r = await this.run(['-U']);
    const lines = (r.out + '\n' + r.err).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    return lines[lines.length - 1] || 'Done';
  }

  // ---------- what is behind a link (title / playlist items) ----------
  async oembed(id) {
    try {
      const res = await net.fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`);
      if (!res.ok) return null;
      const j = await res.json();
      return { title: j.title, author: j.author_name };
    } catch { return null; }
  }
  // a channel's live page (…/channel/UC…/live, …/@name/live): what it streams live now →
  // { id, title, channel, live, upcoming } or { error } (not live now: "The channel is not live now")
  async liveNow(link) {
    const url = liveLinkOf(link);
    if (!url) return { error: 'That is not a YouTube channel’s live page (…/channel/…/live or …/@name/live)' };
    try { await this.ensure(); } catch (e) { return { error: e.message }; }
    const r = await this.run(['--flat-playlist', '--ignore-errors', '--ignore-no-formats-error', '--skip-download', '--no-warnings',
      '-O', '%(.{id,title,channel,uploader,live_status})j', url]);
    let v = null;
    for (const l of String(r.out || '').split(/\r?\n/)) {
      if (!l.trim().startsWith('{')) continue;
      try { const j = JSON.parse(l); if (ID_RE.test(j.id || '')) { v = j; break; } } catch {}
    }
    const err = lastError(r.err);
    if (!v) return { link: url, error: /not (currently )?live|is not live|no live|offline/i.test(err) ? 'The channel is not live now' : friendly(err || 'YouTube did not answer') };
    return { link: url, id: v.id, title: v.title || '', channel: v.channel || v.uploader || '', live: v.live_status === 'is_live', upcoming: v.live_status === 'is_upcoming' };
  }
  async resolve(link) {
    const p = parseUrl(link);
    if (!p) return { error: 'This is not a YouTube link' };
    if (p.live) {                      // a channel's live page: what it streams live now (kept with its channel)
      const v = await this.liveNow(p.live);
      if (!v.id || !(v.live || v.upcoming)) return { error: v.error || 'The channel is not live now' };
      return { items: [{ id: v.id, title: v.title || `YouTube live ${v.id}`, author: v.channel, live: true, ch: p.live }] };
    }
    if (!p.playlist) {
      const o = await this.oembed(p.id);
      return { items: [{ id: p.id, title: o ? o.title : `YouTube video ${p.id}`, author: o ? o.author : '', start: p.start }] };
    }
    try { await this.ensure(); } catch (e) { return { error: e.message }; }
    const r = await this.run(['--flat-playlist', '-J', '--no-warnings', p.url]);
    try {
      const j = JSON.parse(r.out);
      const items = (j.entries || []).filter(e => e && ID_RE.test(e.id || ''))
        .map(e => ({ id: e.id, title: e.title || `YouTube video ${e.id}`, author: e.channel || e.uploader || j.uploader || '' }));
      if (!items.length) return { error: 'This playlist is empty or private' };
      return { items, playlist: j.title || 'Playlist' };
    } catch { return { error: lastError(r.err) || 'Could not read this playlist' }; }
  }

  // ---------- download ----------
  download(link, { dir, quality = '1080' }) {
    const job = this.nextJob++;
    const p = parseUrl(link);
    const info = { proc: null, cancelled: false };
    this.jobs.set(job, info);
    (async () => {
      if (!p) throw new Error('This is not a YouTube link');
      await this.ensure(job);
      if (info.cancelled) throw new Error('Cancelled');
      await fsp.mkdir(dir, { recursive: true });
      const audioOnly = quality === 'audio';   // just the sound, saved as MP3
      const q = quality === 'best' ? '' : `[height<=${parseInt(quality, 10) || 1080}]`;
      // prefer H.264 + AAC in MP4: plays directly, smooth on every computer
      const fmt = `bv*${q}[vcodec^=avc1]+ba[ext=m4a]/bv*${q}[ext=mp4]+ba[ext=m4a]/bv*${q}+ba/b${q}/b`;
      const args = ['--newline', '--no-colors', '--progress', '--no-mtime', '--windows-filenames',
        ...(audioOnly ? ['-f', 'ba[ext=m4a]/ba/b', '-x', '--audio-format', 'mp3', '--audio-quality', '192K', '--embed-metadata']
                      : ['-f', fmt, '--merge-output-format', 'mp4']),
        '-o', path.join(dir, '%(title).120B [%(id)s].%(ext)s'),
        '--print', 'after_move:%(filepath)j',
        '--progress-template', 'download:BKPROG %(progress._percent_str)s|%(progress._eta_str)s|%(info.playlist_index)s|%(info.n_entries)s|%(info.title)j',
        p.playlist ? '--yes-playlist' : '--no-playlist'];
      const ff = this.getFfmpeg();
      if (ff) args.push('--ffmpeg-location', ff);
      args.push(p.url);
      const files = [];
      let lastErr = '', last = 0;
      const onLine = (line) => {
        const l = line.trim(); if (!l) return;
        const m = l.match(/BKPROG\s+([\d.]+)%\|([^|]*)\|([^|]*)\|([^|]*)\|(.*)$/);
        if (m) {
          if (Date.now() - last < 400) return;
          last = Date.now();
          const idx = parseInt(m[3], 10), n = parseInt(m[4], 10);
          let title = m[5].trim(); try { title = JSON.parse(title); } catch {}
          this.notify({ job, state: 'downloading', progress: Math.min(100, +m[1]), eta: m[2].trim(), title: String(title || ''), index: isNaN(idx) ? 0 : idx, count: isNaN(n) ? 0 : n });
          return;
        }
        if (l.startsWith('"')) { try { const f = JSON.parse(l); if (path.isAbsolute(f) && fs.existsSync(f)) { files.push(f); return; } } catch {} }
        if (/^ERROR:/i.test(l)) { lastErr = l.replace(/^ERROR:\s*/i, ''); return; }
        if (/^\[(Merger|ExtractAudio|VideoConvertor|FixupM3u8|MoveFiles)\]/.test(l)) { this.notify({ job, state: 'finishing', progress: 100 }); return; }
        if (path.isAbsolute(l) && fs.existsSync(l)) files.push(l);
      };
      const runP = this.run(args, onLine);
      info.proc = onLine.proc;
      const r = await runP;
      if (info.cancelled) throw new Error('Cancelled');
      if (!files.length && p.id) {   // already downloaded before → find it
        const hit = (await fsp.readdir(dir).catch(() => [])).find(f => f.includes(`[${p.id}]`) && !/\.(part|ytdl|temp)$/.test(f));
        if (hit) files.push(path.join(dir, hit));
      }
      if (!files.length) throw new Error(lastErr || lastError(r.err) || 'The download did not finish');
      this.notify({ job, state: 'done', files });
    })().catch((e) => {
      this.notify({ job, state: info.cancelled ? 'cancelled' : 'failed', error: friendly(e.message) });
    }).finally(() => this.jobs.delete(job));
    return job;
  }
  cancel(job) {
    const info = this.jobs.get(job);
    if (!info) return false;
    info.cancelled = true;
    const p = info.proc;
    if (p && p.pid) {
      if (isWin) spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true });
      else { try { p.kill('SIGTERM'); } catch {} }
    }
    return true;
  }
  killAll() { for (const job of this.jobs.keys()) this.cancel(job); }
}
function lastError(text) {
  const l = String(text || '').split(/\r?\n/).filter(x => /ERROR/i.test(x)).pop();
  return l ? l.replace(/^.*?ERROR:\s*/i, '') : '';
}
function friendly(msg) {
  if (/Private video|Sign in to confirm your age|members-only|This video is unavailable/i.test(msg)) return 'This video is private, age-restricted or unavailable';
  if (/getaddrinfo|ENOTFOUND|network|timed out|Connection/i.test(msg)) return 'No internet connection';
  if (/Sign in to confirm you.re not a bot/i.test(msg)) return 'YouTube asked to confirm you are not a bot — try again later or update the downloader in Settings';
  return msg;
}

module.exports = { YouTube, parseUrl, liveLinkOf, LIVE_PAGE_RE };
