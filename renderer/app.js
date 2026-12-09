/* BK Video Player — control window (library, queue, preview, controls) */
'use strict';
// `api` is provided by preload.js (contextBridge) as a global
// Settings lives in its own window; `$` also finds elements there while it is open
let settingsWin = null;
const $ = (s) => document.querySelector(s) || (settingsWin && !settingsWin.closed ? settingsWin.document.querySelector(s) : null);
const isMac = api.platform === 'darwin';

// ---------------- icons ----------------
const ICONS = {
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/>',
  prev: '<path d="M6 5v14"/><path d="M19 5 9 12l10 7z" fill="currentColor"/>',
  next: '<path d="M18 5v14"/><path d="M5 5l10 7-10 7z" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/>',
  fade: '<path d="M3 6h3l4 4 4 4h7"/><path d="M17 10l4 4-4 4"/>',
  shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  repeat1: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/><path d="M10.6 10.2 12.4 9v6.2" stroke-width="2.4"/>',
  vol: '<path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
  volLow: '<path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
  mute: '<path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>',
  speaker: '<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="14" r="4"/><circle cx="12" cy="6.5" r="1" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12l5 5 9-10" stroke-width="3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1" fill="currentColor"/><circle cx="3.5" cy="12" r="1" fill="currentColor"/><circle cx="3.5" cy="18" r="1" fill="currentColor"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  note: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="16" r="3" fill="currentColor"/>',
  grip: '<circle cx="9" cy="6" r="1.3" fill="currentColor"/><circle cx="15" cy="6" r="1.3" fill="currentColor"/><circle cx="9" cy="12" r="1.3" fill="currentColor"/><circle cx="15" cy="12" r="1.3" fill="currentColor"/><circle cx="9" cy="18" r="1.3" fill="currentColor"/><circle cx="15" cy="18" r="1.3" fill="currentColor"/>',
  headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z" fill="currentColor"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  heartFill: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z" fill="currentColor"/>',
  top: '<path d="M5 4h14"/><path d="M12 20V9"/><path d="M7 13l5-5 5 5"/>',
  bottom: '<path d="M5 20h14"/><path d="M12 4v11"/><path d="M7 11l5 5 5-5"/>',
  playNext: '<path d="M3 6h12M3 12h8M3 18h8"/><path d="M15 12v8l6-4z" fill="currentColor"/>',
  speed: '<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  folderOpen: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H7l-4 9z"/><path d="M3 19l3-8h16l-3 8z"/>',
  dot: '',
  chev: '<path d="M9 6l6 6-6 6" stroke-width="2.5"/>',
  playSmall: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  film: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
  windowIc: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  screenOff: '<rect x="3" y="4" width="18" height="12" rx="1.5" fill="currentColor" fill-opacity=".25"/><path d="M8 20h8M12 16v4"/><path d="M3 3l18 18"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 3.5V8h4.5"/>',
  take: '<path d="M4 12h14M13 6l6 6-6 6"/>',
  youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>',
  stopAfter: '<path d="M4 5.5v13l8.5-6.5z" fill="currentColor" stroke="none"/><rect x="15" y="5.5" width="5" height="13" rx="1" fill="currentColor" stroke="none"/>',
  removePlayed: '<path d="M3 6h13M3 11h13M3 16h7"/><path d="M14 16.5l2.6 2.6L21.5 14"/>',
  clearEnd: '<path d="M3 6h13M3 11h10M3 16h6"/><path d="M14.5 14.5l6 6M20.5 14.5l-6 6"/>',
  infinity: '<path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  reveal: '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
const icon = (name) => `<i data-icon="${name}">${svg(name)}</i>`;
function hydrateIcons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach(el => { if (!el.firstChild) el.innerHTML = svg(el.dataset.icon); });
}
function setIcon(btn, name) { const i = btn.querySelector('i[data-icon]'); i.dataset.icon = name; i.innerHTML = svg(name); }

// ---------------- helpers ----------------
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (s) => {
  if (!isFinite(s) || s < 0) return '0:00';
  s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
};
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
let toastTimer;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms); remoteNotify(msg); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function hashHue(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; }

const isPic = (t) => !!t && t.kind === 'image';
const isYT = (t) => !!t && t.kind === 'youtube';     // streamed from YouTube
const isDL = (t) => !!t && t.kind === 'ytdl';        // a YouTube download that is still running
const ytIdOf = (t) => String(t.path || '').replace(/^youtube:/, '');
// a YouTube live channel in a list (the library's "YouTube live", a playlist): kept by the channel's live page, it
// becomes what the channel streams live now when it is played or added to the queue (as in BK Audio Player)
const isChannel = (t) => !!(t && t.liveCh);
const isFile = (t) => !!t && !isYT(t) && !isDL(t) && !isChannel(t);
const nounFor = (list) => list.length && list.every(isPic) ? ['picture', 'pictures'] : list.some(isPic) ? ['item', 'items'] : ['video', 'videos'];
// m.live: a live broadcast (no length, no start point, no resume); m.ch: the channel's live page it came from —
// when the broadcast ends, the channel's next one (if it is live then) takes its place
const ytTrack = (m) => ({ path: 'youtube:' + m.id, url: 'youtube:' + m.id, name: m.title || 'YouTube video', ext: m.live ? 'LIVE' : 'YOUTUBE', root: 'YouTube', rootName: 'YouTube', rel: m.author || '', kind: 'youtube', startAt: m.live ? 0 : m.start || 0, ...(m.live ? { live: true } : {}), ...(m.ch ? { ch: m.ch } : {}) });
// a channel's live page (…/channel/UC…/live, …/@name/live) — the same in main.js / youtube.js
const LIVE_PAGE_RE = /^https?:\/\/(?:www\.|m\.)?youtube\.com\/((?:@[\w.-]+|channel\/[\w-]+|c\/[\w.-]+|user\/[\w.-]+))\/live\/?(?:[?#].*)?$/i;
function liveLinkOf(text) {
  let t = String(text || '').trim();
  if (t && !/^https?:/i.test(t)) t = 'https://' + t;
  const m = LIVE_PAGE_RE.exec(t);
  return m ? `https://www.youtube.com/${m[1]}/live` : '';
}
function channelLabel(url) { const m = /youtube\.com\/(?:channel\/|c\/|user\/)?([^/?#]+)\/live/i.exec(String(url || '')); return m ? decodeURIComponent(m[1]) : 'YouTube live'; }
const plural = (n, list) => { const w = nounFor(list); return `${n} ${n === 1 ? w[0] : w[1]}`; };
const sameUrl = (a, b) => { try { return decodeURI(a || '') === decodeURI(b || ''); } catch { return a === b; } };

// ---------------- state ----------------
const S = {
  folders: [],          // {path, enabled, tracks, scanning}
  queue: [],            // track objects (each queue entry is its own copy: it can have its own start point)
  current: -1,
  selected: -1,         // selected queue row
  loopMode: 'off',      // 'off' | 'all' | 'one'
  shuffle: false,
  shuffleNextT: null,   // with shuffle on: the entry that will play next (shown in the preview)
  seamless: false,      // no black gap when looping / going to the next item
  volume: 80, muted: false,
  theme: 'studio',
  ui: 'broadcast',      // layout: 'standard' (A) | 'broadcast' (B · Studio) | 'simple' (C)
  autoAdvance: true,    // play the next item by itself when one ends (off = play the current video and stop)
  clearEnd: false,      // clear the queue list when the last item has finished
  removePlayed: false,  // remove each item from the queue as soon as it has finished
  pgmMode: 'auto',      // program monitor: auto | video | frames
  outputDeviceId: 'default',
  fadeLen: 3,
  globalShortcuts: true,
  scope: null,          // {root, key} — library folder (key '') or subfolder (key 'A/B') to browse
  expanded: new Set(),  // open folders in the tree: 'root|key'
  favs: [], recent: [], counts: {}, resume: {},
  resumeLong: true,
  speed: 1,
  timeMode: 'left',
  show: {},
  uiZoom: 'auto',
  cueDeviceId: 'default', cueVolume: 80,   // preview sound ("Listen")
  layout: { leftPct: 34, leftPctStacked: 45, foldersPct: 40 },
  shuffleHistory: [],
  // video screen
  between: 'black', logo: '', fit: 'contain', mouseMode: 'lock', keepOnTop: false,
  transition: 'cut', fadeDur: 1,
  ftbLen: 1, ftbSound: true,     // fade to black / to the default picture: how long, and the sound with it
  pic: false, defPic: '', defPicFit: 'contain',   // PIC: the default picture is on the screen; the picture; its size   // how the picture changes on TAKE / next: cut or fade
  black: false,
  pvListen: false,
  // pictures & formats
  pictures: true, imageSecs: 10, prepareAhead: true, kindFilter: 'all',
  imageFit: 'contain', imageBg: 'black',   // pictures: size and background (each picture can have its own size)
  logoFit: 'contain', logoBg: 'black',     // the picture shown after a video ends
  // YouTube
  ytDir: '', ytQuality: '1080', ytLibrary: true, ytMeta: {}, ytMode: 'stream', ytWhere: 'end',
  ytChannels: [],       // YouTube live channels (Settings › YouTube): [{ url: the channel's live page, name }]
};
const durations = new Map();  // path -> seconds (videos)
const info = new Map();       // path -> details from FFmpeg (thumbnail, size, codecs…)
const asked = new Set();
const playable = new Map();   // path -> { state: native | ready | queued | converting | failed, url, progress }
let favSet = new Set();
let fading = false;
// Scheduler (see SCHEDULER below): the scheduled run playing now ({ id, after, interrupted, position, … }) or null
let schedRun = null, schedN = 0;
const inRun = (t, run = schedRun) => !!(t && t.sched && run && t.sched.run === run.id);
let posFrozen = false;        // stopped: the saved place stays as it was until something plays again
const shuffleDone = new Set(); // queue items already played in this shuffle round
let ffmpegOk = true;

// pictures stay on screen for a set time; in Studio (theme or layout) they stay until you press Next
const studioMode = () => S.theme === 'studio' || S.ui === 'broadcast';
// (a scheduled picture always shows for its time — also in Studio, where pictures otherwise wait for TAKE)
const imgDur = (t) => studioMode() && !(t && t.sched) ? 0 : (t && t.imgDur !== undefined && t.imgDur !== null ? t.imgDur : S.imageSecs) || (t && t.sched ? 10 : 0);
const durOf = (t) => isPic(t) ? imgDur(t) : t.live || isChannel(t) ? 0 : (durations.get(t.path) || 0);   // (a live stream has no length)
// a live stream is on the screen: its times are shown as LIVE (YouTube reports how long the broadcast has run)
const playingLive = () => { const t = S.queue[S.current]; return !!(t && t.live && player.src); };

// ================= THE PLAYER (the video plays in the video screen window) =================
// Works like an <audio>/<video> element, but every command goes to the video screen window.
const player = (() => {
  const et = new EventTarget();
  const fire = (n) => et.dispatchEvent(new Event(n));
  const P = {
    src: '', _ct: 0, _dur: NaN, _paused: true, _vol: 1, _rate: 1, _loop: false,
    get currentTime() { return this._ct; },
    set currentTime(t) { if (!this.src || !isFinite(t)) return; this._ct = Math.max(0, t); api.out.cmd({ cmd: 'seek', t: this._ct }); fire('seeking'); fire('timeupdate'); },
    get duration() { return this._dur; },
    get paused() { return this._paused; },
    get volume() { return this._vol; }, set volume(v) { this._vol = v; api.out.cmd({ cmd: 'volume', v }); },
    get loop() { return this._loop; }, set loop(v) { v = !!v; if (v === this._loop) return; this._loop = v; api.out.cmd({ cmd: 'loop', v }); },
    get playbackRate() { return this._rate; }, set playbackRate(v) { this._rate = v; api.out.cmd({ cmd: 'rate', v }); },
    set defaultPlaybackRate(v) {},
    load(url, o = {}) {
      this.src = url; this._ct = o.startAt || 0; this._dur = o.kind === 'image' ? (o.dur > 0 ? o.dur : NaN) : NaN;
      this._loop = !!o.loop;
      const autoplay = o.autoplay !== false;
      api.out.cmd({ cmd: 'load', url, startAt: o.startAt || 0, autoplay, volume: this._vol, rate: this._rate, loop: this._loop, title: o.title || '', kind: o.kind || 'video', dur: o.dur || 0, fit: o.fit || '' });
      if (autoplay !== !this._paused) { this._paused = !autoplay; fire(autoplay ? 'play' : 'pause'); }
      fire('timeupdate');
    },
    play() { if (!this.src) return Promise.resolve(); if (this._paused) { this._paused = false; fire('play'); } api.out.cmd({ cmd: 'play' }); return Promise.resolve(); },
    pause() { if (!this._paused) { this._paused = true; fire('pause'); } api.out.cmd({ cmd: 'pause' }); },
    stop() { api.out.cmd({ cmd: 'stop' }); this._ct = 0; if (!this._paused) { this._paused = true; fire('pause'); } fire('timeupdate'); },
    clear() { this.src = ''; this._ct = 0; this._dur = NaN; api.out.cmd({ cmd: 'clear' }); if (!this._paused) { this._paused = true; fire('pause'); } fire('timeupdate'); },
    setSinkId(id) { api.out.cmd({ cmd: 'sink', id }); return Promise.resolve(); },
    addEventListener: et.addEventListener.bind(et),
    removeEventListener: et.removeEventListener.bind(et),
  };
  api.out.onEvent((e) => {
    switch (e.type) {
      case 'time': if (P.src) { P._ct = e.t || 0; P._dur = isFinite(e.d) ? e.d : P._dur; } fire('timeupdate'); break;
      case 'meta': P._dur = isFinite(e.d) ? e.d : NaN; fire('loadedmetadata'); break;
      case 'play': if (P._paused) { P._paused = false; fire('play'); } break;
      case 'playing': if (P._paused) { P._paused = false; fire('play'); } fire('playing'); break;
      case 'pause': if (isFinite(e.t)) P._ct = e.t; if (!P._paused) { P._paused = true; fire('pause'); } break;
      case 'ended': if (!P._paused) { P._paused = true; fire('pause'); } fire('ended'); break;
      case 'advanced': P.src = e.url; P._ct = e.startAt || 0; P._paused = false; fire('advanced'); break;
      case 'error': if (e.url && P.src && !sameUrl(e.url, P.src)) return; P.lastError = e; fire('error'); break;
      case 'closed': if (!P._paused) { P._paused = true; fire('pause'); } break;
    }
  });
  return P;
})();

let initDone = false;   // never save before the saved settings/queue have been loaded
function saveNow() {
  if (!initDone) return;
  remoteNotify();       // a setting changed: phones / tablets see it at once (remote control)
  api.setConfig({
    folders: S.folders.map(f => ({ path: f.path, enabled: f.enabled })),
    queue: savedQueue().map(t => t.path),
    queueStarts: savedQueue().map(t => t.startAt || 0),
    queueDurs: savedQueue().map(t => (t.imgDur === undefined ? null : t.imgDur)),
    queueFits: savedQueue().map(t => t.imgFit || ''),
    // (scheduled videos only visit the queue: during them the interrupted video is the one remembered)
    current: savedQueue().indexOf(S.queue[S.current]?.sched && schedRun ? schedRun.interrupted : S.queue[S.current]),
    position: S.queue[S.current]?.sched ? (schedRun ? schedRun.position : 0) : (player.currentTime || 0),
    ytDir: S.ytDir, ytQuality: S.ytQuality, ytLibrary: S.ytLibrary, ytMeta: S.ytMeta, ytMode: S.ytMode, ytWhere: S.ytWhere, ytChannels: S.ytChannels,
    queueLive: savedQueue().map(t => (isYT(t) && t.live ? (t.ch || 1) : 0)),     // live broadcasts (and the channel each came from)
    loopMode: S.loopMode, shuffle: S.shuffle, seamless: S.seamless, ui: S.ui, autoAdvance: S.autoAdvance, clearEnd: S.clearEnd, removePlayed: S.removePlayed, pgmMode: S.pgmMode, volume: S.volume, muted: S.muted, theme: S.theme,
    outputDeviceId: S.outputDeviceId, fadeLen: S.fadeLen, expanded: [...S.expanded],
    favs: S.favs, recent: S.recent, counts: S.counts, resume: S.resume, resumeLong: S.resumeLong, speed: S.speed, timeMode: S.timeMode, show: S.show, uiZoom: S.uiZoom, settingsBounds: S.settingsBounds,
    cueDeviceId: S.cueDeviceId, cueVolume: S.cueVolume, globalShortcuts: S.globalShortcuts, layout: S.layout,
    between: S.between, logo: S.logo, fit: S.fit, mouseMode: S.mouseMode, keepOnTop: S.keepOnTop, transition: S.transition, fadeDur: S.fadeDur, ftbLen: S.ftbLen, ftbSound: S.ftbSound, defPic: S.defPic, defPicFit: S.defPicFit,
    pictures: S.pictures, imageSecs: S.imageSecs, imageFit: S.imageFit, imageBg: S.imageBg, logoFit: S.logoFit, logoBg: S.logoBg, prepareAhead: S.prepareAhead, kindFilter: S.kindFilter,
  });
}
const savedQueue = () => S.queue.filter(t => !isDL(t) && !t.sched);
const save = debounce(saveNow, 300);

// ================= THEME =================
function applyTheme(t) {
  const wasStudio = studioMode();
  S.theme = t;
  const app = $('#app');
  [...app.classList].filter(c => c.startsWith('theme-')).forEach(c => app.classList.remove(c));
  app.classList.add('theme-' + t);
  $('#themeSelect').value = t;
  $('#themeCards').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.theme === t));
  syncSettingsTheme();
  // Studio: pictures on the screen stay until you press Next
  if (wasStudio !== studioMode()) studioModeChanged();
  renderQueue();
  showNowPlaying();
  renderPlayOn();
  save();
}

// ================= LAYOUT / SPLITTERS =================
const split = $('#split'), leftBox = $('#leftBox'), foldersPane = $('#foldersPane');
let stacked = false;
function applyLayout() {
  stacked = window.innerWidth < 480 || (window.innerWidth < 640 && window.innerHeight > window.innerWidth);
  split.classList.toggle('stacked', stacked);
  leftBox.style.flexBasis = (stacked ? S.layout.leftPctStacked : S.layout.leftPct) + '%';
  foldersPane.style.flexBasis = S.layout.foldersPct + '%';
}
function dragSplitter(el, onMove, cursorClass) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    el.classList.add('drag');
    const cls = typeof cursorClass === 'function' ? cursorClass() : cursorClass;
    document.body.classList.add('resizing', cls);
    const move = (ev) => onMove(ev);
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.classList.remove('drag');
      document.body.classList.remove('resizing', cls);
      save();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up, { once: true });
    el.addEventListener('pointercancel', up, { once: true });
  });
}
dragSplitter($('#mainSplitter'), (ev) => {
  const r = split.getBoundingClientRect();
  if (stacked) {
    const min = 120 / r.height * 100;
    S.layout.leftPctStacked = clamp((ev.clientY - r.top) / r.height * 100, min, 100 - min);
  } else {
    const min = 220 / r.width * 100;
    S.layout.leftPct = clamp((ev.clientX - r.left) / r.width * 100, min, 100 - Math.max(min, 340 / r.width * 100));
  }
  applyLayout();
}, () => stacked ? 'resizing-row' : 'resizing-col');
dragSplitter($('#leftSplitter'), (ev) => {
  const r = leftBox.getBoundingClientRect();
  const min = 80 / r.height * 100;
  S.layout.foldersPct = clamp((ev.clientY - r.top) / r.height * 100, min, 100 - Math.max(min, 130 / r.height * 100));
  applyLayout();
}, 'resizing-row');
$('#mainSplitter').addEventListener('dblclick', () => { S.layout.leftPct = 34; S.layout.leftPctStacked = 45; applyLayout(); save(); });
$('#leftSplitter').addEventListener('dblclick', () => { S.layout.foldersPct = 40; applyLayout(); save(); });
window.addEventListener('resize', applyLayout);

// ================= FOLDERS =================
async function addFolders(paths) {
  let added = 0;
  for (const p of paths) {
    if (S.folders.some(f => f.path === p)) continue;
    const f = { path: p, enabled: true, tracks: [], scanning: true };
    S.folders.push(f); added++;
    scan(f);
  }
  renderFolders(); save(); syncWatchers();
  if (added) toast(`Added ${added} folder${added > 1 ? 's' : ''}`);
}
async function scan(f) {
  f.scanning = true; renderFolders();
  let r = null;
  try { r = await api.scanFolder(f.path); } catch { r = []; }
  const wasMissing = f.missing;
  f.missing = r === null;           // folder / drive not available
  f.tracks = r || [];
  if (wasMissing && !f.missing) { syncWatchers(); toast(`${folderName(f.path)} is available again`); }
  f.tree = buildTree(f.tracks);
  f.scanning = false;
  if (S.scope && S.scope.root === f.path && S.scope.key && !findNode(f.tree, S.scope.key)) S.scope = null;
  renderFolders(); renderResults();
}
// ---- subfolder tree (built from the scanned song paths) ----
const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const relShow = (t) => (t.rel || '').split(/[\\/]/).filter(Boolean).join(' › ');
const relKey = (t) => (t.rel || '').split(/[\\/]/).filter(Boolean).join('/');
const expKey = (root, key) => root + '|' + key;
const isScoped = (root, key) => !!S.scope && S.scope.root === root && S.scope.key === key;
function buildTree(tracks) {
  const root = { name: '', key: '', count: 0, children: new Map() };
  for (const t of tracks) {
    root.count++;
    let node = root;
    for (const part of relKey(t).split('/').filter(Boolean)) {
      if (!node.children.has(part)) node.children.set(part, { name: part, key: node.key ? node.key + '/' + part : part, count: 0, children: new Map() });
      node = node.children.get(part);
      node.count++;
    }
  }
  return root;
}
function findNode(tree, key) {
  let node = tree;
  for (const part of key.split('/').filter(Boolean)) { node = node?.children.get(part); if (!node) return null; }
  return node;
}
const kids = (n) => [...n.children.values()].sort((a, b) => coll.compare(a.name, b.name));
const folderName = (p) => p.split(/[\\/]/).filter(Boolean).pop() || p;

function renderSubfolders(f, i, node, depth) {
  return kids(node).map(n => {
    const has = n.children.size > 0;
    const open = has && S.expanded.has(expKey(f.path, n.key));
    return `
    <div class="row subf ${f.enabled ? '' : 'off'} ${isScoped(f.path, n.key) ? 'scoped' : ''}" data-i="${i}" data-key="${esc(n.key)}"
         style="padding-left:${6 + depth * 18}px" title="${esc(n.key.replace(/\//g, ' › '))}\nClick to see what is in this folder">
      <span class="tw ${has ? '' : 'none'} ${open ? 'open' : ''}" data-act="expand" title="${has ? 'Show subfolders' : ''}">${has ? icon('chev') : ''}</span>
      <span class="ficon">${icon('folder')}</span>
      <div class="t"><div>${esc(n.name)}</div></div>
      <span class="count">${n.count}</span>
    </div>` + (open ? renderSubfolders(f, i, n, depth + 1) : '');
  }).join('');
}
function renderFolders() {
  const el = $('#folderList');
  const keepScroll = el.scrollTop;
  const collRow = (c, ic, label, n) => `
    <div class="row coll ${S.scope?.coll === c ? 'scoped' : ''}" data-coll="${c}" title="Click to see ${label.toLowerCase()}">
      <span class="tw none"></span><span class="ficon coll-ic">${icon(ic)}</span>
      <div class="t"><div>${label}</div></div><span class="count">${n}</span>
    </div>`;
  const parts = [
    isShown('fav') && collRow('fav', 'heartFill', 'Favourites', S.favs.length),
    isShown('recent') && collRow('recent', 'clock', 'Recently played', S.recent.length),
    isShown('most') && collRow('most', 'chart', 'Most played', Object.keys(S.counts).length),
    isShown('live') && collRow('live', 'youtube', 'YouTube live', (S.ytChannels || []).length),
  ].filter(Boolean);
  const colls = parts.length ? parts.join('') + `<div class="coll-sep"></div>` : '';
  if (!S.folders.length) {
    el.innerHTML = colls + `<div class="empty">No folders yet.<br>Click <b>Add</b> or drop a folder here.</div>`;
    return;
  }
  el.innerHTML = colls + S.folders.map((f, i) => {
    const has = !!f.tree && f.tree.children.size > 0;
    const open = has && S.expanded.has(expKey(f.path, ''));
    return `
    <div class="row folder ${f.enabled ? '' : 'off'} ${f.missing ? 'missing' : ''} ${isScoped(f.path, '') ? 'scoped' : ''}" data-i="${i}" data-key="" title="${esc(f.path)}\nClick to see only this folder">
      <span class="tw ${has ? '' : 'none'} ${open ? 'open' : ''}" data-act="expand" title="${has ? 'Show subfolders' : ''}">${has ? icon('chev') : ''}</span>
      <span class="chk ${f.enabled ? 'on' : ''}" data-act="toggle" title="Include in search">${f.enabled ? icon('check') : ''}</span>
      <span class="ficon">${icon('folder')}</span>
      <div class="t"><div>${esc(folderName(f.path))}</div><div class="sub">${f.missing ? 'Not found — is the drive connected?' : esc(f.path)}</div></div>
      ${f.scanning ? `<span class="count"><i data-icon="refresh" class="spin" style="width:11px;height:11px">${svg('refresh')}</i></span>` : `<span class="count">${f.missing ? '!' : f.tracks.length}</span>`}
      <span class="acts">
        <button class="icon-btn" data-act="rescan" title="Rescan">${icon('refresh')}</button>
        <button class="icon-btn" data-act="remove" title="Remove from library (files are not deleted)">${icon('x')}</button>
      </span>
    </div>` + (open ? renderSubfolders(f, i, f.tree, 1) : '');
  }).join('');
  el.scrollTop = keepScroll;
}
$('#folderList').addEventListener('click', (e) => {
  const cr = e.target.closest('.coll');
  if (cr) { S.scope = S.scope?.coll === cr.dataset.coll ? null : { coll: cr.dataset.coll }; renderFolders(); renderResults(); return; }
  const row = e.target.closest('.folder, .subf'); if (!row) return;
  const i = +row.dataset.i, f = S.folders[i], key = row.dataset.key || '';
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'expand') {
    if (e.target.closest('.tw.none')) return;
    const k = expKey(f.path, key);
    S.expanded.has(k) ? S.expanded.delete(k) : S.expanded.add(k);
    renderFolders(); save(); return;
  }
  if (act === 'toggle') { f.enabled = !f.enabled; if (!f.enabled && S.scope?.root === f.path) S.scope = null; }
  else if (act === 'rescan') { scan(f); return; }
  else if (act === 'remove') { removeFolder(i); return; }
  else {
    S.scope = isScoped(f.path, key) ? null : { root: f.path, key };
    if (S.scope) {
      f.enabled = true;
      // opening a folder to browse it also shows its subfolders
      if (row.querySelector('.tw:not(.none)')) S.expanded.add(expKey(f.path, key));
    }
  }
  renderFolders(); renderResults(); save();
});
$('#addFolderBtn').onclick = async () => addFolders(await api.pickFolders());
$('#rescanBtn').onclick = () => { S.folders.forEach(scan); toast('Rescanning folders…'); };

// ================= DETAILS & THUMBNAILS (read by FFmpeg in the background) =================
function ensureInfo(t, urgent = false) {
  if (!t || info.has(t.path) || asked.has(t.path)) return;
  if (isYT(t)) { info.set(t.path, { thumb: `https://i.ytimg.com/vi/${ytIdOf(t)}/mqdefault.jpg` }); return; }
  if (isDL(t)) return;
  if (isChannel(t)) { info.set(t.path, {}); return; }     // a live channel: nothing to read until it plays
  asked.add(t.path);
  api.media.info(t.path, urgent).then((inf) => {
    inf = inf || {};
    info.set(t.path, inf);
    if (inf.duration && !isPic(t)) durations.set(t.path, inf.duration);
    applyInfo(t.path);
  }).catch(() => info.set(t.path, {}));
}
// loading="lazy": thumbnails of rows scrolled out of sight are not loaded or kept in memory
const thumbImg = (t) => { const inf = info.get(t.path); return inf && inf.thumb ? `<img src="${esc(inf.thumb)}" alt="" decoding="async" loading="lazy">` : ''; };
const thumbHtml = (t) => isChannel(t) ? `<span class="thumb ytt" title="YouTube live channel — plays what the channel streams live now"></span>`
  : `<span class="thumb ${isPic(t) ? 'pic' : ''} ${isYT(t) || isDL(t) ? 'ytt' : ''}">${thumbImg(t)}${isYT(t) ? '<span class="yt-badge">▶</span>' : ''}</span>`;
const LIVE_TAG = '<span class="live-tag">LIVE</span>';
const durText = (t) => isChannel(t) || t.live ? '' : isDL(t) ? '' : isPic(t) ? (imgDur(t) ? fmtTime(imgDur(t)) : '∞') : (durations.get(t.path) ? fmtTime(durations.get(t.path)) : '');
const metaText = (t) => {
  const inf = info.get(t.path) || {};
  if (isDL(t)) return 'Downloading from YouTube…';
  const parts = [isYT(t) ? 'YouTube (stream)' : t.ext];
  if (inf.width && inf.height) parts.push(`${inf.width}×${inf.height}`);
  if (isYT(t) && t.rel) parts.push(t.rel);
  if (!isPic(t) && durations.get(t.path)) parts.push(fmtTime(durations.get(t.path)));
  if (isPic(t)) parts.push(imgDur(t) ? `shows for ${fmtTime(imgDur(t))}` : 'stays until Next');
  return parts.join(' · ');
};
function applyInfo(p) {
  const inf = info.get(p) || {};
  document.querySelectorAll('.row[data-path]').forEach((row) => {
    if (row.dataset.path !== p) return;
    const th = row.querySelector('.thumb');
    if (th && inf.thumb && !th.querySelector('img')) th.insertAdjacentHTML('afterbegin', `<img src="${esc(inf.thumb)}" alt="" decoding="async" loading="lazy">`);
    const d = row.querySelector('.dur');
    if (d && !d.textContent && inf.duration) d.textContent = fmtTime(inf.duration);
  });
  if (pvT && pvT.path === p) pvInfo();
  if (S.queue.some(t => t.path === p)) updateQueueTitleSoon();
  if (S.queue[S.current]?.path === p) showNowPlaying();
}

// ================= SEARCH / RESULTS =================
const RESULT_LIMIT = 400;
let results = [];
const kindOk = (t) => S.kindFilter === 'all' || (S.kindFilter === 'image') === isPic(t);
// ---- search ranking: names that START with the search word come first ----
//  1. the name starts with it                         "Shiva Shiva Om"
//  2. it starts after a track number like "075 "      "075 SHIVA BABA…"
//  3. a later word in the name starts with it         "Om Namah Shivaya"
//  4. it is inside a word of the name                 "Mahashivaratri"
//  5. only the folder name matches
// Same rank → the usual folder / name order.
const TRACK_NO = /^\s*[([]?\d{1,4}[)\]]?(?:[\s._-]+)(?=\S)/;
const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordStartRe = new Map();
function matchTier(name, q) {
  const n = name.toLowerCase();
  if (n.startsWith(q)) return 0;
  const stripped = n.replace(TRACK_NO, '');
  if (stripped !== n && stripped.startsWith(q)) return 1;
  let re = wordStartRe.get(q);
  if (!re) { re = new RegExp('(^|[^\\p{L}\\p{N}])' + reEsc(q), 'u'); wordStartRe.set(q, re); }
  if (re.test(n)) return 2;
  if (n.includes(q)) return 3;
  return 4;
}
function searchScore(t, terms) {
  const phrase = terms.join(' ');
  const tp = matchTier(t.name, phrase);
  if (tp < 4 || terms.length === 1) return tp;
  return matchTier(t.name, terms[0]) + 0.5;      // whole phrase in the name beats the first word alone
}
function rankResults(list, terms) {
  if (!terms.length) return list;
  return list.map((t, i) => ({ t, i, s: searchScore(t, terms) }))
    .sort((a, b) => a.s - b.s || a.i - b.i).map(x => x.t);
}
// highlight the matching letters
let hlTerms = [];
function hl(text) {
  text = String(text || '');
  if (!hlTerms.length) return esc(text);
  const ranges = [];
  for (const w of hlTerms) {
    const re = new RegExp(reEsc(w), 'giu');
    let m;
    while ((m = re.exec(text))) { ranges.push([m.index, m.index + m[0].length]); if (!m[0].length) re.lastIndex++; }
  }
  if (!ranges.length) return esc(text);
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) { const last = merged[merged.length - 1]; if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push([...r]); }
  let out = '', pos = 0;
  for (const [a, b] of merged) { out += esc(text.slice(pos, a)) + '<mark class="hl">' + esc(text.slice(a, b)) + '</mark>'; pos = b; }
  return out + esc(text.slice(pos));
}
function computeResults() {
  const q = $('#searchInput').value.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  hlTerms = terms;
  const matches = (t) => kindOk(t) && (!terms.length || terms.every(w => (t.name + ' ' + t.rel + ' ' + t.rootName + ' ' + t.ext).toLowerCase().includes(w)));
  if (S.scope?.coll) return rankResults(collTracks(S.scope.coll).filter(matches), terms);
  const out = [];
  for (const f of S.folders) {
    if (!f.enabled || (S.scope && S.scope.root !== f.path)) continue;
    const sk = S.scope?.key || '';
    for (const t of f.tracks) {
      if (sk) { const rk = relKey(t); if (rk !== sk && !rk.startsWith(sk + '/')) continue; }
      if (!kindOk(t)) continue;
      if (terms.length) {
        const hay = (t.name + ' ' + t.rel + ' ' + t.rootName + ' ' + t.ext).toLowerCase();
        if (!terms.every(w => hay.includes(w))) continue;
      }
      out.push(t);
    }
  }
  return rankResults(out, terms);
}
const resIO = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    resIO.unobserve(en.target);
    ensureInfo(results[+en.target.dataset.i]);
  }
}, { root: $('#resultsList'), rootMargin: '300px 0px' });
function renderResults() {
  results = computeResults();
  if (rSel.size) { const have = new Set(results.slice(0, RESULT_LIMIT).map(t => t.path)); for (const p of [...rSel]) if (!have.has(p)) rSel.delete(p); }
  rAnchor = -1;
  const q = $('#searchInput').value.trim();
  const all = S.folders.filter(f => f.enabled).flatMap(f => f.tracks);
  const total = all.length;
  const scopeF = S.scope && S.folders.find(f => f.path === S.scope.root);
  const scopeName = scopeF ? [folderName(scopeF.path), ...S.scope.key.split('/').filter(Boolean)].join(' › ') : '';
  const collName = { fav: 'Favourites', recent: 'Recently played', most: 'Most played', live: 'YouTube live' }[S.scope?.coll];
  const word = S.kindFilter === 'image' ? 'Pictures' : S.kindFilter === 'video' ? 'Videos' : (S.pictures ? 'Videos & pictures' : 'Videos');
  $('#resultsTitle').innerHTML = (collName ? `${collName} (${results.length})` : q ? `Results (${results.length})` : `${word} (${results.length})`) +
    (scopeF ? `<span class="scope-chip" id="scopeChip" title="Show all folders">in ${esc(scopeName)} ✕</span>` : '') +
    (collName ? `<span class="scope-chip" id="scopeChip" title="Back to all folders">✕</span>` : '');
  $('#searchInput').placeholder = `Search ${total} ${S.pictures ? 'videos and pictures' : (total === 1 ? 'video' : 'videos')} in selected folders…`;
  $('#kindFilter').hidden = !S.pictures;
  $('#kindFilter').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === S.kindFilter));
  const el = $('#resultsList');
  resIO.disconnect();
  el.classList.remove('grid');
  if (collName && !results.length) {
    el.innerHTML = `<div class="empty">${q ? `Nothing matches <b>${esc(q)}</b>.` : { fav: 'No favourites yet.<br>Right-click a video or press ♡ on the player to add one.', recent: 'Nothing played yet.', most: 'Nothing played yet.', live: 'No live channels yet.<br>Add them in Settings › YouTube (the channel’s …/live page).' }[S.scope.coll]}</div>`; return;
  }
  if (!S.folders.length && !collName) { el.innerHTML = `<div class="empty">Add a video folder to see your videos here.</div>`; return; }
  if (!results.length) { el.innerHTML = `<div class="empty">${q ? `Nothing matches <b>${esc(q)}</b>.` : 'No videos in the selected folders.'}</div>`; return; }
  const shown = results.slice(0, RESULT_LIMIT);
  const tiles = S.ui === 'simple';
  el.classList.toggle('grid', tiles);
  if (tiles) {
    // C · Simple: picture tiles
    el.innerHTML = shown.map((t, i) => `
    <div class="row res card" data-i="${i}" data-path="${esc(t.path)}" draggable="true" title="${esc(t.path)}\nDouble-click to add to the end of the queue · or drag it to the queue">
      <span class="thumb ${isPic(t) ? 'pic' : ''}">${thumbImg(t)}<span class="dur tdur">${isPic(t) ? '' : durText(t)}</span>
        <button class="card-btn add" data-act="add" title="Add to queue">${icon('plus')}</button>
        <button class="card-btn pvb" data-act="pv" title="Show in the preview">${icon('eye')}</button></span>
      <div class="t"><div>${hl(t.name)}${favMark(t)}</div><div class="sub">${hl(t.rootName)}${t.rel ? ' › ' + hl(relShow(t)) : ''}${extraInfo(t)}</div></div>
    </div>`).join('') +
      (results.length > RESULT_LIMIT ? `<div class="more">Showing ${RESULT_LIMIT} of ${results.length} — type to narrow down</div>` : '');
    el.querySelectorAll('.res').forEach(r => { if (!info.has(r.dataset.path)) resIO.observe(r); });
    markResSel();
    return;
  }
  el.innerHTML = shown.map((t, i) => `
    <div class="row res" data-i="${i}" data-path="${esc(t.path)}" draggable="true" title="${esc(t.path)}\nDouble-click to add to the end of the queue · or drag it to the queue">
      ${thumbHtml(t)}
      <div class="t"><div>${hl(t.name)}${favMark(t)}</div><div class="sub">${hl(t.rootName)}${t.rel ? ' › ' + hl(relShow(t)) : ''}${extraInfo(t)}</div></div>
      <span class="fmt">${esc(t.ext)}</span>
      <span class="acts">
        <button class="icon-btn" data-act="pv" title="Show in the preview">${icon('eye')}</button>
        <button class="icon-btn" data-act="play" title="Play now">${icon('playSmall')}</button>
        <button class="icon-btn" data-act="add" title="Add to queue">${icon('plus')}</button>
      </span>
      <span class="dur">${isPic(t) ? '' : durText(t)}</span>
    </div>`).join('') +
    (results.length > RESULT_LIMIT ? `<div class="more">Showing ${RESULT_LIMIT} of ${results.length} — type to narrow down</div>` : '');
  el.querySelectorAll('.res').forEach(r => { if (!info.has(r.dataset.path)) resIO.observe(r); });
  markResSel();
}
$('#searchInput').addEventListener('input', debounce(renderResults, 120));
$('#searchInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && results[0]) { e.shiftKey ? addToQueue(results) : playNow(results[0]); }
  if (e.key === 'Escape') { e.target.value = ''; renderResults(); }
});
$('#resultsTitle').addEventListener('click', (e) => { if (e.target.closest('#scopeChip')) { S.scope = null; renderFolders(); renderResults(); } });
$('#kindFilter').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]'); if (!b) return;
  S.kindFilter = b.dataset.k; renderResults(); save();
});
$('#resultsList').addEventListener('click', (e) => {
  const row = e.target.closest('.res');
  if (!row) { if (e.target === e.currentTarget && rSel.size) { rSel.clear(); markResSel(); } return; }
  const i = +row.dataset.i, t = results[i];
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'add') addToQueue(rSel.size > 1 && rSel.has(t.path) ? selectedResults() : [t]);
  else if (act === 'play') playNow(t);
  else if (act === 'pv') previewLibrary(t);
  else selectResultRow(i, e);
});
$('#resultsList').addEventListener('dblclick', (e) => {
  const row = e.target.closest('.res'); if (!row || e.target.closest('[data-act]')) return;
  addToQueue([results[+row.dataset.i]]);          // adds to the end of the queue, does not play
});
$('#addAllBtn').onclick = () => { if (results.length) addToQueue(results); };

// ================= SELECTING SEVERAL ITEMS =================
// Click = one item, Ctrl/⌘ + click = add or remove one, Shift + click = a range, Ctrl/⌘ + A = all
const qSel = new Set();          // selected queue entries (kept when the order changes)
const rSel = new Set();          // selected library items (by path)
let rAnchor = -1;
let activeList = 'queue';        // the list the keyboard works on
const selMod = (e) => !!e && (isMac ? e.metaKey : e.ctrlKey);
const qSelected = () => S.queue.filter(t => qSel.has(t));          // in queue order
const selectedResults = () => results.filter(t => rSel.has(t.path));
function syncQueueSel() {
  if (qSel.size) { const inQ = new Set(S.queue); for (const t of [...qSel]) if (!inQ.has(t)) qSel.delete(t); }
  if (qSel.size <= 1) { qSel.clear(); if (S.selected >= 0 && S.queue[S.selected]) qSel.add(S.queue[S.selected]); }
}
function markQueueSel() {
  qList.querySelectorAll('.q').forEach(r => r.classList.toggle('sel', qSel.has(S.queue[+r.dataset.i])));
  updateSelBar();
}
function markResSel() {
  $('#resultsList').querySelectorAll('.res').forEach(r => r.classList.toggle('sel', rSel.has(r.dataset.path)));
  updateSelBar();
}
function updateSelBar() {
  const qn = qSel.size, rn = rSel.size;
  $('#qSelBar').hidden = qn < 2; $('#qSelN').textContent = `${qn} selected`;
  $('#rSelBar').hidden = rn < 2; $('#rSelN').textContent = `${rn} selected`;
}
function selectQueueRow(i, e) {
  const t = S.queue[i]; if (!t) return;
  activeList = 'queue';
  if (e && e.shiftKey && S.selected >= 0 && S.selected < S.queue.length) {
    if (!selMod(e)) qSel.clear();
    const a = Math.min(S.selected, i), b = Math.max(S.selected, i);
    for (let k = a; k <= b; k++) qSel.add(S.queue[k]);
  } else if (selMod(e)) {
    if (qSel.has(t)) qSel.delete(t); else qSel.add(t);
    const left = qSelected();
    S.selected = qSel.has(t) ? i : (left.length ? S.queue.indexOf(left[left.length - 1]) : -1);
  } else { qSel.clear(); qSel.add(t); S.selected = i; }
  markQueueSel();
}
function selectResultRow(i, e) {
  const t = results[i]; if (!t) return;
  activeList = 'results';
  if (e && e.shiftKey && rAnchor >= 0 && rAnchor < results.length) {
    if (!selMod(e)) rSel.clear();
    const a = Math.min(rAnchor, i), b = Math.min(Math.max(rAnchor, i), RESULT_LIMIT - 1);
    for (let k = a; k <= b; k++) rSel.add(results[k].path);
  } else if (selMod(e)) {
    if (rSel.has(t.path)) rSel.delete(t.path); else rSel.add(t.path);
    rAnchor = i;
  } else { rSel.clear(); rSel.add(t.path); rAnchor = i; }
  markResSel();
}
function selectAllIn(list) {
  if (list === 'results') {
    rSel.clear(); results.slice(0, RESULT_LIMIT).forEach(t => rSel.add(t.path)); markResSel();
    if (rSel.size) toast(`${rSel.size} selected — drag them to the queue or press Enter to add them`);
  } else {
    qSel.clear(); S.queue.forEach(t => qSel.add(t)); if (S.queue.length && S.selected < 0) S.selected = 0; markQueueSel();
    if (qSel.size) toast(`${qSel.size} selected`);
  }
}
// move several queue entries so they sit at position "to" (an index in the queue as it is now)
function moveEntries(list, to) {
  list = list.filter(t => S.queue.includes(t));
  if (!list.length) return;
  const curT = S.queue[S.current], focus = S.queue[S.selected];
  const set = new Set(list);
  const at = S.queue.slice(0, clamp(to, 0, S.queue.length)).filter(t => !set.has(t)).length;
  const rest = S.queue.filter(t => !set.has(t));
  rest.splice(at, 0, ...list);
  const same = rest.every((t, k) => t === S.queue[k]);
  S.queue = rest;
  S.current = curT ? S.queue.indexOf(curT) : -1;
  S.selected = focus && set.has(focus) ? S.queue.indexOf(focus) : S.queue.indexOf(list[0]);
  if (same) return;
  S.shuffleHistory = [];
  renderQueue(); save();
}
function removeEntries(list) {
  list = list.filter(t => S.queue.includes(t));
  if (!list.length) return;
  if (list.length === 1) { removeFromQueue(S.queue.indexOf(list[0])); return; }
  const curT = S.queue[S.current], gone = new Set(list);
  for (const t of list) if (isDL(t) && t.dl && !['done', 'failed'].includes(t.dl.state)) api.youtube.cancel(t.job);
  if (gone.has(S.shuffleNextT)) S.shuffleNextT = null;
  if (pvPinned && gone.has(pvPinned)) pvPinned = null;
  if (curT && gone.has(curT) && player.src) freezePosition();   // while S.current still points at it
  S.queue = S.queue.filter(t => !gone.has(t));
  if (curT && gone.has(curT)) clearCurrentPlayback();
  else S.current = curT ? S.queue.indexOf(curT) : -1;
  qSel.clear(); S.selected = -1; S.shuffleHistory = [];
  renderQueue(); save();
  toast(`Removed ${list.length} items from the queue`);
}
const nextSlot = () => (S.current >= 0 ? S.current + 1 : 0);
function queueSelAction(a) {
  const list = qSelected();
  if (a === 'none') { qSel.clear(); S.selected = -1; markQueueSel(); return; }
  if (!list.length) return;
  if (a === 'remove') removeEntries(list);
  if (a === 'top') moveEntries(list, 0);
  if (a === 'bottom') moveEntries(list, S.queue.length);
  if (a === 'next') { const l = list.filter(t => t !== S.queue[S.current]); moveEntries(l, nextSlot()); toast(`${plural(l.length, l)} will play next`); }
}
function resultsSelAction(a) {
  const list = selectedResults();
  if (a === 'none') { rSel.clear(); markResSel(); return; }
  if (!list.length) return;
  if (a === 'add') addToQueue(list);
  if (a === 'next') { addToQueue(list, nextSlot(), true); toast(`${plural(list.length, list)} will play next`); }
  if (a === 'play') addToQueue(list, nextSlot(), true, (added) => { if (added[0]) playIndex(S.queue.indexOf(added[0])); });
}
$('#qSelBar').addEventListener('click', (e) => { const b = e.target.closest('[data-sa]'); if (b) queueSelAction(b.dataset.sa); });
$('#rSelBar').addEventListener('click', (e) => { const b = e.target.closest('[data-sa]'); if (b) resultsSelAction(b.dataset.sa); });
$('#queueList').addEventListener('mousedown', () => { activeList = 'queue'; });
$('#resultsList').addEventListener('mousedown', () => { activeList = 'results'; });
// move the selected queue items one place up / down
function nudgeSelection(dir) {
  const list = qSelected(); if (!list.length) return;
  const idx = list.map(t => S.queue.indexOf(t));
  if (dir < 0 && idx[0] === 0) return;
  if (dir > 0 && idx[idx.length - 1] === S.queue.length - 1) return;
  moveEntries(list, dir < 0 ? idx[0] - 1 : idx[idx.length - 1] + 2);
  qList.querySelector('.row.sel')?.scrollIntoView({ block: 'nearest' });
}

// ================= QUEUE =================
const entry = (t) => { const c = { ...t }; delete c._lib; return c; };   // every queue entry is its own copy
function prepareAhead(list) {
  for (const t of list) {
    ensureInfo(t);
    if (S.prepareAhead && isFile(t) && !isPic(t) && !playable.has(t.path)) prepareTrack(t, {});
  }
}
// then(list): called with the new entries once they are in the queue — at once, or after live channels were looked up
function addToQueue(tracks, at, quiet, then) {
  if (!tracks.length) return [];
  // live channels become what they stream live now (asked from YouTube first; the ones not live are left out)
  if (tracks.some(isChannel)) {
    const posT = at !== undefined ? S.queue[at] : null;      // insert before the same entry even if the queue changes meanwhile
    resolveChannels(tracks).then(({ list: l }) => {
      if (!l.length) return;
      const k = posT ? S.queue.indexOf(posT) : -1;
      const added = addToQueue(l, at === undefined ? undefined : k >= 0 ? k : Math.min(at, S.queue.length), quiet);
      if (then) then(added);
    });
    return [];
  }
  // no file is in the queue twice: one already there is not added again — added at a place (Play next, Play now, dropped
  // between rows), the one in the queue moves there instead (scheduled entries don't count: they leave by themselves)
  const inQ = new Map(S.queue.filter(t => !t.sched).map(t => [t.path, t]));
  const seen = new Set(), fresh = [], moved = [], already = [], order = [];
  for (const t of tracks) {
    if (!t || seen.has(t.path)) continue;
    seen.add(t.path);
    const e = inQ.get(t.path);
    if (!e) { fresh.push(t); order.push(t); continue; }
    if (at !== undefined && e !== S.queue[S.current]) moved.push(e); else already.push(e);
    order.push(e);
  }
  let at2 = at;
  if (moved.length) { moveEntries(moved, at); at2 = S.queue.indexOf(moved[moved.length - 1]) + 1; }
  const list = fresh.map(entry);
  const pos = at2 === undefined ? S.queue.length : at2;
  S.queue.splice(pos, 0, ...list);
  if (at !== undefined) {
    if (S.current >= pos && S.current !== -1) S.current += list.length;
    if (S.selected >= pos) S.selected += list.length;     // the highlight stays on the same entry
    if (list.length && pos < S.queue.length - list.length) S.shuffleHistory = [];   // its positions moved
  }
  renderQueue(); prepareAhead(list); save();
  const same = [...moved, ...already];
  if (same.length && (!quiet || !list.length)) {
    const what = same.length === 1 ? `“${same[0].name}” is already in the queue` : `${plural(same.length, same)} already in the queue`;
    toast(list.length ? `Added ${plural(list.length, list)} — ${what} (not added twice)` : moved.length ? `${what} — moved it there` : `${what} — not added twice`);
  } else if (!quiet && list.length) toast(list.length === 1 ? `Added “${list[0].name}”` : `Added ${plural(list.length, list)} to the queue`);
  // (what the caller gets: the entries for what it asked for, the ones already in the queue included)
  const k = new Map(fresh.map((t, n) => [t, list[n]]));
  const result = order.map(t => k.get(t) || t);
  if (then) then(result);
  return result;
}
function playNow(t) {
  const at = S.current >= 0 ? S.current + 1 : S.queue.length;
  addToQueue([t], at, true, ([e]) => {
    if (!e) return;
    if (e === S.queue[S.current] && player.src) { if (player.paused) togglePlay(); toast(`“${e.name}” is already playing`); return; }
    playIndex(S.queue.indexOf(e));
  });
}
function removeFromQueue(i) {
  if (i < 0 || i >= S.queue.length) return;
  if (i === S.current && player.src) freezePosition();   // while S.current still points at it
  const [gone] = S.queue.splice(i, 1);
  if (gone === S.shuffleNextT) S.shuffleNextT = null;
  if (isDL(gone) && gone.dl && !['done', 'failed'].includes(gone.dl.state)) api.youtube.cancel(gone.job);
  if (i === S.current) clearCurrentPlayback();
  else if (i < S.current) S.current--;
  if (i < S.selected) S.selected--;                       // the highlight stays on the same entry
  if (S.selected >= S.queue.length) S.selected = S.queue.length - 1;
  S.shuffleHistory = [];                                  // its positions moved
  renderQueue(); save();
}
function qChips(t, i) {
  let h = '';
  if (isDL(t)) {
    const d = t.dl || {};
    const txt = d.state === 'failed' ? 'Download failed' : d.state === 'setup' ? 'Getting downloader…' : d.state === 'finishing' ? 'Finishing…'
      : `Downloading${d.count > 1 ? ` ${d.index || 1} of ${d.count}` : ''} ${Math.round(d.progress || 0)}%`;
    return `<span class="qchip ${d.state === 'failed' ? 'fail' : 'prep'}" title="${esc(d.error || 'Saving this YouTube video, then it plays like any file')}">${txt}</span>`;
  }
  if (t.sched) h += `<span class="qchip sched" title="Scheduled ${esc(t.sched.time)}${t.sched.name ? ' · ' + esc(t.sched.name) : ''} — leaves the queue when it has played">${icon('clock')}${esc(t.sched.time)}</span>`;
  if (isYT(t) && t.live) h += `<span class="qchip live" title="${t.ch ? `A live stream of “${esc(channelName(t.ch))}” — when it ends, the channel’s next live stream plays if it has started` : 'A YouTube live stream (needs internet)'}">LIVE</span>`;
  else if (isYT(t)) h += `<span class="qchip yt" title="Plays from YouTube (needs internet)">YouTube</span>`;
  const r = playable.get(t.path);
  if (r && (r.state === 'converting' || r.state === 'queued')) h += `<span class="qchip prep" title="Converting this file so it can play">${r.state === 'converting' ? `Preparing ${r.progress || 0}%` : 'Waiting to prepare'}</span>`;
  else if (r && r.state === 'failed') h += `<span class="qchip fail" title="${esc(r.error || '')}">Can't play</span>`;
  const isNext = S.current >= 0 && i !== S.current && i === upNext();
  const st = !isPic(t) && t.startAt > 0 ? `from ${fmtTime(t.startAt)}` : '';
  if (isNext || st) h += `<span class="qchip" title="${st ? 'Starts at ' + fmtTime(t.startAt) + ' (set in the preview)' : 'Plays next'}">${isNext ? 'NEXT' : ''}${isNext && st ? ' · ' : ''}${st}</span>`;
  return h;
}
function renderQueue() {
  const el = $('#queueList');
  updateQueueTitle();
  if (!S.queue.length) {
    el.innerHTML = `<div class="empty">The queue is empty.<br>Double-click a video, press <b>+</b>, or drag videos here.</div>`;
    updatePreview(); schedulePreload();
    return;
  }
  const studio = S.theme === 'studio';
  syncQueueSel();
  el.innerHTML = S.queue.map((t, i) => {
    ensureInfo(t);
    const cur = i === S.current;
    const lead = cur ? `<span class="num">${playingLead()}</span>` :
      `<span class="num">${studio ? String(i + 1).padStart(2, '0') : i + 1}</span>`;
    return `
    <div class="row q ${cur ? 'cur' : ''} ${qSel.has(t) ? 'sel' : ''} ${S.current > i && !S.shuffle && !t.sched ? 'played' : ''} ${t.sched ? 'sched' : ''}" data-i="${i}" data-path="${esc(t.path)}" draggable="true" title="${esc(t.path)}">
      <span class="grip">${icon('grip')}</span>${lead}
      ${thumbHtml(t)}
      <div class="t"><div>${esc(t.name)}${favMark(t)}</div><div class="sub">${esc(t.rootName)}${t.rel ? ' › ' + esc(relShow(t)) : ''}</div></div>
      ${qChips(t, i)}
      ${studio ? `<span class="fmt">${esc(t.ext)}</span>` : ''}
      <span class="acts">
        <button class="icon-btn" data-act="pv" title="Show in the preview (set where it starts)">${icon('eye')}</button>
        ${isFile(t) ? `<button class="icon-btn" data-act="reveal" title="Show in ${isMac ? 'Finder' : 'Explorer'}">${icon('reveal')}</button>` : ''}
        <button class="icon-btn" data-act="remove" title="Remove from queue">${icon('x')}</button>
      </span>
      <span class="dur">${durText(t)}</span>
    </div>`;
  }).join('');
  updatePreview();
  schedulePreload();
  updateSelBar();
}
const renderQueueDebounced = debounce(renderQueue, 150);
$('#queueList').addEventListener('click', (e) => {
  const row = e.target.closest('.q'); if (!row) return;
  const i = +row.dataset.i;
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'remove') return qSel.size > 1 && qSel.has(S.queue[i]) ? removeEntries(qSelected()) : removeFromQueue(i);
  if (act === 'reveal') return api.reveal(S.queue[i].path);
  if (act === 'pv') return previewQueue(i);
  // update the selection without redrawing the list (a redraw would swallow double-clicks)
  selectQueueRow(i, e);
});
$('#queueList').addEventListener('click', (e) => { if (e.target === e.currentTarget && qSel.size) { qSel.clear(); S.selected = -1; markQueueSel(); } });
// double-click in the queue: play it where it is (the order of the queue never changes)
function playFromQueue(i) {
  if (!Number.isInteger(i) || i < 0 || i >= S.queue.length) return;
  S.selected = i; qSel.clear(); qSel.add(S.queue[i]);
  playIndex(i);
}
$('#queueList').addEventListener('dblclick', (e) => {
  const row = e.target.closest('.q'); if (!row || e.target.closest('[data-act]')) return;
  playFromQueue(+row.dataset.i);
});
$('#clearBtn').onclick = () => {
  if (!S.queue.length) return;
  const keep = S.current >= 0 && !player.paused ? S.queue[S.current] : null;
  S.queue = keep ? [keep] : []; S.current = keep ? 0 : -1; S.selected = -1; S.shuffleNextT = null;
  if (!keep) { stop(true); player.clear(); showNowPlaying(); }
  renderQueue(); save();
  toast(keep ? 'Queue cleared (kept the playing video)' : 'Queue cleared');
};

// ---- drag & drop: reorder queue, drag from results ----
let drag = null; // {type:'queue', from} | {type:'results', tracks}
$('#resultsList').addEventListener('dragstart', (e) => {
  const row = e.target.closest('.res'); if (!row) return;
  const t = results[+row.dataset.i];
  if (!rSel.has(t.path)) { rSel.clear(); rSel.add(t.path); rAnchor = +row.dataset.i; markResSel(); }
  drag = { type: 'results', tracks: rSel.size > 1 ? selectedResults() : [t] };
  e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', 'track');
});
const qList = $('#queueList');
qList.addEventListener('dragstart', (e) => {
  const row = e.target.closest('.q'); if (!row) return;
  const t = S.queue[+row.dataset.i];
  if (!qSel.has(t)) { qSel.clear(); qSel.add(t); S.selected = +row.dataset.i; markQueueSel(); }
  drag = { type: 'queue', items: qSelected() };
  qList.querySelectorAll('.q.sel').forEach(r => r.classList.add('dragging'));
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'queue');
});
function clearDropMarks() { qList.querySelectorAll('.drop-before,.drop-after,.dragging').forEach(r => r.classList.remove('drop-before', 'drop-after', 'dragging')); }
function dropIndex(e) {
  const row = e.target.closest('.q');
  if (!row) return S.queue.length;
  const r = row.getBoundingClientRect();
  return +row.dataset.i + (e.clientY > r.top + r.height / 2 ? 1 : 0);
}
qList.addEventListener('dragover', (e) => {
  if (!drag) return;
  e.preventDefault();
  qList.querySelectorAll('.drop-before,.drop-after').forEach(r => r.classList.remove('drop-before', 'drop-after'));
  const row = e.target.closest('.q');
  if (row) { const r = row.getBoundingClientRect(); row.classList.add(e.clientY > r.top + r.height / 2 ? 'drop-after' : 'drop-before'); }
});
qList.addEventListener('drop', (e) => {
  if (!drag) return;
  e.preventDefault(); e.stopPropagation();
  let to = dropIndex(e);
  if (drag.type === 'results') addToQueue(drag.tracks, to);
  else moveEntries(drag.items, to);
  clearDropMarks(); drag = null;
});
document.addEventListener('dragend', () => { clearDropMarks(); drag = null; });

// ================= MAKING FILES PLAYABLE =================
function prepareTrack(t, opts) {
  if (isYT(t)) { const r = { path: t.path, state: 'native', url: t.url }; playable.set(t.path, r); return Promise.resolve(r); }
  if (isDL(t)) return Promise.resolve({ path: t.path, state: t.dl && t.dl.state === 'failed' ? 'failed' : 'downloading', error: t.dl && t.dl.error });
  if (isPic(t)) { const r = { path: t.path, state: 'native', url: t.url }; playable.set(t.path, r); return Promise.resolve(r); }
  return api.media.prepare(t.path, opts || {}).then((r) => { playable.set(t.path, r); return r; })
    .catch(() => { const r = { path: t.path, state: 'failed', error: 'Could not open the file' }; playable.set(t.path, r); return r; });
}
let pendingPlay = null;   // a video that starts by itself once its conversion is ready
api.media.onProgress((ev) => {
  playable.set(ev.path, ev);
  if (pendingPlay && pendingPlay.t.path === ev.path) {
    const p = pendingPlay;
    if (ev.state === 'ready' && p.token === playToken) { pendingPlay = null; startLoad(p.t, ev.url, p.start, p.autoplay); toast(`“${p.t.name}” is ready`); }
    else if (ev.state === 'failed') { pendingPlay = null; toast(`Couldn't convert “${p.t.name}”`); skipAfterError(p.token); }
    showNowPlaying();
  }
  if (pvT && pvT.path === ev.path) previewProgress(ev);
  renderQueueDebounced();
  if (ev.state === 'ready') schedulePreload();
});

// ================= PLAYBACK =================
let playToken = 0;
let errorRun = 0;
const LONG_TRACK = 600; // seconds — videos this long remember where you stopped
const wantLoop = () => S.loopMode === 'one' && S.sleep?.mode !== 'end' && !S.seamless && !S.queue[S.current]?.sched;
function startLoad(t, url, start, autoplay) {
  preKey = '';
  player.load(url, { startAt: isPic(t) ? 0 : start, autoplay, title: t.name, kind: t.kind || 'video', dur: isPic(t) ? imgDur(t) : 0, loop: wantLoop(), fit: isPic(t) ? t.imgFit || '' : '' });
  schedulePreload();
}
function skipAfterError(token) {
  errorRun++;
  if (errorRun >= S.queue.length) { toast("Couldn't play anything in the queue"); errorRun = 0; return; }
  setTimeout(() => { if (token === playToken) next(true, true); }, 900);   // it didn't play: "Remove played" keeps it
}
// where a long video was left last time (0 = start from the beginning / its own start point)
function resumeAt(t) {
  if (!t || isPic(t) || t.live || t.sched || t.startAt || !S.resumeLong) return 0;
  const r = S.resume[t.path] || 0, d = durations.get(t.path) || 0;
  return r > 5 && (!d || (d >= LONG_TRACK && r < d - 15)) ? r : 0;
}
// sched: started by the Scheduler itself (a scheduled video, or what comes after the scheduled videos)
async function playIndex(i, { autoplay = true, startAt, already = false, back = false, sched = false } = {}) {
  if (!Number.isInteger(i) || i < 0 || i >= S.queue.length || !S.queue[i]) return;
  if (schedRun || S.queue[S.current]?.sched) { i = schedBeforePlay(i, sched); if (i < 0) return; }
  cancelFade(); sleepStopping = false; waitingNext = false;
  rememberPosition();      // the video being left (Next, double-click…) — its time is still the old one here
  posFrozen = false;
  const replay = S.queue[S.current] === S.queue[i];   // the same item again (Stop → Play, Loop one)
  const t = S.queue[i];
  // Studio + "Remove played": a picture stays on the screen until TAKE / Next, so moving on from it
  // (TAKE, Next, Play now, double-click; not Prev) is when it has "played" — it leaves the queue
  const shownPic = !replay && !back ? shownStudioPicture() : null;
  if (shownPic) { dropFinished(shownPic); i = S.queue.indexOf(t); }
  S.current = i;
  counted = false;
  if (S.shuffle) {         // shuffle round: start a new one only when moving on after every item has played
    if (!replay && shuffleDone.has(t) && S.queue.every(x => shuffleDone.has(x))) shuffleDone.clear();
    shuffleDone.add(t);
  }
  if (S.shuffleNextT === t) S.shuffleNextT = null;
  if (pvPinned === t) pvPinned = null;
  const token = ++playToken;
  pendingPlay = null;
  showNowPlaying(); renderQueue(); scrollCurrentIntoView();
  if (already) { preKey = ''; schedulePreload(); save(); return; }   // the video screen already switched (Seamless)
  let start = isPic(t) ? 0 : (startAt !== undefined ? startAt : (t.startAt || 0));
  let resumed = false;
  if (startAt === undefined) { const r = resumeAt(t); if (r) { start = r; resumed = true; } }
  const r = await prepareTrack(t, { urgent: true });
  if (token !== playToken) return;
  if (r.state === 'native' || r.state === 'ready') {
    startLoad(t, r.url, start, autoplay);
    if (resumed && autoplay) toast(`Resuming “${t.name}” at ${fmtTime(start)}`);
  } else if (r.state === 'failed') {
    player.clear(); showNowPlaying();
    toast(`Can't play “${t.name}”${r.error ? ' — ' + r.error : ''}`);
    if (autoplay) skipAfterError(token);
  } else if (r.state === 'downloading') {
    pendingPlay = { t, token, start, autoplay };
    player.clear(); showNowPlaying();
    if (autoplay) toast(`Still downloading “${t.name}” — it will start by itself when it's ready`);
  } else {
    pendingPlay = { t, token, start, autoplay };
    player.clear(); showNowPlaying();
    if (autoplay) toast(`Preparing “${t.name}” — it will start by itself when ready`);
  }
  save();
}
function scrollCurrentIntoView() {
  const row = qList.querySelector('.row.cur');
  if (row) row.scrollIntoView({ block: 'nearest' });
}
function togglePlay() {
  if (waitingNext && S.current >= 0) {
    waitingNext = false;
    if (pvT) { $('#pvPlayNow').click(); return; }
    playIndex(S.current); return;
  }
  if (S.current < 0) {
    if (S.queue.length) playIndex(S.selected >= 0 ? S.selected : 0);
    else if (results.length) addToQueue(results.slice(0, 1), undefined, true, ([e]) => { if (e) playIndex(S.queue.indexOf(e)); });
    return;
  }
  if (pendingPlay) { toast('Still preparing this video — it will start by itself'); return; }
  if (!player.src) return playIndex(S.current);
  if (player.paused && posFrozen && resumeAt(S.queue[S.current])) return playIndex(S.current);   // after Stop: carry on where it stopped
  if (player.paused) { cancelFade(); player.play(); } else player.pause();
}
function clearCurrentPlayback() {
  ++playToken;
  pendingPlay = null;
  waitingNext = false;
  stop(true);
  player.clear();
  S.current = -1;
  showNowPlaying();
}
function stop(silent) {
  cancelFade();
  pgCovered = true;
  if (player.src) {
    freezePosition();      // save the place first: after Stop the time reads 0, which would erase it
    player.stop();
  }
  if (!silent && schedRun) { cancelRun(); return; }   // Stop during scheduled videos: they leave the queue
  if (!silent) renderQueue();
}
// what plays after the current item (shown in the preview)
function upNext() {
  const n = S.queue.length; if (!n) return -1;
  if (S.current < 0) return S.selected >= 0 && S.selected < n ? S.selected : 0;
  if (S.shuffle && n > 1) {
    // nothing repeats before every other item has played; after that the queue ends, or Loop all starts a new round
    const fresh = [];
    for (let k = 0; k < n; k++) if (k !== S.current && !shuffleDone.has(S.queue[k])) fresh.push(k);
    if (!fresh.length && S.loopMode !== 'all') { S.shuffleNextT = null; return -1; }
    let j = S.queue.indexOf(S.shuffleNextT);
    if (j < 0 || j === S.current || (fresh.length && shuffleDone.has(S.shuffleNextT))) {
      const pool = fresh.length ? fresh : [...S.queue.keys()].filter(k => k !== S.current);
      j = pool[Math.floor(Math.random() * pool.length)];
      S.shuffleNextT = S.queue[j];
    }
    return j;
  }
  if (S.current + 1 < n) return S.current + 1;
  if (S.loopMode === 'all') return 0;
  return -1;
}
function nextIndex(auto) {
  const n = S.queue.length; if (!n) return -1;
  if (S.current < 0) return upNext();     // nothing current: the item the preview shows (the selected one, or the first)
  if (S.shuffle && n > 1) return upNext();
  if (S.current + 1 < n) return S.current + 1;
  if (S.loopMode === 'all' || !auto) return S.loopMode === 'all' ? 0 : -1;
  return -1;
}
function next(auto = false, failed = false) {
  if (S.queue[S.current]?.sched && schedRun) { schedAdvance(); return; }   // Next during a scheduled video
  const done = auto && !failed && S.removePlayed && S.loopMode !== 'one' ? S.queue[S.current] : null;
  const j = nextIndex(auto);
  const nt = j >= 0 ? S.queue[j] : null;
  if (nt && S.current >= 0) S.shuffleHistory.push(S.current);   // only when it really moves on (Prev goes back one step)
  if (done && done !== nt) dropFinished(done);
  if (!nt) {
    if (auto) { stop(); toast('End of the queue'); queueFinished(); }
    else toast('End of the queue');
    if (done && done !== nt) { showNowPlaying(); renderQueue(); save(); }
    return;
  }
  playIndex(S.queue.indexOf(nt));
}
function prev() {
  if (player.currentTime > 3 && !isPic(S.queue[S.current])) { player.currentTime = 0; return; }
  let j;
  if (S.shuffle && S.shuffleHistory.length) j = S.shuffleHistory.pop();
  else j = S.current - 1;
  if (j < 0) j = S.loopMode === 'all' ? S.queue.length - 1 : 0;
  playIndex(j, { back: true });
}
let waitingNext = false;   // "Stop after" finished an item: Play starts the next one
function finishedCurrent() {
  const t = S.queue[S.current];
  if (t && S.resume[t.path] !== undefined) { delete S.resume[t.path]; save(); }
}
// a live broadcast from a channel that ends: the channel's next broadcast plays if it is live already
player.addEventListener('ended', () => {
  const t = S.queue[S.current];
  // what played ended by itself while it was fading out for scheduled videos: they start now (and afterwards the
  // queue goes on with the next item — the interrupted one has finished)
  if (schedRun && !(t && t.sched)) {
    const first = S.queue.find(x => inRun(x));
    if (first) { if (schedRun.after === 'resume') schedRun.after = 'next'; cancelFade(); playIndex(S.queue.indexOf(first), { sched: true, startAt: first.startAt || 0 }); return; }
  }
  // a scheduled video finished: it leaves the queue; the next scheduled one, or what the schedule says (a scheduled
  // live stream before its end time: the channel's next broadcast, if it has started)
  if (t && t.sched && schedRun) { if (schedLiveOn(t) && t.ch) followLive(t, () => schedAdvance()); else schedAdvance(); return; }
  if (isYT(t) && t.ch && S.loopMode !== 'one') followLive(t, onEnded); else onEnded();
});
function onEnded() {
  finishedCurrent();
  if (S.sleep?.mode === 'end') {
    stop(); setSleep('0'); toast('Sleep timer: stopped at the end of the video');
    if (S.removePlayed && S.queue[S.current]) { dropFinished(S.queue[S.current]); showNowPlaying(); renderQueue(); save(); }
    return;
  }
  if (sleepStopping) {                      // the sleep timer's fade-out ran into the end of the video
    sleepStopping = false; stop();
    if (S.removePlayed && S.queue[S.current]) { dropFinished(S.queue[S.current]); showNowPlaying(); renderQueue(); save(); }
    return;
  }
  if (S.loopMode === 'one') { playIndex(S.current); return; }    // loop one without Seamless and the native loop is off (e.g. a picture)
  if (!S.autoAdvance) {                     // "Stop after": play the current video and stop
    waitingNext = true;
    const nj = nextIndex(true);
    if (S.removePlayed) {
      const done = S.queue[S.current], nt = nj >= 0 ? S.queue[nj] : null;
      if (done && done !== nt) {
        dropFinished(done);
        waitingNext = false;                                   // nothing is "current" now: Play starts the cued item
        S.selected = nt ? S.queue.indexOf(nt) : -1;
        showNowPlaying(); save();
      }
    }
    renderQueue();
    if (nj === -1) { toast('End of the queue'); queueFinished(); return; }
    toast(S.ui === 'broadcast' ? 'Finished — press TAKE (T) for the next one' : 'Finished — press Play (Space) for the next one');
    return;
  }
  next(true);
}
// "Remove played": take an item that has finished out of the queue without touching what is on the screen
function dropFinished(t) {
  const i = S.queue.indexOf(t); if (i < 0) return;
  S.queue.splice(i, 1);
  qSel.delete(t);
  if (S.shuffleNextT === t) S.shuffleNextT = null;
  if (pvPinned === t) pvPinned = null;
  if (i === S.current) S.current = -1; else if (i < S.current) S.current--;
  if (S.selected === i) S.selected = -1; else if (S.selected > i) S.selected--;
  S.shuffleHistory = [];
}
// the picture on the screen in Studio, if "Remove played" should take it out when the show moves on from it
function shownStudioPicture() {
  const p = S.queue[S.current];
  return S.removePlayed && studioMode() && p && isPic(p) && player.src && !pendingPlay ? p : null;
}
function setRemovePlayed(on, notify) {
  S.removePlayed = !!on;
  $('#removePlayedBtn').classList.toggle('on', S.removePlayed);
  $('#removePlayedChk').checked = S.removePlayed;
  if (notify) toast(S.removePlayed ? 'Remove played: on — each video leaves the queue as soon as it has finished' : 'Remove played: off — played videos stay in the queue');
  save();
}
$('#removePlayedBtn').onclick = () => setRemovePlayed(!S.removePlayed, true);
$('#removePlayedChk').addEventListener('change', (e) => setRemovePlayed(e.target.checked, true));
// the last item has finished: optionally clear the list
function queueFinished() {
  if (!S.clearEnd || !S.queue.length) return;
  const finishedQueue = S.queue.slice();
  const finishedToken = playToken;
  setTimeout(() => {
    if (!S.clearEnd || playToken !== finishedToken || (player.src && !player.paused)) return;
    if (S.queue.length !== finishedQueue.length || S.queue.some((t, i) => t !== finishedQueue[i])) return;
    clearCurrentPlayback();
    S.queue = []; S.selected = -1; S.shuffleNextT = null; S.shuffleHistory = [];
    pvPinned = null; qSel.clear();
    renderQueue(); save();
    toast('Queue finished — the list was cleared');
  }, 400);
}
function setClearEnd(on, notify) {
  S.clearEnd = !!on;
  $('#clearEndBtn').classList.toggle('on', S.clearEnd);
  $('#clearEndChk').checked = S.clearEnd;
  if (notify) toast(S.clearEnd ? 'Clear at end: on — the queue list is cleared after the last video' : 'Clear at end: off — the queue list stays');
  save();
}
$('#clearEndBtn').onclick = () => setClearEnd(!S.clearEnd, true);
$('#clearEndChk').addEventListener('change', (e) => setClearEnd(e.target.checked, true));
// Seamless: the video screen already went on to the item that was loaded in advance
player.addEventListener('advanced', () => {
  finishedCurrent();
  counted = false;
  if (S.loopMode === 'one') { preKey = ''; schedulePreload(); updatePlayState(); return; }
  // the video that ended has no place to remember, and the time now belongs to the next item:
  // without this, playIndex would save the next item's start point as the finished video's resume place
  posFrozen = true;
  const done = S.removePlayed ? S.queue[S.current] : null;
  const j = nextIndex(true);
  if (j >= 0) {
    const nt = S.queue[j];
    const r = playable.get(nt.path);
    if (r && sameUrl(r.url, player.src)) {
      if (done && done !== nt) dropFinished(done); else if (S.current >= 0) S.shuffleHistory.push(S.current);
      playIndex(S.queue.indexOf(nt), { already: true }); return;
    }
  }
  // the queue changed in the meantime → play what should be next
  next(true);
});
player.addEventListener('play', updatePlayState);
player.addEventListener('pause', updatePlayState);
player.addEventListener('playing', () => { errorRun = 0; });
player.addEventListener('error', async () => {
  const t = S.queue[S.current];
  if (S.current < 0 || !player.src || !t) return;
  if (isYT(t)) {
    const c = player.lastError && player.lastError.yt;
    const failed = () => {
      toast(c === 101 || c === 150 || c === 152 || c === 153 ? `The owner of “${t.name}” doesn't allow it to play outside YouTube — right-click it and choose “Download instead”`
        : c === 100 ? (t.live ? `The live stream “${t.name}” has ended` : `“${t.name}” was removed or is private`) : !navigator.onLine ? 'No internet — YouTube videos need internet to stream'
        : `Couldn't play “${t.name}” from YouTube`);
      skipAfterError(playToken);
    };
    // a broadcast from a channel that stopped working (ended, made private): the channel's new one, if it is live
    if (t.ch) followLive(t, failed); else failed();
    return;
  }
  const r = playable.get(t.path);
  if (!isPic(t) && r && r.state === 'native') {
    // the built-in player can't decode this one after all → convert it once
    const token = ++playToken;
    const start = player.currentTime || t.startAt || 0;
    toast(`“${t.name}” needs converting — preparing it now…`);
    const r2 = await prepareTrack(t, { urgent: true, force: true });
    if (token !== playToken) return;
    if (r2.state === 'ready') startLoad(t, r2.url, start, true);
    else if (r2.state === 'failed') { player.clear(); toast(`Can't play “${t.name}”`); skipAfterError(token); }
    else { pendingPlay = { t, token, start, autoplay: true }; player.clear(); showNowPlaying(); }
    return;
  }
  toast(`Couldn't play “${t.name}” — skipping`);
  skipAfterError(playToken);
});
player.addEventListener('loadedmetadata', () => {
  const t = S.queue[S.current];
  if (t && !isPic(t) && isFinite(player.duration)) { durations.set(t.path, player.duration); renderQueueDebounced(); }
  updateTime();
});
let lastSave = 0;
let counted = false;
// save the place of the video that is playing and keep it until something plays again
// (call it before the queue changes or the player stops: afterwards the time no longer belongs to that video)
function freezePosition() { rememberPosition(); posFrozen = true; }
function rememberPosition() {
  if (posFrozen) return;
  const t = S.queue[S.current];
  if (!t || isPic(t) || t.live || t.sched || !S.resumeLong || !(player.duration >= LONG_TRACK)) return;   // (a live stream has no place to come back to)
  const c = player.currentTime;
  if (c > 5 && c < player.duration - 15) {
    delete S.resume[t.path]; S.resume[t.path] = Math.floor(c);   // re-insert = most recent
    const keys = Object.keys(S.resume);
    if (keys.length > 300) for (const k of keys.slice(0, keys.length - 300)) delete S.resume[k];
  } else delete S.resume[t.path];
}
player.addEventListener('timeupdate', () => {
  updateTime();
  if (!counted && !player.paused && player.currentTime >= Math.min(10, (player.duration || 20) / 2)) { counted = true; recordPlay(S.queue[S.current]); }
  if (Date.now() - lastSave > 15000) { lastSave = Date.now(); rememberPosition(); save(); }
});
player.addEventListener('pause', () => { rememberPosition(); save(); });
player.addEventListener('play', () => { posFrozen = false; });
player.addEventListener('seeking', () => { posFrozen = false; });   // moved while stopped: Play starts from there, not the saved place

function playingLead() { return player.paused ? icon('pause') : '<span class="eq"><i></i><i></i><i></i></span>'; }
// the playing bars move about 4 times a second (see .eq in styles.css), and not at all while the window is hidden
const EQ_FRAMES = [[.4, .9, .6], [.8, .5, 1], [.55, 1, .4], [1, .65, .75], [.6, .35, .9]];
let eqFrame = 0;
setInterval(() => {
  if (document.hidden || player.paused) return;
  const bars = document.querySelectorAll('.eq i'); if (!bars.length) return;
  const f = EQ_FRAMES[eqFrame = (eqFrame + 1) % EQ_FRAMES.length];
  bars.forEach((b, k) => { b.style.transform = `scaleY(${f[k % 3]})`; });
}, 260);
function updatePlayState() {
  setIcon($('#playBtn'), player.paused ? 'play' : 'pause');
  // play / pause only changes the current row's icon: update that row instead of redrawing the whole queue
  const row = qList.querySelector('.row.q.cur');
  const num = row && +row.dataset.i === S.current && row.querySelector('.num');
  if (num) num.innerHTML = playingLead(); else renderQueue();
  renderPlayOn();
}
const seek = $('#seek');
let seeking = false;
// queue header: number of videos, total length and — while playing — how long until the queue ends
function updateQueueTitle() {
  const name = S.theme === 'studio' ? 'Cue list' : 'Queue';
  const el = $('#queueTitle');
  if (!S.queue.length) { el.textContent = name; el.title = ''; return; }
  const total = S.queue.reduce((n, t) => n + durOf(t), 0);
  let txt = `${name} · ${plural(S.queue.length, S.queue)}${total ? ' · ' + fmtTime(total) : ''}`;
  let tip = '';
  if (S.current >= 0 && !S.shuffle && isFinite(player.duration) && player.src && !playingLive()) {
    let left = Math.max(0, player.duration - player.currentTime);
    for (let i = S.current + 1; i < S.queue.length; i++) left += durOf(S.queue[i]);
    txt += ` · ${fmtTime(left)} left`;
    tip = `About ${fmtTime(left)} until the end of the queue`;
  }
  el.textContent = txt; el.title = tip;
}
const updateQueueTitleSoon = debounce(updateQueueTitle, 200);
// time display modes (click the right-hand time to switch)
const TIME_MODES = ['left', 'both', 'total'];
function leftTime(d, c) { return fmtTime(c) + (S.timeMode === 'both' && isFinite(d) ? ' / ' + fmtTime(d) : ''); }
function rightTime(d, c) {
  if (!isFinite(d)) return isPic(S.queue[S.current]) && player.src ? '∞' : '0:00';
  return S.timeMode === 'total' ? fmtTime(d) : '−' + fmtTime(Math.max(0, d - c));
}
let lastQueueTitle = 0;
function updateTime() {
  const d = player.duration, c = player.currentTime;
  if (playingLive()) {
    $('#curTime').innerHTML = LIVE_TAG; $('#durTime').textContent = '';
    seek.value = 1000; seek.style.setProperty('--p', '100%');
    if (Date.now() - lastQueueTitle > 1000) { lastQueueTitle = Date.now(); updateQueueTitle(); }
    return;
  }
  if (!seeking) { $('#curTime').textContent = leftTime(d, c); $('#durTime').textContent = rightTime(d, c); }
  if (Date.now() - lastQueueTitle > 1000) { lastQueueTitle = Date.now(); updateQueueTitle(); }
  if (!seeking) { const p = d ? c / d * 1000 : 0; seek.value = p; seek.style.setProperty('--p', p / 10 + '%'); }
}
seek.addEventListener('input', () => {
  seeking = true;
  seek.style.setProperty('--p', seek.value / 10 + '%');
  if (player.duration) {
    const c = seek.value / 1000 * player.duration;
    $('#curTime').textContent = leftTime(player.duration, c);
    $('#durTime').textContent = rightTime(player.duration, c);
  }
});
function setTimeMode(m, notify) {
  S.timeMode = TIME_MODES.includes(m) ? m : 'left';
  $('#timeMode').value = S.timeMode;
  $('#durTime').title = 'Click to change how times are shown';
  updateTime(); save();
  if (notify) toast({ both: 'Showing played / full length and time left', left: 'Showing played and time left', total: 'Showing played and full length' }[S.timeMode]);
}
$('#durTime').addEventListener('click', () => setTimeMode(TIME_MODES[(TIME_MODES.indexOf(S.timeMode) + 1) % TIME_MODES.length], true));
$('#timeMode').addEventListener('change', (e) => setTimeMode(e.target.value));
seek.addEventListener('change', () => {
  if (player.duration) player.currentTime = seek.value / 1000 * player.duration;
  seeking = false;
});

function showNowPlaying() {
  const t = S.queue[S.current];
  $('#npTitle').textContent = t ? t.name : 'Nothing playing';
  let sub = t ? t.rootName + (t.rel ? ' › ' + relShow(t) : '') : 'Add videos from the left to start';
  if (t && pendingPlay && pendingPlay.t === t && isDL(t)) {
    sub = `Downloading from YouTube… ${Math.round((t.dl && t.dl.progress) || 0)}%`;
  } else if (t && pendingPlay && pendingPlay.t === t) {
    const r = playable.get(t.path) || {};
    sub = r.state === 'converting' ? `Preparing for playback… ${r.progress || 0}%` : 'Waiting to be prepared for playback…';
  } else if (t && outStatus.visible) sub += outStatus.mode === 'screen' ? ` · on Screen ${outStatus.n}` : ' · in a window';
  $('#npSub').textContent = sub;
  $('#npFmt').textContent = t ? t.ext : '';
  updateFavBtn();
  document.title = t ? `${t.name} — BK Video Player` : 'BK Video Player';
  if (!t) updateTime();
}

// ---- loop / shuffle / seamless ----
function setLoop(mode) {
  S.loopMode = mode;
  player.loop = wantLoop();
  $('#loopAllBtn').classList.toggle('on', mode === 'all');
  $('#loopOneBtn').classList.toggle('on', mode === 'one');
  renderQueue(); save();
}
$('#loopAllBtn').onclick = () => { setLoop(S.loopMode === 'all' ? 'off' : 'all'); toast(S.loopMode === 'all' ? 'Loop all: on' : 'Loop: off'); };
$('#loopOneBtn').onclick = () => { setLoop(S.loopMode === 'one' ? 'off' : 'one'); toast(S.loopMode === 'one' ? 'Loop one: on' : 'Loop: off'); };
function cycleLoop() { const m = { off: 'all', all: 'one', one: 'off' }[S.loopMode]; setLoop(m); toast(m === 'off' ? 'Loop: off' : `Loop ${m}: on`); }
function setShuffle(on) { S.shuffle = on; S.shuffleHistory = []; S.shuffleNextT = null; shuffleDone.clear(); if (on && S.queue[S.current]) shuffleDone.add(S.queue[S.current]); $('#shuffleBtn').classList.toggle('on', on); renderQueue(); updateQueueTitle(); save(); }
$('#shuffleBtn').onclick = () => { setShuffle(!S.shuffle); toast(S.shuffle ? 'Shuffle: on' : 'Shuffle: off'); };
function setSeamless(on, notify) {
  S.seamless = !!on;
  api.out.cmd({ cmd: 'seamless', on: S.seamless });
  $('#seamlessBtn').classList.toggle('on', S.seamless);
  $('#seamlessChk').checked = S.seamless;
  player.loop = wantLoop();
  preKey = ''; schedulePreload();
  if (notify) toast(S.seamless ? 'Seamless: on — no black gap when looping or going to the next item' : 'Seamless: off');
  save();
}
$('#seamlessBtn').onclick = () => setSeamless(!S.seamless, true);
$('#seamlessChk').addEventListener('change', (e) => setSeamless(e.target.checked, true));

// ---- Seamless: load the item that plays next in advance, so the switch has no gap ----
let preKey = '';
function autoNextIndex() {
  if (S.current < 0 || !player.src) return -1;
  if (S.sleep?.mode === 'end' || sleepStopping) return -1;
  // a scheduled video: only the next scheduled one is loaded in advance (after the last, the schedule decides)
  const cs = S.queue[S.current];
  if (cs && cs.sched) { const j = S.queue.findIndex(x => inRun(x) && x !== cs); return j; }
  if (schedRun) return -1;
  if (S.loopMode === 'one') return S.current;
  return upNext();
}
function doPreload() {
  let msg = { cmd: 'preload', url: null }, key = '';
  if (S.seamless) {
    const manual = !S.autoAdvance && S.loopMode !== 'one';
    const j = manual ? -1 : autoNextIndex();
    const t = manual ? (player.src ? pvT : null) : (j >= 0 ? S.queue[j] : null);
    if (t) {
      const r = playable.get(t.path);
      if (!r) prepareTrack(t, {}).then(() => schedulePreload());
      else if (r.state === 'native' || r.state === 'ready') {
        const start = isPic(t) ? 0 : (t.startAt || 0), dur = isPic(t) ? imgDur(t) : 0;
        key = `${r.url}|${t.kind}|${start}|${dur}|${manual}|${t.imgFit || ''}`;
        msg = { cmd: 'preload', url: r.url, kind: t.kind || 'video', startAt: start, dur, auto: !manual, title: t.name, fit: isPic(t) ? t.imgFit || '' : '' };
      }
    }
  }
  if (key === preKey) return;
  preKey = key;
  api.out.cmd(msg);
}
const schedulePreload = debounce(doPreload, 250);

// ---- transport buttons ----
$('#playBtn').onclick = togglePlay;
$('#nextBtn').onclick = () => next(false);
$('#prevBtn').onclick = prev;
$('#stopBtn').onclick = () => stop();

// ---- fade out ----
let fadeTimer = null;
function cancelFade() {
  if (!fadeTimer) return;
  clearInterval(fadeTimer); fadeTimer = null; fading = false;
  applyVolume();
}
function fadeOut(seconds = S.fadeLen) {
  if (player.paused || fading) return;
  fading = true;
  const start = player.volume, steps = Math.max(1, seconds * 20); let k = 0;
  fadeTimer = setInterval(() => {
    k++; player.volume = Math.max(0, start * (1 - k / steps));
    if (k >= steps) { clearInterval(fadeTimer); fadeTimer = null; fading = false; sleepStopping = false; freezePosition(); player.stop(); applyVolume(); }
  }, 50);
}
$('#fadeBtn').onclick = () => fadeOut();

// ---- volume ----
const vol = $('#volume');
function applyVolume() {
  if (!fading && !ftbVolTimer) player.volume = S.muted || ftbMute ? 0 : Math.pow(S.volume / 100, 2); // perceptual curve (silent while faded to black)
  vol.value = S.volume;
  vol.style.setProperty('--p', (S.muted ? 0 : S.volume) + '%');
  setIcon($('#muteBtn'), S.muted || S.volume === 0 ? 'mute' : S.volume < 50 ? 'volLow' : 'vol');
}
vol.addEventListener('input', () => { S.volume = +vol.value; S.muted = false; applyVolume(); save(); });
vol.addEventListener('wheel', (e) => { e.preventDefault(); changeVolume(e.deltaY < 0 ? 5 : -5); }, { passive: false });
$('#muteBtn').onclick = () => { S.muted = !S.muted; applyVolume(); save(); };
function changeVolume(d) { S.volume = clamp(S.volume + d, 0, 100); S.muted = false; applyVolume(); save(); }

// ================= SOUND OUTPUT (sound card) =================
// The preview ("Listen") and the program (what the audience hears) never share a sound card: the preview would be
// heard by the audience. "System default" counts as the card it stands for (the same groupId).
let devOpts = [];                        // [{ id, label }] as found
const devGroup = new Map();              // deviceId -> groupId (the physical card)
const sameCard = (a, b) => (a || 'default') === (b || 'default') || (!!devGroup.get(a) && devGroup.get(a) === devGroup.get(b));
const cardName = (id) => (devOpts.find(o => o.id === id)?.label || 'that sound card');
// in the preview's list the program's card is greyed out and labelled
function markCards() {
  const mark = (sels, otherId, tag, skip) => sels.forEach(sel => [...sel.options].forEach(o => {
    const base = devOpts.find(d => d.id === o.value)?.label || o.textContent;
    const off = !skip && sameCard(o.value, otherId);
    o.disabled = off; o.textContent = off ? `${base} — ${tag}` : base;
  }));
  mark([$('#cueSelect'), $('#pvCueSel')], S.outputDeviceId, 'program sound', false);
  mark([$('#outputSelect'), $('#outputSelect2')], S.cueDeviceId, 'preview sound', true);   // (the program may take any card)
}
async function refreshDevices() {
  let devs = [];
  try { devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput'); } catch {}
  const opts = [];
  const seen = new Set();
  devGroup.clear();
  for (const [n, d] of devs.entries()) {
    if (seen.has(d.deviceId)) continue; seen.add(d.deviceId);
    if (d.groupId) devGroup.set(d.deviceId, d.groupId);
    let label = d.label || `Output device ${n + 1}`;
    if (d.deviceId === 'default') label = 'System default' + (d.label ? ` (${d.label.replace(/^Default\s*-\s*/i, '')})` : '');
    if (d.deviceId === 'communications') label = 'Communications' + (d.label ? ` (${d.label.replace(/^Communications\s*-\s*/i, '')})` : '');
    opts.push({ id: d.deviceId, label });
  }
  if (!opts.some(o => o.id === 'default')) opts.unshift({ id: 'default', label: 'System default' });
  devOpts = opts;
  const missing = S.outputDeviceId !== 'default' && !opts.some(o => o.id === S.outputDeviceId);
  const html = opts.map(o => `<option value="${esc(o.id)}">${esc(o.label)}</option>`).join('');
  for (const sel of [$('#outputSelect'), $('#outputSelect2'), $('#cueSelect'), $('#pvCueSel')]) { sel.innerHTML = html; }
  if (S.cueDeviceId !== 'default' && !opts.some(o => o.id === S.cueDeviceId)) S.cueDeviceId = 'default';
  $('#cueSelect').value = $('#pvCueSel').value = S.cueDeviceId;
  if (missing) {
    toast('Saved sound output not found — using system default');
    await setOutput('default', false);
  } else {
    $('#outputSelect').value = $('#outputSelect2').value = S.outputDeviceId;
  }
  // (a card came or went: the preview may now be on the program's card)
  if (S.pvListen && sameCard(S.cueDeviceId, S.outputDeviceId)) { setListen(false, true); toast('Listen is off: the preview sound card is now the same as the program sound'); }
  markCards();
}
async function setOutput(id, notify = true) {
  // (the program may go to the preview's card: then Listen goes off, so the audience never hears the preview)
  const takesPreviewCard = !sameCard(S.outputDeviceId, S.cueDeviceId) && sameCard(id, S.cueDeviceId);
  S.outputDeviceId = id;
  await player.setSinkId(id);
  if (notify) toast('Sound output: ' + ($('#outputSelect').selectedOptions[0]?.textContent || id));
  $('#outputSelect').value = $('#outputSelect2').value = S.outputDeviceId;
  if (S.pvListen && sameCard(S.cueDeviceId, S.outputDeviceId)) setListen(false, true);
  if (takesPreviewCard && notify) toast(`Sound output: ${cardName(id)} — it was the preview sound card: choose another one for the preview to listen again`);
  markCards();
  save();
  return true;
}
$('#outputSelect').addEventListener('change', (e) => setOutput(e.target.value));
$('#outputSelect2').addEventListener('change', (e) => { $('#outputSelect').value = e.target.value; setOutput(e.target.value); });
$('#refreshDevBtn').onclick = () => { refreshDevices(); toast('Device list refreshed'); };
navigator.mediaDevices?.addEventListener?.('devicechange', debounce(refreshDevices, 400));

// ================= PICTURE SIZE & BACKGROUND =================
const FIT_NAMES = { contain: 'Fit to screen', cover: 'Fill screen', fill: 'Stretch', none: 'Original size', 'scale-down': 'Original size, shrink if too big' };
const BG_NAMES = { black: 'black', white: 'white', blur: 'blurred picture' };
const picFitOf = (t) => (t && t.imgFit) || S.imageFit;
// the screen the pictures are shown on (for "original size" in the small monitors)
function screenPx() {
  const d = outStatus.mode === 'screen' ? displaysList.find(x => x.n === outStatus.n) : null;
  return d ? { w: d.width, h: d.height } : { w: 1920, h: 1080 };
}
// show a picture in a small monitor the way it will look on the screen
function stylePic(img, frame, blur, t) {
  if (!img || !frame) return;
  const pic = isPic(t);
  const fit = picFitOf(t), bg = S.imageBg;
  frame.classList.toggle('bg-white', pic && bg === 'white');
  if (blur) { blur.style.display = pic && bg === 'blur' ? 'block' : 'none'; if (pic) blur.style.backgroundImage = `url("${String(t.url).replace(/"/g, '%22')}")`; }
  const reset = () => { img.style.left = img.style.top = '0'; img.style.width = img.style.height = '100%'; };
  const apply = () => {
    if (pic && (fit === 'none' || fit === 'scale-down')) {
      const inf = info.get(t.path) || {};
      const nw = img.naturalWidth || inf.width || 0, nh = img.naturalHeight || inf.height || 0;
      const scr = screenPx();
      const w = nw / scr.w * 100, h = nh / scr.h * 100;
      if (!nw || (fit === 'scale-down' && (w > 100 || h > 100))) { reset(); img.style.objectFit = 'contain'; return; }
      img.style.objectFit = 'fill';
      img.style.width = w + '%'; img.style.height = h + '%';
      img.style.left = (100 - w) / 2 + '%'; img.style.top = (100 - h) / 2 + '%';
    } else { reset(); img.style.objectFit = pic ? fit : 'contain'; }
  };
  if (pic && !img.complete) img.addEventListener('load', apply, { once: true });
  apply();
}
function setPicFit(t, v) {
  if (!t || !isPic(t)) return;
  t.imgFit = v || '';
  if (S.queue[S.current] === t && player.src) api.out.cmd({ cmd: 'picStyle', fit: t.imgFit, bg: '' });
  preKey = ''; schedulePreload();
  pvInfo(); pgSync(true); renderQueueDebounced(); save();
  toast(`“${t.name}”: ${t.imgFit ? FIT_NAMES[t.imgFit] : `default size (${FIT_NAMES[S.imageFit]})`}`);
}
function setImageFit(v, notify) {
  S.imageFit = FIT_NAMES[v] ? v : 'contain';
  $('#imgFitSel').value = S.imageFit;
  pushOutSettings(); pvInfo(); pgSync(true);
  if (notify) toast(`Pictures: ${FIT_NAMES[S.imageFit]}`);
}
function setImageBg(v, notify) {
  S.imageBg = BG_NAMES[v] ? v : 'black';
  $('#imgBgSel').value = S.imageBg;
  pushOutSettings(); pvInfo(); pgSync(true);
  if (notify) toast(`Behind pictures: ${BG_NAMES[S.imageBg]}`);
}
// the picture shown after a video ends
function setLogoFit(v, notify) {
  S.logoFit = FIT_NAMES[v] ? v : 'contain';
  $('#logoFitSel').value = S.logoFit;
  pushOutSettings();
  if (notify) toast(`Picture after a video: ${FIT_NAMES[S.logoFit]}`);
}
function setLogoBg(v, notify) {
  S.logoBg = BG_NAMES[v] ? v : 'black';
  $('#logoBgSel').value = S.logoBg;
  pushOutSettings();
  if (notify) toast(`Behind the picture after a video: ${BG_NAMES[S.logoBg]}`);
}
$('#imgFitSel').addEventListener('change', (e) => setImageFit(e.target.value, true));
$('#imgBgSel').addEventListener('change', (e) => setImageBg(e.target.value, true));
$('#logoFitSel').addEventListener('change', (e) => setLogoFit(e.target.value, true));
$('#logoBgSel').addEventListener('change', (e) => setLogoBg(e.target.value, true));

// ================= PREVIEW (top of the queue) =================
// Shows the next video. Move its head and that video will start from there.
const pv = $('#pvVideo'), pvImg = $('#pvImg'), pvFrame = $('#pvFrame'), pvSeek = $('#pvSeek');
let pvT = null;        // what the preview shows
let pvPinned = null;   // a queue entry or library video the user picked; null = follow "up next"
let pvUrl = '', pvScrub = false, pvUserPlay = false;
// YouTube items are previewed with a muted YouTube player
let ytBase = '';
let pvYt = null, pvYtState = { t: 0, d: 0, s: -1, ready: false };
function pvYtCmd(cmd, extra) { try { pvYt && pvYt.contentWindow.postMessage(Object.assign({ bkytCmd: cmd }, extra || {}), '*'); } catch {} }
function pvYtLoad(t) {
  if (!pvYt) { pvYt = document.createElement('iframe'); pvYt.className = 'pv-yt'; pvYt.allow = 'autoplay; encrypted-media'; pvYt.setAttribute('tabindex', '-1'); pvFrame.insertBefore(pvYt, pvFrame.firstChild); }
  pvYtState = { t: t.startAt || 0, d: durations.get(t.path) || 0, s: -1, ready: false };
  pvYt.src = ytBase ? `${ytBase}/yt.html?id=${encodeURIComponent(ytIdOf(t))}&start=${Math.floor(t.startAt || 0)}&mute=1` : 'about:blank';
}
function pvYtClear() { if (pvYt && pvYt.src !== 'about:blank') pvYt.src = 'about:blank'; pvYtState.ready = false; }
window.addEventListener('message', (e) => {
  const m = e.data;
  if (!m || !m.bkyt || !pvYt || e.source !== pvYt.contentWindow) return;
  if (m.type === 'ready') { pvYtState.ready = true; if (m.d) pvYtState.d = m.d; }
  if (isFinite(m.t)) pvYtState.t = m.t;
  if (isFinite(m.d) && m.d > 0) { pvYtState.d = m.d; if (pvT && isYT(pvT) && !durations.get(pvT.path)) { durations.set(pvT.path, m.d); renderQueueDebounced(); } }
  if (m.type === 'state') {
    const playing = m.s === 1;
    pvFrame.classList.toggle('playing', playing); setIcon($('#pvPlayBtn'), playing ? 'pause' : 'play'); pvCtlSync();
    if (m.s === 2 && pvUserPlay && pvT) { setStart(pvT, pvYtState.t); pvUserPlay = false; }
  }
  if (m.type === 'error' && pvT && isYT(pvT)) { $('#pvWait').hidden = false; $('#pvWaitText').textContent = m.code === 101 || m.code === 150 ? "This video can't play outside YouTube — use Download instead" : "Can't preview this YouTube video"; $('#pvProg').style.width = '0'; }
  if (!pvScrub) pvSeekUpdate();
});
const pvIsYT = () => !!pvT && isYT(pvT);
const pvHasMedia = () => pvIsYT() ? pvYtState.ready : !!pv.getAttribute('src');
const pvCurTime = () => pvIsYT() ? pvYtState.t : (pv.currentTime || 0);
function pvSeekTo(t, final) {
  if (pvIsYT()) { pvYtState.t = t; pvYtCmd('seek', { t, ahead: !!final, keepPaused: true }); return; }
  if (!final && pv.fastSeek) pv.fastSeek(t); else pv.currentTime = t;
}
function pvTarget() {
  if (pvPinned && (pvPinned._lib || S.queue.includes(pvPinned))) return pvPinned;
  pvPinned = null;
  const j = upNext();
  return j >= 0 ? S.queue[j] : null;
}
function updatePreview() {
  const t = pvTarget();
  if (t !== pvT) { pvT = t; loadPreview(); }
  pvInfo();
}
function pvInfo() {
  const t = pvT;
  const qi = t ? S.queue.indexOf(t) : -1, nx = upNext();
  const isNext = !!t && !t._lib && qi === nx;
  $('#pvBackBtn').hidden = !pvPinned;
  $('#pvAddBtn').hidden = !(t && t._lib);
  $('#pvTitle').textContent = S.ui === 'broadcast' ? 'Preview · Program' : (S.theme === 'studio' || pvPinned ? 'Preview' : 'Up next · Preview');
  $('#pvLabel').textContent = !t ? '' : t._lib ? 'From the library (not in the queue)' : isNext ? (S.current < 0 ? 'Plays first' : (isPic(t) ? 'Next picture' : 'Next video')) : `Queue item ${qi + 1}`;
  $('#pvTag').textContent = !t ? '' : t._lib ? 'PREVIEW' : isNext ? 'NEXT' : `#${qi + 1}`;
  $('#pvName').textContent = t ? t.name : (S.queue.length ? 'End of the queue' : 'Add videos to the queue');
  $('#pvMeta').textContent = t ? `${t.rootName} · ${metaText(t)}` : '';
  pvFrame.classList.toggle('empty', !t);
  pvFrame.classList.toggle('pic', isPic(t));
  pvFrame.classList.toggle('ytm', isYT(t) || isDL(t));
  $('#pvEmpty span').textContent = S.queue.length ? 'Nothing after this one' : 'Nothing up next';
  pvSeek.closest('.pv-col').classList.toggle('pic', isPic(t));
  $('#pvStart').hidden = !t || isPic(t);
  $('#pvPicDur').hidden = !isPic(t);
  $('#pvPicFit').hidden = !isPic(t);
  stylePic($('#pvImg'), pvFrame, $('#pvBlur'), isPic(t) ? t : null);
  if (isPic(t)) {
    const sel = $('#pvDurSel');
    sel.value = t.imgDur === undefined || t.imgDur === null ? '' : String(t.imgDur);
    sel.disabled = studioMode();
    sel.title = studioMode() ? 'Studio: pictures stay on the screen until you press Next / TAKE' : 'How long this picture stays on the screen';
    const fs = $('#pvFitSel');
    fs.value = t.imgFit || '';
    fs.options[0].textContent = `Default (${FIT_NAMES[S.imageFit]})`;
    sel.options[0].textContent = studioMode() ? 'Until Next (Studio)' : `Default (${S.imageSecs ? fmtTime(S.imageSecs) : 'until Next'})`;
  }
  $('#pvStartTime').textContent = fmtTime(t?.startAt || 0);
  $('#pvFromStart').hidden = isPic(t);
  for (const id of ['#pvFromStart', '#pvPlayNow', '#pvAddBtn']) $(id).disabled = !t;
  $('#pvFromStart').disabled = !t || !(t.startAt > 0);
  $('#pvListenBtn').hidden = isPic(t) || isYT(t) || isDL(t);
  pgSync(false);
}
async function loadPreview() {
  const t = pvT;
  pvUserPlay = false;
  pv.pause();
  $('#pvWait').hidden = true;
  if (!t) { pv.removeAttribute('src'); pv.load(); pvImg.removeAttribute('src'); pvUrl = ''; pvYtClear(); pvSeekUpdate(); return; }
  if (isYT(t)) { pv.removeAttribute('src'); pv.load(); pvImg.removeAttribute('src'); pvUrl = ''; pvYtLoad(t); pvSeekUpdate(); return; }
  pvYtClear();
  if (isDL(t)) { pv.removeAttribute('src'); pv.load(); pvImg.removeAttribute('src'); pvUrl = ''; $('#pvWait').hidden = false; $('#pvWaitText').textContent = 'Downloading from YouTube…'; $('#pvProg').style.width = ((t.dl && t.dl.progress) || 0) + '%'; pvSeekUpdate(); return; }
  if (isPic(t)) { pv.removeAttribute('src'); pv.load(); pvUrl = ''; pvImg.src = t.url; pvSeekUpdate(); return; }
  pvImg.removeAttribute('src');
  let r = playable.get(t.path);
  if (!r) r = await prepareTrack(t, {});
  if (pvT !== t) return;
  previewProgress(r);
}
function pvSetSrc(t, url) {
  $('#pvWait').hidden = true;
  const startHere = () => { if (pvT === t && isFinite(pv.duration)) { pv.currentTime = Math.min(t.startAt || 0, Math.max(0, pv.duration - 0.3)); pvSeekUpdate(); } };
  if (pvUrl === url) { startHere(); return; }
  pvUrl = url;
  pv.src = url;
  pv.addEventListener('loadedmetadata', () => {
    if (pvT !== t) return;
    if (isFinite(pv.duration) && !durations.get(t.path)) { durations.set(t.path, pv.duration); pvInfo(); }
    startHere();
  }, { once: true });
}
function previewProgress(r) {
  if (!pvT || isPic(pvT) || !r) return;
  if (r.state === 'ready' || r.state === 'native') { pvSetSrc(pvT, r.url); return; }
  $('#pvWait').hidden = false;
  $('#pvWaitText').textContent = r.state === 'failed' ? `Can't play this file${r.error ? ' — ' + r.error : ''}` :
    r.state === 'converting' ? `Preparing for playback… ${r.progress || 0}%` : 'Waiting to be prepared…';
  $('#pvProg').style.width = (r.progress || 0) + '%';
}
pv.addEventListener('error', async () => {
  if (!pvT || !pv.getAttribute('src')) return;
  const t = pvT, r = playable.get(t.path);
  if (r && r.state === 'native') { pvUrl = ''; previewProgress(await prepareTrack(t, { force: true })); }
});
const pvDur = () => pvIsYT() ? (pvYtState.d || durations.get(pvT.path) || 0) : (isFinite(pv.duration) && pv.duration > 0 ? pv.duration : (pvT ? durations.get(pvT.path) || 0 : 0));
function pvSeekUpdate() {
  const d = pvDur(), c = pvCurTime();
  if (!pvScrub) { const p = d ? c / d * 1000 : 0; pvSeek.value = p; pvSeek.style.setProperty('--p', p / 10 + '%'); }
  $('#pvTc').textContent = pvT && !isPic(pvT) && d && pvHasMedia() ? `${fmtTime(c)} / ${fmtTime(d)}` : '';
  pvSeek.disabled = !pvT || isPic(pvT) || !d || !pvHasMedia();
  pvCtlSync(d, c);
}
// the bar under the preview: play / pause, time, listen, volume, preview sound card
function pvCtlSync(d = pvDur(), c = pvCurTime()) {
  const has = !!pvT && !isPic(pvT) && pvHasMedia();
  const b = $('#pvCtlPlay');
  b.disabled = !has;
  setIcon(b, pvFrame.classList.contains('playing') ? 'pause' : 'play');
  $('#pvCtlTime').textContent = !pvT ? '' : isPic(pvT) ? 'Picture' : (has && d ? `${fmtTime(c)} / ${fmtTime(d)}` : '–:–');
  $('#pvCtl').classList.toggle('yt', pvIsYT());
}
$('#pvCtlPlay').onclick = () => togglePreviewPlay();
$('#pvVol').addEventListener('input', (e) => {
  S.cueVolume = +e.target.value; applyCueVolume(); save();
  if (!S.pvListen && S.cueVolume > 0) setListen(true, true);   // turning the volume up = I want to hear it
});
$('#pvCueSel').addEventListener('change', (e) => setCueOutput(e.target.value));
pv.addEventListener('timeupdate', pvSeekUpdate);
pv.addEventListener('durationchange', pvSeekUpdate);
pv.addEventListener('emptied', pvSeekUpdate);
// moving the head = "start the video from here"
function setStart(t, sec) {
  if (!t || isPic(t)) return;
  sec = sec < 0.5 ? 0 : Math.round(sec * 10) / 10;
  if ((t.startAt || 0) === sec) return;
  t.startAt = sec;
  $('#pvStartTime').textContent = fmtTime(sec);
  $('#pvFromStart').disabled = !(sec > 0);
  renderQueueDebounced(); schedulePreload(); save();
}
pvSeek.addEventListener('input', () => {
  if (!pvT) return;
  pvScrub = true;
  const tt = pvSeek.value / 1000 * pvDur();
  pvSeek.style.setProperty('--p', pvSeek.value / 10 + '%');
  pvSeekTo(tt, false);
  $('#pvTc').textContent = `${fmtTime(tt)} / ${fmtTime(pvDur())}`;
  setStart(pvT, tt);
});
pvSeek.addEventListener('change', () => {
  if (!pvT) return;
  const tt = pvSeek.value / 1000 * pvDur();
  pvSeekTo(tt, true);
  pvScrub = false;
  setStart(pvT, tt);
});
function togglePreviewPlay() {
  if (pvIsYT()) { if (!pvYtState.ready) return; if (pvFrame.classList.contains('playing')) pvYtCmd('pause'); else { pvUserPlay = true; pvYtCmd('play'); } return; }
  if (!pvT || isPic(pvT) || !pv.getAttribute('src')) return;
  if (pv.paused) { pvUserPlay = true; pv.play().catch(() => {}); } else pv.pause();
}
$('#pvPlayBtn').onclick = togglePreviewPlay;
pv.addEventListener('play', () => { pvFrame.classList.add('playing'); setIcon($('#pvPlayBtn'), 'pause'); pvCtlSync(); });
pv.addEventListener('pause', () => {
  pvFrame.classList.remove('playing'); setIcon($('#pvPlayBtn'), 'play'); pvCtlSync();
  if (pvUserPlay && pvT && !pv.ended) setStart(pvT, pv.currentTime);   // where you pause the preview = where it starts
  pvUserPlay = false;
});
$('#pvFromStart').onclick = () => { if (!pvT) return; setStart(pvT, 0); pvSeekTo(0, true); pvSeekUpdate(); toast(`“${pvT.name}” will start from the beginning`); };
$('#pvPlayNow').onclick = () => {
  const t = pvT; if (!t) return;
  if (t._lib) { pvPinned = null; playNow(t); return; }
  const i = S.queue.indexOf(t);
  if (i < 0) return;
  pvPinned = null;
  // a queue item taken out of order moves up to just after the playing one: it joins the played (faded) part once it
  // has played, the items it skipped stay unplayed, and the queue carries on from where it was
  if (!S.shuffle && !schedRun && !t.sched && S.current >= 0 && i !== S.current && i !== S.current + 1) moveEntries([t], S.current + 1);
  playIndex(S.queue.indexOf(t));
};
$('#pvAddBtn').onclick = () => {
  const t = pvT; if (!t || !t._lib) return;
  const [e] = addToQueue([t]);
  pvPinned = e; updatePreview();
};
$('#pvBackBtn').onclick = () => { pvPinned = null; updatePreview(); };
$('#pvFitSel').addEventListener('change', (e) => { if (pvT && isPic(pvT)) setPicFit(pvT, e.target.value); });
$('#pvDurSel').addEventListener('change', (e) => {
  if (!pvT || !isPic(pvT)) return;
  pvT.imgDur = e.target.value === '' ? undefined : +e.target.value;
  const cur = S.queue[S.current];
  if (cur === pvT && player.src) api.out.cmd({ cmd: 'dur', v: imgDur(cur) });
  pvInfo(); renderQueue(); save();
});
function previewQueue(i) {
  const t = S.queue[i]; if (!t) return;
  pvPinned = i === upNext() ? null : t;
  updatePreview();
  if (isShown('preview')) $('#pvPane').scrollIntoView?.({ block: 'nearest' });
}
function previewLibrary(t) {
  if (isChannel(t)) { channelNow(t.liveCh).then(r => { if (r) previewLibrary(r); }); return; }   // what the channel streams now
  pvPinned = { ...t, _lib: true, startAt: 0 };
  updatePreview();
}
// drag a video onto the preview — from the queue, the library or Windows Explorer — to preview it (TAKE then plays it)
const pvDropCol = $('#pvFrame').closest('.pv-col');
const pvCanDrop = (e) => !!drag || [...(e.dataTransfer?.types || [])].includes('Files');
let pvDropDepth = 0;
pvDropCol.addEventListener('dragenter', (e) => { if (!pvCanDrop(e)) return; pvDropDepth++; pvDropCol.classList.add('drop-on'); });
pvDropCol.addEventListener('dragleave', () => { if (--pvDropDepth <= 0) { pvDropDepth = 0; pvDropCol.classList.remove('drop-on'); } });
pvDropCol.addEventListener('dragover', (e) => { if (!pvCanDrop(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = drag ? (drag.type === 'queue' ? 'move' : 'copy') : 'copy'; });
pvDropCol.addEventListener('drop', async (e) => {
  if (!pvCanDrop(e)) return;
  e.preventDefault(); e.stopPropagation();
  pvDropDepth = 0; pvDropCol.classList.remove('drop-on'); dragDepth = 0; $('#dropHint').classList.remove('show');
  const d = drag; drag = null; clearDropMarks();
  if (d && d.type === 'queue') {
    const i = S.queue.indexOf(d.items[0]);
    if (i >= 0) { previewQueue(i); toast(`In the preview: ${S.queue[i].name} — TAKE to play it`); }
    return;
  }
  let t = d && d.type === 'results' ? d.tracks[0] : null;
  if (!d) {
    const paths = [...e.dataTransfer.files].map(f => api.pathForFile(f)).filter(Boolean);
    const { tracks } = await api.classifyPaths(paths);
    t = tracks[0];
    if (!t) { toast('Drop a video or a picture on the preview'); return; }
  }
  if (!t) return;
  previewLibrary(t);
  toast(`In the preview: ${t.name || 'video'} — TAKE to play it (it is added to the queue then)`);
});
// "Listen": hear the preview on a second sound card / headphones
function applyCueVolume() {
  pv.volume = Math.pow(S.cueVolume / 100, 2);
  for (const r of [$('#cueVol'), $('#pvVol')]) { r.value = S.cueVolume; r.style.setProperty('--p', S.cueVolume + '%'); }
}
async function setCueOutput(id, notify = true) {
  if (sameCard(id, S.outputDeviceId) && !(id === 'default' && !notify)) {
    if (notify) toast(`${cardName(id)} is the program sound (what the audience hears) — choose another sound card for the preview, for example headphones`);
    $('#cueSelect').value = $('#pvCueSel').value = S.cueDeviceId;
    return false;
  }
  try {
    if (typeof pv.setSinkId === 'function') await pv.setSinkId(id === 'default' ? '' : id);
    S.cueDeviceId = id;
    if (notify) toast('Preview sound: ' + ($('#cueSelect').selectedOptions[0]?.textContent || id));
  } catch { toast("Couldn't switch the preview sound to that device"); S.cueDeviceId = 'default'; }
  $('#cueSelect').value = $('#pvCueSel').value = S.cueDeviceId;
  markCards();
  save();
  return true;
}
$('#cueSelect').addEventListener('change', (e) => setCueOutput(e.target.value));
$('#cueVol').addEventListener('input', (e) => { S.cueVolume = +e.target.value; applyCueVolume(); save(); });
let cueWarned = false;
function setListen(on, quiet) {
  // the preview is never heard on the audience's speakers: Listen needs its own sound card
  if (on && sameCard(S.cueDeviceId, S.outputDeviceId)) {
    on = false;
    if (!quiet || !cueWarned) toast('Listen needs its own sound card — the preview would be heard by the audience. Choose your headphones next to the preview volume');
    cueWarned = true; quiet = true;
  }
  S.pvListen = !!on;
  pv.muted = !S.pvListen;
  $('#pvListenBtn').classList.toggle('on', S.pvListen);
  if (!quiet) toast(S.pvListen ? 'Listen: on (only on the preview sound output)' : 'Listen: off — the preview is silent');
}
$('#pvListenBtn').onclick = () => setListen(!S.pvListen);

// ================= PLAY ON: Window / Screen 1 / Screen 2 … =================
let displaysList = [];
let outStatus = { mode: 'window', visible: false };
function renderPlayOn() {
  const active = outStatus.mode === 'screen' ? 's' + outStatus.n : 'window';
  const opts = [`<option value="window">Window (move and resize)</option>`,
    ...displaysList.map(d => `<option value="s${d.n}">Screen ${d.n} · ${esc(d.label)} · ${d.width}×${d.height}${d.primary ? ' (main)' : ''}</option>`)];
  for (const sel of [$('#playOnSelect'), $('#playOnSelect2')]) {
    if (!sel) continue;
    sel.innerHTML = opts.join('');
    sel.value = active;
    sel.title = (outStatus.mode === 'screen' ? 'Full screen on this screen, always on top, mouse locked' : 'Plays in a window you can move and resize') + ' (0 = window, 1–9 = screen)';
  }
  const pill = $('#outPill');
  const where = outStatus.mode === 'screen' ? `Screen ${outStatus.n}` : 'Window';
  pill.textContent = outStatus.missing && outStatus.mode === 'window' ? `Screen ${outStatus.missing} not found · Window`
    : outStatus.visible ? (outStatus.mode === 'screen' ? `On ${where}` : 'In a window') : `${where} · ready`;
  pill.classList.toggle('live', !!outStatus.visible && !player.paused);
  pill.title = outStatus.mode === 'screen' ? `The video plays full screen on Screen ${outStatus.n}${outStatus.label ? ' (' + outStatus.label + ')' : ''}` : 'The video plays in a window';
  $('#lockPill').hidden = outStatus.mode !== 'screen';
  $('#lockText').textContent = S.mouseMode === 'pass' ? 'Mouse passes through' : 'Mouse locked';
  updateLiveBadge();
  pgSync(false);
}
async function choosePlayOn(k) {
  const d = displaysList.find(x => 's' + x.n === k);
  const s = await api.out.playOn(d ? { mode: 'screen', id: d.id, n: d.n } : { mode: 'window' });
  outStatus = s;
  if (!s.coversApp || player.src) { outStatus = await api.out.show(); }
  renderPlayOn(); showNowPlaying();
  if (s.mode === 'screen') toast(`Plays full screen on Screen ${s.n}${s.label ? ' (' + s.label + ')' : ''}${s.coversApp ? ' — it covers this window. Press Esc to move it into a window.' : ''}`);
  else toast('Plays in a window — move or resize it, double-click it for full screen');
}
$('#playOnSelect').addEventListener('change', (e) => choosePlayOn(e.target.value));
$('#playOnSelect2').addEventListener('change', (e) => choosePlayOn(e.target.value));
api.out.onStatus((s) => { outStatus = s; renderPlayOn(); showNowPlaying(); });
api.out.onDisplays((l) => { displaysList = l; renderPlayOn(); });
async function toWindow() {
  if (outStatus.mode === 'window' && outStatus.full) { api.out.exitFull(); return; }
  if (outStatus.mode !== 'screen') return;
  outStatus = await api.out.playOn({ mode: 'window' });
  renderPlayOn();
  toast('The video is now in a window — choose a screen in “Play on” to send it back');
}
// ---- FTB / PIC: fade to black, or to the default picture (Settings › Video screen) — the picture, and the sound if
// chosen, over S.ftbLen seconds. On the screen each is held for a moment (its button, or the B / I key) so it is never
// pressed by accident; coming back is one press. One replaces the other. The remote, Stream Deck and the global
// shortcut do it at once (they are chosen on purpose).
const FADES = {
  black: { btns: ['#blackBtn2', '#blackBtn'], hint: '#ftbHint', key: 'B', btn: 'FTB', name: 'Fade to black' },
  pic: { btns: ['#picBtn2', '#picBtn'], hint: '#picHint', key: 'I', btn: 'PIC', name: 'Fade to the default picture' },
};
// what PIC fades to: the default picture; when none is chosen, the Logo picture; with neither, a plain black screen
const picUrl = () => S.defPic || S.logo || '';
function sendFade(kind) {
  api.out.cmd(kind === 'black' ? { cmd: 'black', on: S.black, dur: S.ftbLen } : { cmd: 'defpic', on: S.pic, dur: S.ftbLen, url: picUrl(), fit: S.defPicFit });
}
function setFade(kind, on, quiet) {
  ftbEnd(false);
  const other = kind === 'black' ? 'pic' : 'black';
  if (on && S[other]) { S[other] = false; sendFade(other); }
  S[kind] = !!on; sendFade(kind);
  ftbSound(S.black || S.pic);
  for (const k of Object.keys(FADES)) {
    FADES[k].btns.forEach(s => $(s)?.classList.toggle('on', !!S[k]));
    const h = $(FADES[k].hint); if (h) h.textContent = S[k] ? 'back' : 'hold';
  }
  $('#pgmFrame').style.setProperty('--ftb', S.ftbLen + 's');      // (the Program monitor fades as the screen does)
  updateLiveBadge(); pgSync(false);
  const what = kind === 'pic' && !S.defPic ? (S.logo ? 'Fade to the Logo picture' : 'Fade to a plain screen (no picture chosen)') : FADES[kind].name;
  if (!quiet) toast(S[kind] ? `${what}${S.ftbSound ? ' — picture and sound' : ''} (press ${FADES[kind].btn} or ${FADES[kind].key} to come back)` : 'Back to the video');
}
function setBlack(on) { setFade('black', on); }
function setPic(on) { setFade('pic', on); }
const FTB_HOLD_MS = 800;
let ftbHold = null;             // a hold in progress: { kind, timer, btns }
function ftbStart(kind = 'black') {
  if (S[kind]) { setFade(kind, false); return; }     // coming back: one press
  if (ftbHold) return;
  const btns = FADES[kind].btns.map(s => $(s)).filter(Boolean);
  btns.forEach(b => { b.style.setProperty('--hold', FTB_HOLD_MS + 'ms'); b.classList.add('holding'); });
  ftbHold = { kind, btns, timer: setTimeout(() => setFade(kind, true), FTB_HOLD_MS) };
}
// let go: before the time, nothing happens (it says how); released = the user let go (not a cancel)
function ftbEnd(released) {
  if (!ftbHold) return;
  const f = FADES[ftbHold.kind];
  clearTimeout(ftbHold.timer); ftbHold.btns.forEach(b => b.classList.remove('holding')); ftbHold = null;
  if (released) toast(`${f.name}: hold ${f.btn} (or the ${f.key} key) for a moment`);
}
for (const [kind, f] of Object.entries(FADES)) for (const id of f.btns) {
  const b = $(id); if (!b) continue;
  b.addEventListener('pointerdown', (e) => { if (e.button === 0) { e.preventDefault(); ftbStart(kind); } });
  b.addEventListener('pointerup', () => ftbEnd(true));
  b.addEventListener('pointerleave', () => ftbEnd(false));
  b.addEventListener('pointercancel', () => ftbEnd(false));
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); });   // (only a hold does it)
}
window.addEventListener('blur', () => ftbEnd(false));
document.addEventListener('keyup', (e) => { if (e.code === 'KeyB' || e.code === 'KeyI') ftbEnd(true); });
// the sound fades with the picture (and comes back with it)
let ftbVolTimer = null, ftbMute = false;
function ftbSound(down) {
  clearInterval(ftbVolTimer); ftbVolTimer = null;
  if (!S.ftbSound) { if (ftbMute) { ftbMute = false; applyVolume(); } return; }
  if (down === ftbMute && !down) return;
  ftbMute = down;
  const from = player.volume, to = down ? 0 : (S.muted ? 0 : Math.pow(S.volume / 100, 2));
  const steps = Math.max(1, Math.round(S.ftbLen * 20)); let k = 0;
  ftbVolTimer = setInterval(() => {
    k++; if (!fading) player.volume = from + (to - from) * Math.min(1, k / steps);
    if (k >= steps) { clearInterval(ftbVolTimer); ftbVolTimer = null; if (!down) applyVolume(); }
  }, 50);
}
$('#ftbLen').addEventListener('change', (e) => { S.ftbLen = +e.target.value || 1; save(); toast(`Fade to black / picture: ${S.ftbLen} s`); });
$('#ftbSound').addEventListener('change', (e) => { S.ftbSound = e.target.checked; ftbSound(S.black || S.pic); save(); });
// the default picture (Settings › Video screen): what PIC fades to
const DEFPIC_SIZE = { contain: 'contain', cover: 'cover', fill: '100% 100%' };
function showDefPic() {
  let name = S.logo ? 'None — PIC uses the Logo picture' : 'None — PIC fades to a plain screen';
  if (S.defPic) { try { name = decodeURIComponent(S.defPic.split('/').pop()); } catch { name = S.defPic; } }
  $('#defPicName').textContent = name;
  $('#defPicFit').value = S.defPicFit;
  const p = $('#pgmPic');
  p.style.backgroundImage = picUrl() ? `url("${picUrl().replace(/"/g, '%22')}")` : '';
  p.style.backgroundSize = DEFPIC_SIZE[S.defPicFit] || 'contain';
}
$('#defPicBtn').onclick = async () => {
  const u = await api.pickImage('Choose the default picture (PIC fades to it)');
  if (!u) return;
  S.defPic = u; showDefPic(); save();
  if (S.pic) sendFade('pic');
  toast('Default picture chosen — hold PIC (or the I key) to fade to it');
};
$('#defPicClear').onclick = () => { S.defPic = ''; showDefPic(); save(); if (S.pic) sendFade('pic'); };
$('#defPicFit').addEventListener('change', (e) => { S.defPicFit = DEFPIC_SIZE[e.target.value] ? e.target.value : 'contain'; showDefPic(); save(); if (S.pic) sendFade('pic'); });
// live picture of what is on the screen
api.out.onFrame((url) => {
  const a = $('#art');
  if (url === 'black') a.classList.remove('has');
  else { $('#liveImg').src = url; a.classList.add('has'); lastLive = url; if (S.ui === 'broadcast' && player.src && (isYT(S.queue[S.current]) || pgStillNow)) $('#pgmImg').src = url; }
  updateLiveBadge();
});
function updateLiveBadge() {
  const b = $('#liveBadge');
  b.hidden = !outStatus.visible;
  b.textContent = S.black ? 'BLACK' : S.pic ? 'PICTURE' : player.paused ? (player.src ? 'PAUSED' : 'READY') : 'LIVE';
  b.classList.toggle('black', S.black || S.pic || player.paused);
}
api.out.onEvent((e) => {
  if (e.type === 'closed') toast('Video window closed — press Play to show it again');
  if (e.type === 'screenLost') toast(`Screen ${e.n || ''} was disconnected — the video moved to a window`);
  if (e.type === 'screenBack') toast(`Screen ${e.n} is back — the video is showing on it again`);
  if (e.type === 'sinkError') { toast("Couldn't switch to that sound output — using system default"); S.outputDeviceId = 'default'; player.setSinkId('default'); $('#outputSelect').value = 'default'; save(); }
});
api.out.onKey((k) => k.up ? ((k.code === 'KeyB' || k.code === 'KeyI') && ftbEnd(true)) : handleKey({ key: k.key, code: k.code || '', repeat: !!k.repeat, ctrlKey: !!k.ctrl, metaKey: !!k.meta, shiftKey: !!k.shift, altKey: !!k.alt, target: document.body, preventDefault() {} }));

// ================= PLAYLISTS =================
function openModal(id) {
  const m = $(id); m.hidden = false;
  const d = m.querySelector('.dialog');
  if (!d.dataset.moved) {
    const r = d.getBoundingClientRect();
    placeDialog(d, (innerWidth - r.width) / 2, Math.max(8, (innerHeight - r.height) / 2));
  } else placeDialog(d, parseFloat(d.style.left), parseFloat(d.style.top));
}
// dialogs can be dragged anywhere by their title bar (kept inside the window)
function placeDialog(d, x, y) {
  const r = d.getBoundingClientRect();
  d.style.transform = 'none';
  d.style.left = clamp(x, 8 - r.width + 120, innerWidth - 120) + 'px';
  d.style.top = clamp(y, 4, innerHeight - 44) + 'px';
}
document.querySelectorAll('.dialog').forEach((d) => {
  const hdr = d.querySelector('.dlg-hdr');
  hdr.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button, select, input')) return;
    e.preventDefault();
    const r = d.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    hdr.setPointerCapture(e.pointerId);
    const move = (ev) => placeDialog(d, ev.clientX - dx, ev.clientY - dy);
    hdr.addEventListener('pointermove', move);
    hdr.addEventListener('pointerup', () => { hdr.removeEventListener('pointermove', move); d.dataset.moved = '1'; }, { once: true });
  });
  hdr.addEventListener('dblclick', (e) => { if (e.target.closest('button')) return; delete d.dataset.moved; const m = d.closest('.modal'); if (!m.hidden) openModal('#' + m.id); });
});
window.addEventListener('resize', () => document.querySelectorAll('.modal:not([hidden]) .dialog').forEach(d => placeDialog(d, parseFloat(d.style.left) || 0, parseFloat(d.style.top) || 0)));
function closeModals() { document.querySelectorAll('.modal').forEach(m => m.hidden = true); }
document.querySelectorAll('.modal').forEach(m => {
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModals(); });
});
async function renderPlaylists() {
  const list = await api.playlists.list();
  $('#plList').innerHTML = list.length ? list.map(p => `
    <div class="row" data-name="${esc(p.name)}">
      <div class="t"><div>${esc(p.name)}</div><div class="sub">${p.count} item${p.count === 1 ? '' : 's'}</div></div>
      <button data-act="load" title="Replace the queue with this playlist">Load</button>
      <button data-act="append" title="Add to the end of the queue">Append</button>
      <button data-act="delete" class="icon-btn small" title="Delete playlist">${icon('trash')}</button>
    </div>`).join('') : `<div class="empty">No saved playlists yet.</div>`;
}
$('#savePlBtn').onclick = () => { openModal('#playlistModal'); renderPlaylists(); setTimeout(() => $('#plName').focus(), 50); };
$('#loadPlBtn').onclick = () => { openModal('#playlistModal'); renderPlaylists(); };
async function savePlaylist() {
  const name = $('#plName').value.trim();
  if (!name) return toast('Type a name for the playlist');
  if (!S.queue.length) return toast('The queue is empty');
  // a live broadcast from a channel is kept as the channel's live page: next time it plays what the channel streams then
  const names = {}, q = S.queue.filter(t => !t.sched);     // (scheduled videos only visit the queue)
  for (const t of q) if (t.ch) names[t.ch] = channelName(t.ch);
  await api.playlists.save(name, q.map(t => t.ch || t.path), q.map(t => (t.ch ? 0 : t.startAt || 0)),
    q.map(t => (t.imgDur === undefined ? null : t.imgDur)), q.map(t => t.imgFit || ''), names);   // a picture's own "Show for" and "Size"
  $('#plName').value = ''; renderPlaylists(); toast(`Saved playlist “${name}”`);
}
$('#plSaveBtn').onclick = savePlaylist;
$('#plName').addEventListener('keydown', (e) => { if (e.key === 'Enter') savePlaylist(); });
function loadTracks(tracks, replace, missing, label) {
  // live channels in a playlist: what each streams live now (the ones not live now count as missing)
  if (tracks.some(isChannel)) { resolveChannels(tracks).then(({ list, missed }) => loadTracks(list, replace, (missing || 0) + missed, label)); return; }
  if (replace) { stop(true); player.clear(); S.queue = []; S.current = -1; S.selected = -1; S.shuffleNextT = null; pvPinned = null; showNowPlaying(); }
  // (a file already in the queue, or in the playlist twice, is not added twice)
  const have = new Set(S.queue.filter(t => !t.sched).map(t => t.path)), n0 = tracks.length;
  tracks = tracks.filter(t => t && !have.has(t.path) && have.add(t.path));
  const twice = n0 - tracks.length;
  S.queue.push(...tracks);
  renderQueue(); prepareAhead(tracks); save();
  toast(`${replace ? 'Loaded' : 'Appended'} “${label}” — ${plural(tracks.length, tracks)}${missing ? ` (${missing} missing)` : ''}${twice ? ` (${twice} already in the queue — not added twice)` : ''}`);
}
$('#plList').addEventListener('click', async (e) => {
  const row = e.target.closest('[data-name]'); const act = e.target.closest('[data-act]')?.dataset.act;
  if (!row || !act) return;
  const name = row.dataset.name;
  if (act === 'delete') { await api.playlists.remove(name); renderPlaylists(); toast(`Deleted “${name}”`); return; }
  const r = await api.playlists.load(name);
  loadTracks(r.tracks, act === 'load', r.missing, name);
  closeModals();
});
$('#m3uImportBtn').onclick = async () => {
  const r = await api.playlists.importM3U(); if (!r) return;
  loadTracks(r.tracks, false, r.missing, r.name); closeModals();
};
$('#m3uExportBtn').onclick = async () => {
  if (!S.queue.length) return toast('The queue is empty');
  if (await api.playlists.exportM3U(S.queue.filter(t => !t.sched).map(t => t.ch || t.path),$('#plName').value.trim() || 'Queue')) toast('Playlist exported');
};

// ================= LAYOUT: A Standard · B Studio (Preview + Program) · C Simple =================
const UI_NAMES = { standard: 'A · Standard', broadcast: 'B · Studio (Preview + Program)', simple: 'C · Simple (picture tiles)' };
function studioModeChanged() {
  const cur = S.queue[S.current];
  if (isPic(cur) && player.src) api.out.cmd({ cmd: 'dur', v: imgDur(cur) });
  preKey = ''; schedulePreload();
  updateImageSecsNote();
}
function applyUI(u, notify) {
  if (!UI_NAMES[u]) u = 'broadcast';
  const wasStudio = studioMode();
  S.ui = u;
  const app = $('#app');
  [...app.classList].filter(c => c.startsWith('ui-')).forEach(c => app.classList.remove(c));
  app.classList.add('ui-' + u);
  $('#uiSelect').value = u;
  $('#uiCards').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.ui === u));
  if (wasStudio !== studioMode()) studioModeChanged();
  renderResults(); renderQueue(); pgSync(true);
  requestAnimationFrame(() => fitControls());
  if (notify) toast(`Layout: ${UI_NAMES[u]}`);
  save();
}
$('#uiSelect').addEventListener('change', (e) => applyUI(e.target.value, true));
$('#uiCards').addEventListener('click', (e) => { const b = e.target.closest('[data-ui]'); if (b) applyUI(b.dataset.ui, true); });

// ---- Studio: the TAKE column sits in the middle of the monitors' pictures — equal space above and below. When the
// pictures are smaller than the buttons, the column is made a little smaller (never below 70 %) so it doesn't stick out ----
const takeColEl = $('#takeCol');
function fitTakeCol() {
  takeColEl.style.zoom = ''; takeColEl.style.marginTop = ''; takeColEl.style.width = '';
  if (S.ui !== 'broadcast') return;
  const fr = $('#pgmFrame').getBoundingClientRect(), base = takeColEl.getBoundingClientRect().top;   // (where it sits with no margin)
  const kids = [...takeColEl.children].filter(k => k.offsetHeight);
  if (!kids.length) return;
  const first = kids[0].getBoundingClientRect().top, h = kids[kids.length - 1].getBoundingClientRect().bottom - first;   // the buttons themselves
  if (!fr.height || !h) return;
  const room = fr.height - 12;                          // (at least 6 px above and below)
  const z = Math.max(0.7, Math.min(1, room / h));
  const w = takeColEl.offsetWidth;
  // (smaller, but just as wide on the screen: the monitors keep their size)
  if (z < 1) { takeColEl.style.zoom = String(z); takeColEl.style.width = (w / z) + 'px'; }
  const want = fr.top + (fr.height - h * z) / 2;           // where the first button should start
  // (how far a margin moves a zoomed column differs between browser versions: measured, then set)
  const probe = 20; takeColEl.style.marginTop = probe + 'px';
  const at = kids[0].getBoundingClientRect().top;
  takeColEl.style.marginTop = '0px';
  const at0 = kids[0].getBoundingClientRect().top, per = (at - at0) / probe || z;
  takeColEl.style.marginTop = Math.max(0, (want - at0) / per) + 'px';
}
new ResizeObserver(() => fitTakeCol()).observe($('#pgmFrame'));

// ---- TAKE / AUTO (Studio layout, also work from the keyboard in every layout) ----
function take() {
  if (pvT) { $('#pvPlayNow').click(); return; }
  if (S.current >= 0 && player.paused) { togglePlay(); return; }
  toast('Nothing in the preview to take');
}
function setAuto(on, notify) {
  S.autoAdvance = !!on;
  $('#autoBtn').classList.toggle('on', S.autoAdvance);
  $('#stopAfterBtn').classList.toggle('on', !S.autoAdvance);
  $('#autoChk').checked = S.autoAdvance;
  preKey = ''; schedulePreload();
  if (notify) {
    if (S.ui === 'broadcast') toast(S.autoAdvance ? 'AUTO: on — the next item plays by itself' : 'AUTO: off — each item waits for TAKE');
    else toast(S.autoAdvance ? 'Stop after: off — the next video plays by itself' : 'Stop after: on — plays the current video and stops');
  }
  save();
}
$('#takeBtn').onclick = take;
$('#autoBtn').onclick = () => setAuto(!S.autoAdvance, true);
$('#stopAfterBtn').onclick = () => setAuto(!S.autoAdvance, true);
$('#autoChk').addEventListener('change', (e) => setAuto(e.target.checked, true));
$('#pvCapIn').addEventListener('click', () => { if (pvT && !isPic(pvT) && pvT.startAt > 0) $('#pvFromStart').click(); });

// ---- PROGRAM monitor: a silent copy of what is on the screen, kept in step with it ----
const pg = $('#pgmVideo'), pgImg = $('#pgmImg'), pgFrame = $('#pgmFrame');
let pgUrl = '', pgCovered = true, lastLive = '', pgStillNow = false;
// Still pictures instead of a second copy of the video: chosen in Settings, automatic for 4K, and always while
// this window is minimised or hidden (nobody is looking, so don't spend power on it)
function pgStill(t) {
  if (document.hidden) return true;
  if (S.pgmMode === 'frames') return true;
  if (S.pgmMode === 'video') return false;
  const inf = t && info.get(t.path);
  return !!inf && ((inf.width || 0) > 2048 || (inf.height || 0) > 1152);
}
document.addEventListener('visibilitychange', () => pgSync(true));
$('#pgmModeSel').addEventListener('change', (e) => { S.pgmMode = e.target.value; pgSync(true); save(); });
pg.muted = true;
function pgSync(force) {
  if (S.ui !== 'broadcast') {
    if (pgUrl) { pg.pause(); pg.removeAttribute('src'); pg.load(); pgImg.removeAttribute('src'); pgUrl = ''; }
    if (pgStillNow) { pgStillNow = false; api.out.cmd({ cmd: 'frames', big: false }); }
    return;
  }
  const t = S.queue[S.current];
  const url = player.src;
  const still = !!url && !isPic(t) && !isYT(t) && pgStill(t);
  const img = !!url && (isPic(t) || isYT(t) || still);
  if (still !== pgStillNow) { pgStillNow = still; pgUrl = ''; api.out.cmd({ cmd: 'frames', big: still }); }
  pgFrame.classList.toggle('pic', img);
  pgFrame.classList.toggle('empty', !url);
  if (url !== pgUrl) {
    pgUrl = url;
    if (!url || img) { pg.pause(); pg.removeAttribute('src'); pg.load(); }
    if (img) pgImg.src = still ? (lastLive || info.get(t.path)?.thumb || '') : isYT(t) ? (lastLive || `https://i.ytimg.com/vi/${ytIdOf(t)}/hqdefault.jpg`) : url; else pgImg.removeAttribute('src');
    if (!pgImg.getAttribute('src')) pgImg.removeAttribute('src');
    stylePic(pgImg, pgFrame, $('#pgmBlur'), isPic(t) && url ? t : null);
    pgFrame.classList.toggle('still', still);
    if (url && !img) {
      pg.src = url;
      pg.addEventListener('loadedmetadata', () => pgSync(true), { once: true });
    }
  }
  if (url && !img && pg.readyState >= 1) {
    pg.loop = player.loop;
    if (pg.playbackRate !== player.playbackRate) pg.playbackRate = player.playbackRate;
    if (player.paused && !pg.paused) pg.pause();
    if (!player.paused && pg.paused) pg.play().catch(() => {});
    const drift = Math.abs(pg.currentTime - player.currentTime);
    if (force || drift > (player.paused ? 0.06 : 0.4)) pg.currentTime = player.currentTime;
  }
  if (force && img && isPic(t)) stylePic(pgImg, pgFrame, $('#pgmBlur'), t);
  pgFrame.classList.toggle('black', S.black);
  pgFrame.classList.toggle('pic', !!S.pic);
  pgFrame.classList.toggle('covered', !!url && pgCovered && S.between !== 'hold');
  const d = player.duration, c = player.currentTime;
  const lv = playingLive();
  $('#pgmBar').style.width = (lv ? 100 : isFinite(d) && d ? Math.min(100, c / d * 100) : 0) + '%';
  $('#pgmTc').textContent = url ? (lv ? 'LIVE' : isFinite(d) ? `${fmtTime(c)} / ${fmtTime(d)}` : fmtTime(c)) : '';
  $('#pgmTag').textContent = 'PROGRAM' + (outStatus.mode === 'screen' ? ` · SCREEN ${outStatus.n}` : ' · WINDOW');
  $('#pgmCapName').textContent = t ? t.name : 'Nothing playing';
  $('#pgmCapLeft').textContent = url ? (lv ? 'LIVE' : isFinite(d) ? '−' + fmtTime(Math.max(0, d - c)) : (img ? '∞' : '')) : '';
  // preview caption (Studio layout)
  const pt = pvT;
  $('#pvCapName').textContent = pt ? pt.name : '';
  $('#pvCapIn').textContent = !pt ? '' : isPic(pt) ? (imgDur(pt) ? `SHOWS ${fmtTime(imgDur(pt))}` : 'UNTIL NEXT') : `IN ${fmtTime(pt.startAt || 0)}`;
  $('#pvCapIn').classList.toggle('set', !!pt && !isPic(pt) && pt.startAt > 0);
}
player.addEventListener('timeupdate', () => pgSync(false));
for (const ev of ['play', 'pause', 'loadedmetadata', 'advanced']) player.addEventListener(ev, () => { if (ev !== 'pause') pgCovered = false; pgSync(true); });
player.addEventListener('ended', () => { pgCovered = true; pgSync(true); });

// ================= YOUTUBE: stream or download =================
const YT_RE = /(https?:\/\/)?(www\.|m\.|music\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\/[^\s"'<>]+/gi;
const ytLinksIn = (text) => [...new Set((String(text || '').replace(/(\S)(https?:\/\/)/gi, '$1 $2').match(YT_RE) || []).map(u => /^https?:/i.test(u) ? u : 'https://' + u))];
const ytJobs = new Map();   // download job -> queue entry
const ytDirNow = async () => S.ytDir || await api.youtube.defaultDir();
// ---- the list in the "Add from YouTube" dialog ----
const ytList = [];          // { k, link, id, state: loading | ok | error, items, playlist, error, mode }
let ytKey = 0;
let ytOpenGen = 0;          // counts the times the dialog was opened (an Add still reading links stops if it was closed)
let ytAdding = false;       // an Add is running: a second Add (button or Ctrl+Enter) does nothing
const ytIdFromLink = (u) => (String(u).match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|live|embed|v)\/)([A-Za-z0-9_-]{11})/) || [])[1] || '';
async function openYT(prefill) {
  $('#ytQuality2').value = S.ytQuality;
  $('#ytWhereSel').value = S.ytWhere;
  $('#ytWhere').textContent = `Downloads are saved to: ${await ytDirNow()}`;
  if (prefill) ytAddLinks(prefill);
  renderYtList();
  ytOpenGen++;
  openModal('#ytModal');
  setTimeout(() => $('#ytInput').focus(), 50);
}
function ytAddLinks(text) {
  const links = ytLinksIn(text);
  let added = 0;
  for (const link of links) {
    const id = ytIdFromLink(link);
    if (ytList.some(r => r.link === link || (id && r.id === id))) continue;
    const row = { k: ++ytKey, link, id, state: 'loading', items: [], mode: S.ytMode };
    row.p = api.youtube.resolve(link).then((r) => {
      if (r.error) { row.state = 'error'; row.error = r.error; }
      else { row.state = 'ok'; row.items = r.items || []; row.playlist = r.playlist || ''; if (!row.id && row.items[0]) row.thumbId = row.items[0].id; }
      if (row.items.some(x => x.live)) { row.live = true; row.mode = 'stream'; }    // a live stream (a channel's live page) can only be streamed
    }).catch(() => { row.state = 'error'; row.error = 'Could not read this link'; }).finally(renderYtList);
    ytList.push(row); added++;
  }
  if (links.length && !added) toast('Already in the list');
  else if (!links.length && String(text || '').trim()) toast("That doesn't look like a YouTube link");
  renderYtList();
  return added;
}
const ytVideosIn = (r) => (r.state === 'ok' ? r.items.length : r.state === 'loading' ? 1 : 0);
function renderYtList() {
  const el = $('#ytList'); if (!el) return;
  if (!ytList.length) {
    el.innerHTML = `<div class="empty">Paste one or more YouTube links above and press <b>Add</b>.<br>Keep pasting to add more — videos, Shorts and whole playlists.</div>`;
  } else {
    el.innerHTML = ytList.map((r) => {
      const thumbId = r.id || r.thumbId;
      const title = r.state === 'ok' ? (r.playlist ? r.playlist : (r.items[0] && r.items[0].title) || r.link) : r.link.replace(/^https?:\/\/(www\.)?/, '');
      const sub = r.state === 'loading' ? 'Reading the link…' : r.state === 'error' ? r.error
        : r.playlist ? `Playlist · ${r.items.length} video${r.items.length === 1 ? '' : 's'}` : r.live ? `Live now${r.items[0] && r.items[0].author ? ' · ' + r.items[0].author : ''}` : ((r.items[0] && r.items[0].author) || 'YouTube video');
      return `<div class="yt-row ${r.state}" data-k="${r.k}" title="${esc(r.link)}">
        <span class="thumb ytt">${thumbId ? `<img src="https://i.ytimg.com/vi/${esc(thumbId)}/mqdefault.jpg" alt="">` : ''}${r.playlist ? '<span class="tdur">☰ ' + r.items.length + '</span>' : ''}</span>
        <div class="t"><div>${esc(title)}</div><div class="sub">${esc(sub)}</div></div>
        ${r.state === 'error' ? '' : r.live ? `<span class="live-tag" title="A live stream: it is streamed">LIVE</span>` : `<span class="seg yt-seg">${[['stream', 'Stream'], ['download', 'Download'], ['audio', 'Audio only']].map(([m, l]) => `<button data-m="${m}" class="${r.mode === m ? 'on' : ''}">${l}</button>`).join('')}</span>`}
        <button class="icon-btn small" data-act="rm" title="Remove from the list">${icon('x')}</button>
      </div>`;
    }).join('');
  }
  const ok = ytList.filter(r => r.state !== 'error');
  const vids = ok.reduce((n, r) => n + ytVideosIn(r), 0);
  const loading = ytList.some(r => r.state === 'loading');
  const nDl = ok.filter(r => r.mode === 'download').length, nAu = ok.filter(r => r.mode === 'audio').length, nSt = ok.length - nDl - nAu;
  $('#ytCount').textContent = !ytList.length ? 'No videos yet'
    : `${ytList.length} link${ytList.length === 1 ? '' : 's'} · ${vids} video${vids === 1 ? '' : 's'}${loading ? ' (reading…)' : ''}` +
      (ok.length ? ' · ' + [`${nSt} stream`, `${nDl} download`, nAu && `${nAu} audio only`].filter(Boolean).join(', ') : '');
  $('#ytSetAll').querySelectorAll('button').forEach(b => b.classList.toggle('on', ok.length > 0 && ok.every(r => r.mode === b.dataset.m)));
  const go = $('#ytGoBtn');
  go.disabled = !ok.length || ytAdding;
  if (ytAdding) { go.textContent = 'Reading links…'; return; }
  const qv = ok.filter(r => r.mode !== 'audio').reduce((n, r) => n + ytVideosIn(r), 0), av = vids - qv;
  const vs = (n) => `${n} video${n === 1 ? '' : 's'}`;
  go.textContent = !ok.length ? 'Add to queue' : !av ? `Add ${vs(qv)} to the queue` : !qv ? `Save the sound of ${vs(av)}` : `Add ${qv} to the queue · save sound of ${av}`;
}
async function ytAddAll() {
  if (ytAdding) return;
  if (!ytList.some(r => r.state !== 'error')) { toast('Add a YouTube link first'); return; }
  const batch = ytList.slice();     // links added while these are being read stay in the list for next time
  if (batch.some(r => r.state === 'loading')) {
    const gen = ytOpenGen;
    ytAdding = true; renderYtList();
    try { await Promise.all(batch.map(r => r.p)); } finally { ytAdding = false; renderYtList(); }
    if (gen !== ytOpenGen || $('#ytModal').hidden) return;     // Cancel (or the dialog was closed): keep the list, add nothing
  }
  const rows = batch.filter(r => r.state === 'ok' && ytList.includes(r));   // not the ones removed meanwhile
  closeModals();
  S.ytWhere = $('#ytWhereSel').value;
  let at = S.ytWhere === 'next' ? (S.current >= 0 ? S.current + 1 : S.queue.length) : undefined;
  let nStream = 0, nDl = 0, nAudio = 0;
  for (const r of rows) {
    if (r.mode === 'audio') {           // just the sound, saved in the downloads folder (not added to the queue)
      await ytSaveAudio(r.link, r.playlist || (r.items[0] && r.items[0].title));
      nAudio += r.items.length || 1;
      continue;
    }
    if (r.mode === 'stream') {
      r.items.forEach(rememberYT);
      const list = addToQueue(r.items.map(ytTrack), at, true);
      if (at !== undefined) at += list.length;
      nStream += list.length;
    } else {
      await ytDownloadOne(r.link, { at, title: r.playlist || (r.items[0] && r.items[0].title) });
      if (at !== undefined) at++;
      nDl += r.items.length || 1;
    }
  }
  for (const r of batch) { const k = ytList.indexOf(r); if (k >= 0) ytList.splice(k, 1); }
  save();
  toast([nStream && `${nStream} streaming`, nDl && `${nDl} downloading`].filter(Boolean).join(' · ') + ((nStream || nDl) ? ' — added to the queue' : '') +
    (nAudio ? `${(nStream || nDl) ? ' · ' : ''}saving the sound of ${nAudio} video${nAudio === 1 ? '' : 's'} as MP3` : ''));
}
$('#ytAddLinkBtn').onclick = () => { const v = $('#ytInput').value; ytAddLinks(v); if (ytLinksIn(v).length) $('#ytInput').value = ''; $('#ytInput').focus(); };
$('#ytInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ytAddAll(); return; }
  if (e.key === 'Enter') { e.preventDefault(); $('#ytAddLinkBtn').click(); }
});
// pasting into the box adds the links straight away (many at once is fine)
$('#ytInput').addEventListener('paste', (e) => {
  const txt = e.clipboardData?.getData('text') || '';
  if (ytLinksIn(txt).length) { e.preventDefault(); ytAddLinks(txt); $('#ytInput').value = ''; }
});
$('#ytList').addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.classList.add('bad'); }, true);
$('#ytList').addEventListener('click', (e) => {
  const rowEl = e.target.closest('.yt-row'); if (!rowEl) return;
  const i = ytList.findIndex(r => r.k === +rowEl.dataset.k); if (i < 0) return;
  const b = e.target.closest('button');
  if (b && b.dataset.act === 'rm') { ytList.splice(i, 1); renderYtList(); return; }
  if (b && b.dataset.m) { ytList[i].mode = b.dataset.m; renderYtList(); }
});
$('#ytSetAll').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-m]'); if (!b) return;
  S.ytMode = b.dataset.m; ytList.forEach(r => { if (!r.live) r.mode = S.ytMode; }); renderYtList(); save();
});
$('#ytClearList').onclick = () => { ytList.length = 0; renderYtList(); };
$('#ytGoBtn').onclick = ytAddAll;
$('#ytWhereSel').addEventListener('change', (e) => { S.ytWhere = e.target.value; save(); });
function rememberYT(m) {
  S.ytMeta[m.id] = { title: m.title, author: m.author || '' };
  const keys = Object.keys(S.ytMeta);
  if (keys.length > 3000) for (const k of keys.slice(0, keys.length - 3000)) delete S.ytMeta[k];
}
// ---- YouTube live channels (Settings › YouTube; the library's "YouTube live"; playlists) — as in BK Audio Player:
// kept by the channel's live page, so each plays what the channel streams live then. A broadcast's own link
// (watch?v=…) stops working when it ends, and many channels start a new broadcast every day. ----
function channelName(url) { const c = (S.ytChannels || []).find(x => x.url === url); return (c && c.name) || channelLabel(url); }
function channelTrack(c) { return { path: c.url, url: c.url, liveCh: c.url, name: c.name || channelLabel(c.url), ext: 'LIVE', root: 'YouTube', rootName: 'YouTube', rel: 'live channel', kind: 'channel' }; }
// a channel's live page → a queue item of what it streams live now (kept with its channel), or null when it is
// not live now (it says so)
async function channelNow(url, quiet) {
  const link = liveLinkOf(url); if (!link) return null;
  let v;
  try { v = await api.youtube.liveNow(link); } catch (e) { v = { error: String(e?.message || e) }; }
  if (!v || !v.id || !(v.live || v.upcoming)) {
    if (!quiet) toast(`“${channelName(link)}” is not live now${v && v.error && !/not live/i.test(v.error) ? ` (${v.error})` : ''}`);
    return null;
  }
  rememberYT({ id: v.id, title: v.title, author: v.channel });
  return ytTrack({ id: v.id, title: v.title || channelName(link), author: v.channel || channelName(link), live: true, ch: link });
}
// channels in a list → what they stream live now (the ones not live are left out and counted)
async function resolveChannels(list) {
  const out = []; let missed = 0;
  const many = list.filter(isChannel).length > 1;
  if (many) toast('Looking up what the live channels stream now…');
  for (const t of list) {
    if (!isChannel(t)) { out.push(t); continue; }
    const r = await channelNow(t.liveCh, many);
    if (r) out.push(r); else missed++;
  }
  if (many && missed) toast(`${missed} of the live channels ${missed === 1 ? 'is' : 'are'} not live now — left out`);
  return { list: out, missed };
}
// a broadcast from a channel ended or stopped working: the channel may be live again with a new broadcast (a new
// video) — that one takes its place in the queue and plays. Otherwise() runs when there is none.
let liveFollowing = null;
async function followLive(t, otherwise) {
  if (liveFollowing === t) return;
  liveFollowing = t;
  const token = playToken;
  let v = null;
  try { v = await api.youtube.liveNow(t.ch); } catch {}
  liveFollowing = null;
  if (token !== playToken || S.queue[S.current] !== t) return;          // something else plays by now
  if (v && v.id && v.live && v.id !== ytIdOf(t)) {
    rememberYT({ id: v.id, title: v.title, author: v.channel });
    durations.delete(t.path);
    t.path = t.url = 'youtube:' + v.id; t.name = v.title || t.name; t.rel = v.channel || t.rel;
    toast(`“${channelName(t.ch)}” started a new live stream — playing it`);
    renderQueue(); save();
    playIndex(S.current, { startAt: 0 });
    return;
  }
  otherwise();
}
async function ytDownloadOne(link, { at, title, replace } = {}) {
  const dir = await ytDirNow();
  const job = await api.youtube.download(link, { dir, quality: S.ytQuality });
  const ph = { kind: 'ytdl', path: `ytdl:${job}`, url: '', name: replace ? replace.name : (title || link.replace(/^https?:\/\/(www\.)?/, '')), ext: 'YT', root: 'YouTube', rootName: 'YouTube', rel: '',
    job, link, startAt: replace ? replace.startAt || 0 : 0, dl: { state: 'setup', progress: 0 } };
  let e;
  if (replace && S.queue.includes(replace)) {
    const i = S.queue.indexOf(replace);
    e = entry(ph); S.queue.splice(i, 1, e);
    if (pvPinned === replace) pvPinned = e;
    renderQueue();
  } else [e] = addToQueue([ph], at, true);
  ytJobs.set(job, e);
  return e;
}
async function ytDownload(links, replace) {
  for (const link of links) await ytDownloadOne(link, { replace });
  toast(links.length > 1 ? `Downloading ${links.length} YouTube links…` : 'Downloading from YouTube… it will be ready in the queue');
}
// "Audio only": the sound is saved as MP3 in the downloads folder; progress shows as messages
const ytAudioJobs = new Map();   // job -> { title, last }
async function ytSaveAudio(link, title) {
  const dir = await ytDirNow();
  const job = await api.youtube.download(link, { dir, quality: 'audio' });
  ytAudioJobs.set(job, { title: title || 'YouTube video', last: 0, dir });
  return job;
}
function ytAudioProgress(ev) {
  const a = ytAudioJobs.get(ev.job); if (!a) return;
  const name = ev.title ? (ev.count > 1 ? `${ev.title} (${ev.index} of ${ev.count})` : ev.title) : a.title;
  if (ev.state === 'downloading' || ev.state === 'finishing' || ev.state === 'setup') {
    if (Date.now() - a.last < 1500) return;
    a.last = Date.now();
    toast(ev.state === 'setup' ? (ev.text || 'Getting the YouTube downloader…') : `Saving the sound of “${name}”… ${Math.round(ev.progress || 0)}%`);
    return;
  }
  ytAudioJobs.delete(ev.job);
  if (ev.state === 'done') {
    const files = ev.files || [];
    const f = files[0] ? files[0].split(/[\\/]/).pop() : '';
    toast(files.length > 1 ? `Saved the sound of ${files.length} videos as MP3 in ${a.dir}` : `Saved “${f}” in ${a.dir}`);
  } else if (ev.state === 'failed') toast(`Saving the sound failed: ${ev.error}`);
}
api.youtube.onProgress(async (ev) => {
  if (ytAudioJobs.has(ev.job)) { ytAudioProgress(ev); return; }
  const e = ytJobs.get(ev.job); if (!e) return;
  e.dl = { ...e.dl, ...ev };
  if (ev.title && ev.state === 'downloading') e.name = ev.count > 1 ? `${ev.title} (${ev.index} of ${ev.count})` : ev.title;
  if (ev.state === 'failed' || ev.state === 'cancelled') {
    ytJobs.delete(ev.job);
    if (ev.state === 'failed') toast(`YouTube download failed: ${ev.error}`);
    if (ev.state === 'cancelled') { const i = S.queue.indexOf(e); if (i >= 0) removeFromQueue(i); return; }
    if (pendingPlay && pendingPlay.t === e) { pendingPlay = null; showNowPlaying(); }
  }
  if (ev.state === 'done') {
    ytJobs.delete(ev.job);
    const tracks = await api.tracksFromPaths(ev.files || []);
    const i = S.queue.indexOf(e);
    if (i >= 0) {
      const list = tracks.map(entry);
      if (list[0]) list[0].startAt = e.startAt || 0;
      const wasCurrent = S.current === i;
      S.queue.splice(i, 1, ...list);
      if (S.current > i) S.current += list.length - 1;
      if (S.selected > i) S.selected += list.length - 1;
      if (list.length !== 1) S.shuffleHistory = [];
      if (pvPinned === e) pvPinned = list[0] || null;
      renderQueue(); prepareAhead(list); save();
      if ((pendingPlay && pendingPlay.t === e) || wasCurrent) { pendingPlay = null; if (list[0]) playIndex(i); }
    }
    toast(tracks.length === 1 ? `“${tracks[0].name}” downloaded` : `${tracks.length} YouTube videos downloaded`);
    if (S.ytLibrary) {
      const dir = await ytDirNow();
      const f = S.folders.find(x => x.path === dir);
      if (f) scan(f); else addFolders([dir]);
    }
    return;
  }
  renderQueueDebounced();
  if (pvT === e) { pvInfo(); if (isDL(e)) $('#pvProg').style.width = (e.dl.progress || 0) + '%'; }
  if (pendingPlay && pendingPlay.t === e) showNowPlaying();
});
$('#ytBtn').onclick = () => openYT();
$('#ytQuality2').addEventListener('change', (e) => { S.ytQuality = e.target.value; $('#ytQuality').value = S.ytQuality; save(); });
// paste a YouTube link anywhere (Ctrl/⌘ + V)
document.addEventListener('paste', (e) => {
  if (e.target.matches?.('input, textarea')) return;
  const txt = e.clipboardData?.getData('text') || '';
  if (ytLinksIn(txt).length) { e.preventDefault(); if (!$('#ytModal').hidden) ytAddLinks(txt); else openYT(txt); }
});
// settings
async function refreshYtInfo() {
  $('#ytDirName').textContent = `Downloads folder: ${await ytDirNow()}`;
  $('#ytQuality').value = S.ytQuality;
  $('#ytLibrary').checked = S.ytLibrary;
  renderYtChannels();
  loadSchedSettings();
  try {
    const st = await api.youtube.status();
    $('#ytInfo').textContent = st.installed ? `YouTube downloader: ready (version ${st.version || '?'})` : 'YouTube downloader: it is fetched automatically the first time you download';
  } catch {}
}
// ---- Settings › YouTube › YouTube live channels (as in BK Audio Player): kept by the channel's live page
// (…/channel/UC…/live) — they play what the channel streams live now. Also in the library ("YouTube live"). ----
let ytChEditing = '';                 // the channel being renamed (its live page)
function renderYtChannels() {
  const el = $('#ytChList'); if (!el) return;
  const list = S.ytChannels || [];
  el.innerHTML = list.length ? list.map((c, i) => `
    <div class="yt-ch" data-url="${esc(c.url)}">
      <i class="yt-ch-ic">${svg('youtube')}</i>
      ${ytChEditing === c.url
        ? `<input class="yt-ch-rename" maxlength="80" value="${esc(c.name || '')}" spellcheck="false"><button data-act="save" class="primary">Save</button><button data-act="cancel">Cancel</button>`
        : `<div class="t"><div>${esc(c.name || channelLabel(c.url))}</div><div class="sub">${esc(c.url)}</div></div>
      <button class="icon-btn small" data-act="up" title="Move up" ${i ? '' : 'disabled'}>${icon('up')}</button>
      <button class="icon-btn small" data-act="rename" title="Rename">${icon('edit')}</button>
      <button class="icon-btn small" data-act="rm" title="Remove">${icon('x')}</button>`}
    </div>`).join('') : '<div class="set-note yt-ch-note">No live channels yet — paste a channel’s live page below.</div>';
  const inp = el.querySelector('.yt-ch-rename'); if (inp) { inp.focus(); inp.select(); }
}
function ytChannelsChanged() {
  save(); renderYtChannels(); renderFolders();
  if (S.scope?.coll === 'live') renderResults();
}
// add a channel (or, with old, rename / change one); with no name the channel's own name comes from YouTube
async function saveYtChannel(url, name, old) {
  const link = liveLinkOf(url);
  if (!link) return { ok: false, error: 'Paste a channel’s live page: youtube.com/channel/UC…/live or youtube.com/@name/live' };
  const list = (S.ytChannels || []).filter(c => c.url !== old);
  if (list.some(c => c.url === link)) return { ok: false, error: 'That channel is already in the list' };
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  let live = null;
  if (!name || !old) { try { live = await api.youtube.liveNow(link); } catch (e) { live = { error: String(e?.message || e) }; } }
  if (!name) name = (live && live.channel) || channelLabel(link);
  const at = old ? (S.ytChannels || []).findIndex(c => c.url === old) : -1;
  list.splice(at >= 0 ? at : list.length, 0, { url: link, name });
  S.ytChannels = list; ytChannelsChanged();
  toast(old ? `Saved “${name}”` : `Added the live channel “${name}”` + (live && live.live ? ' — live now' : live && live.upcoming ? ' — a live stream is coming' : ' — not live now; it plays when the channel is live'));
  return { ok: true };
}
function removeYtChannel(url) {
  const c = (S.ytChannels || []).find(x => x.url === url); if (!c) return false;
  S.ytChannels = S.ytChannels.filter(x => x.url !== url); ytChannelsChanged();
  toast(`Removed the live channel “${c.name || channelLabel(url)}”`);
  return true;
}
$('#ytChAdd').onclick = async () => {
  const url = $('#ytChUrl').value.trim(), name = $('#ytChName').value.trim();
  if (!url) { toast('Paste the channel’s live page (youtube.com/channel/UC…/live)'); return; }
  if (!liveLinkOf(url)) { toast('That is not a channel’s live page — it looks like youtube.com/channel/UC…/live or youtube.com/@name/live'); return; }
  const b = $('#ytChAdd'); b.disabled = true; b.textContent = 'Reading…';
  let r; try { r = await saveYtChannel(url, name); } finally { b.disabled = false; b.textContent = 'Add'; }
  if (r && r.ok) { $('#ytChUrl').value = ''; $('#ytChName').value = ''; } else if (r) toast(r.error);
};
for (const id of ['#ytChUrl', '#ytChName']) $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#ytChAdd').click(); } });
$('#ytChList').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'), row = e.target.closest('.yt-ch'); if (!b || !row) return;
  const url = row.dataset.url, list = S.ytChannels || [], i = list.findIndex(x => x.url === url); if (i < 0) return;
  const c = list[i];
  if (b.dataset.act === 'up' && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; ytChannelsChanged(); }
  if (b.dataset.act === 'rename') { ytChEditing = url; renderYtChannels(); }
  if (b.dataset.act === 'cancel') { ytChEditing = ''; renderYtChannels(); }
  if (b.dataset.act === 'save') {
    const name = row.querySelector('.yt-ch-rename').value.trim();
    ytChEditing = '';
    if (name && name !== c.name) await saveYtChannel(url, name, url); else renderYtChannels();
  }
  if (b.dataset.act === 'rm' && (settingsWin && !settingsWin.closed ? settingsWin : window).confirm(`Remove the live channel “${c.name || channelLabel(url)}”?\n\nPlaylists that play it keep it.`)) removeYtChannel(url);
});
$('#ytChList').addEventListener('keydown', (e) => {
  if (!e.target.classList.contains('yt-ch-rename')) return;
  if (e.key === 'Enter') { e.preventDefault(); e.target.closest('.yt-ch').querySelector('[data-act="save"]').click(); }
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ytChEditing = ''; renderYtChannels(); }
});
$('#ytDirBtn').onclick = async () => { const d = await api.youtube.pickDir(); if (d) { S.ytDir = d; save(); refreshYtInfo(); toast('YouTube downloads will be saved to ' + d); } };
$('#ytQuality').addEventListener('change', (e) => { S.ytQuality = e.target.value; save(); });
$('#ytLibrary').addEventListener('change', (e) => { S.ytLibrary = e.target.checked; save(); });
$('#ytUpdateBtn').onclick = async () => { $('#ytInfo').textContent = 'Updating the YouTube downloader…'; const r = await api.youtube.update(); toast(r); refreshYtInfo(); };

// ================= SCHEDULER: VIDEOS AT SET TIMES (as in BK Audio Player) =================
// scheduler.js (main process) says when; this plays them. What is playing fades out (fade-out length), the
// scheduled videos are put in the queue right after it (amber) and play on the video screen; each leaves the queue
// when it has played (or is skipped); then what the schedule says: back to the interrupted video (from where it
// was), the next item in the queue, or stop. Nothing that wasn't playing is started — it is only cued.
const hhmm = (ms) => new Date(ms).toTimeString().slice(0, 5);
const YT_WATCH_RE = /^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/)([\w-]{11})/i;
const seYtId = (p) => (YT_WATCH_RE.exec(String(p || '')) || [])[1] || '';
const ytWatch = (id) => 'https://www.youtube.com/watch?v=' + id;
// a scheduled live stream before its end time: when its broadcast ends the channel's next one is looked for
function schedLiveOn(t) { const run = schedRun; return !!(t && t.live && t.sched && run && run.endAt && Date.now() < run.endAt - 5000); }
const schedWaits = {}, schedWaitUntil = {};   // schedules waiting for a YouTube live to start (by schedule id)
const SCHED_LIVE_WAIT_MS = 30000;
async function schedulePlay(item, paths, label = '', endAt = 0) {
  paths = paths || [];
  // a channel's live page (…/live): what it streams live now. Not live yet: asked again every 30 s until the end
  // time (or for half an hour) — what plays meanwhile goes on
  const found = {};
  for (const url of paths.filter(p => LIVE_PAGE_RE.test(p))) {
    let v = null;
    try { v = await api.youtube.liveNow(url); } catch (e) { v = { error: e.message }; }
    if (v && v.id && v.live) { found[url] = v; continue; }
    return schedLiveWait(item, paths, label, endAt, url, (v && (v.upcoming ? 'the live stream has not started yet' : v.error)) || 'not live');
  }
  const files = paths.filter(p => !found[p] && !seYtId(p));
  const loaded = files.length ? await api.tracksFromPaths(files).catch(() => []) : [];
  const tracks = [];
  for (const p of paths) {        // (in their places)
    const v = found[p];
    if (v) { rememberYT({ id: v.id, title: v.title, author: v.channel }); tracks.push(ytTrack({ id: v.id, title: v.title || channelName(p), author: v.channel || channelName(p), live: true, ch: p })); continue; }
    const id = seYtId(p);
    if (id) { const m = S.ytMeta[id] || {}; tracks.push(ytTrack({ id, title: m.title, author: m.author })); continue; }
    const t = loaded.find(x => x.path === p);
    if (t) tracks.push(t);
  }
  clearTimeout(schedWaits[item.id]); delete schedWaits[item.id]; delete schedWaitUntil[item.id];
  return schedStart(item, tracks, label, endAt);
}
function schedLiveWait(item, paths, label, endAt, url, why) {
  const until = endAt || schedWaitUntil[item.id] || Date.now() + 30 * 60000;
  schedWaitUntil[item.id] = until;
  const title = item.name || 'YouTube live';
  if (Date.now() + 30000 >= until) {
    delete schedWaitUntil[item.id]; clearTimeout(schedWaits[item.id]); delete schedWaits[item.id];
    toast(`Schedule “${title}”: the YouTube live did not start before its end time`);
    schedShowNow(); return;
  }
  if (!schedWaits[item.id]) toast(`Schedule “${title}”: ${why} — trying again every 30 seconds until ${hhmm(until)}`);
  clearTimeout(schedWaits[item.id]);
  schedWaits[item.id] = setTimeout(() => { delete schedWaits[item.id]; schedulePlay(item, paths, label, endAt).catch(() => {}); }, SCHED_LIVE_WAIT_MS);
  schedShowNow();
}
function schedStart(item, tracks, label, endAt) {
  const title = item.name || (tracks[0] && tracks[0].name) || 'Scheduled videos';
  if (!tracks.length) { toast(`Schedule “${title}”: none of its videos were found`); return; }
  let run = schedRun;
  const runId = run ? run.id : ++schedN;
  const entries = tracks.map(t => ({ ...entry(t), sched: { run: runId, id: item.id, name: title, time: label } }));
  if (run) {      // another schedule while scheduled videos play: its videos follow them (and its end time counts)
    const last = Math.max(...S.queue.map((t, k) => (inRun(t, run) ? k : -1)));
    S.queue.splice(last + 1, 0, ...entries);
    if (S.selected > last) S.selected += entries.length;
    if (endAt && (!run.endAt || endAt > run.endAt)) { run.endAt = endAt; schedEndAt(run, endAt, title); }
    renderQueue(); save();
    toast(`Scheduled ${label}: “${title}” plays after the scheduled videos${endAt ? ` (until ${hhmm(endAt)})` : ''}`);
    return;
  }
  const cur = S.queue[S.current];
  const playing = !!player.src && !player.paused && !pendingPlay;
  run = schedRun = {
    id: runId, after: ['resume', 'next', 'stop'].includes(item.after) ? item.after : 'resume',
    interrupted: cur || null, position: player.currentTime || 0, wasPlaying: playing, at: S.current >= 0 ? S.current + 1 : 0,
    endAt: endAt || 0,
  };
  S.queue.splice(run.at, 0, ...entries);
  if (S.selected >= run.at) S.selected += entries.length;
  renderQueue(); schedShowNow(); save();
  toast(`Scheduled ${label}: “${title}”${endAt ? ` until ${hhmm(endAt)}` : ''}`);
  schedEndAt(run, endAt, title);
  const go = () => {
    const k = S.queue.indexOf(entries[0]);
    if (k >= 0 && schedRun === run && S.queue[S.current] !== entries[0]) playIndex(k, { sched: true, startAt: entries[0].startAt || 0 });
  };
  // a video fades out first (a picture or a paused video just gives way)
  if (playing && cur && !isPic(cur) && S.fadeLen > 0) { fadeOut(S.fadeLen); setTimeout(go, S.fadeLen * 1000 + 150); } else go();
}
// the end time: the scheduled videos stop (a live stream would play on), then what the schedule says
let schedEndTimer = null;
function schedEndAt(run, endAt, title) {
  clearTimeout(schedEndTimer);
  if (!endAt) return;
  schedEndTimer = setTimeout(() => {
    if (schedRun !== run) return;
    if (!S.queue.some(t => inRun(t, run))) { schedRun = null; schedShowNow(); return; }   // (the queue was cleared)
    toast(`Schedule “${title}” ended at ${hhmm(endAt)}`);
    schedAdvance({ all: true });
  }, Math.max(0, endAt - Date.now()));
}
// before anything starts (playIndex): a scheduled video that was playing leaves the queue; picking an item that
// isn't part of the scheduled run ends the run (its waiting videos leave the queue too)
function schedBeforePlay(i, fromSched) {
  const run = schedRun, target = S.queue[i], prev = S.queue[S.current];
  if (prev && prev.sched && prev !== target) dropFinished(prev);
  if (run && !fromSched && !inRun(target, run)) {
    for (let k = S.queue.length - 1; k >= 0; k--) if (inRun(S.queue[k], run)) dropFinished(S.queue[k]);
    schedRun = null; clearTimeout(schedEndTimer);
    setTimeout(schedShowNow);
  }
  return S.queue.indexOf(target);
}
// a scheduled video finished (or Next): the next one, or what the schedule says
function schedAdvance({ all = false } = {}) {
  const run = schedRun, cur = S.queue[S.current];
  const rest = run ? S.queue.filter(t => inRun(t, run) && t !== cur) : [];
  if (rest.length && !all) { playIndex(S.queue.indexOf(rest[0]), { sched: true, startAt: rest[0].startAt || 0 }); return; }
  // the run is over: its videos leave the queue
  for (let k = S.queue.length - 1; k >= 0; k--) if (inRun(S.queue[k], run) || S.queue[k] === cur && cur.sched) dropFinished(S.queue[k]);
  schedRun = null; clearTimeout(schedEndTimer);
  ++playToken; pendingPlay = null;
  stop(true);
  S.current = -1; S.shuffleHistory = []; qSel.clear(); S.selected = -1;
  const back = run && run.interrupted ? S.queue.indexOf(run.interrupted) : -1;
  const nextAt = run && S.queue.length ? Math.min(run.at, S.queue.length - 1) : -1;
  const after = run ? run.after : 'stop';
  const go = after === 'resume' && back >= 0 ? back : after === 'next' && nextAt >= 0 ? nextAt : -1;
  if (go >= 0 && run.wasPlaying) playIndex(go, after === 'resume' ? { startAt: run.position } : {});
  else {       // stop, or nothing was playing: the screen clears and the item is cued (Play / TAKE starts it)
    player.clear();
    S.selected = go >= 0 ? go : back;
    showNowPlaying();
  }
  renderQueue(); save(); schedShowNow();
}
// Stop during scheduled videos: they leave the queue; the interrupted video is cued again
function cancelRun() {
  const run = schedRun; if (!run) return;
  for (let k = S.queue.length - 1; k >= 0; k--) if (inRun(S.queue[k], run)) dropFinished(S.queue[k]);
  schedRun = null; clearTimeout(schedEndTimer);
  S.current = -1; qSel.clear();
  S.selected = run.interrupted ? S.queue.indexOf(run.interrupted) : -1;
  showNowPlaying(); renderQueue(); schedShowNow(); save();
}
// "Stop" in the Scheduler: the scheduled videos stop now (then what the schedule says)
function schedStop() {
  for (const k of Object.keys(schedWaits)) { clearTimeout(schedWaits[k]); delete schedWaits[k]; delete schedWaitUntil[k]; }
  if (schedRun) schedAdvance({ all: true });
  schedShowNow();
}

// ---- what the Scheduler (main process) tells this window ----
const schedPending = [];        // due before the window was ready
api.sched.onEvent((ev) => {
  if (ev.kind === 'fire') { if (initDone) schedulePlay(ev.item, ev.paths, ev.label, ev.endAt); else schedPending.push(ev); return; }
  if (ev.kind === 'soon') { schedSoonList = ev.soon || []; renderSoon(); return; }
  if (ev.kind === 'toast') { toast(ev.msg); return; }
  if (ev.kind === 'changed') { if (!$('#schedModal').hidden && !$('#schedListView').hidden) loadSchedules(); if (settingsWin && !settingsWin.closed) loadSchedSettings(); }
});
const schedReady = setInterval(() => {
  if (!initDone) return;
  clearInterval(schedReady);
  for (const ev of schedPending.splice(0)) schedulePlay(ev.item, ev.paths, ev.label, ev.endAt);
  api.sched.soon().then((s) => { schedSoonList = s || []; renderSoon(); }).catch(() => {});
}, 300);

// ---- the Scheduler window: a list of schedules, and an editor for one ----
let SCHED = null;            // api.sched.list()
let seItem = null;           // the schedule being edited
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
async function loadSchedules() {
  const r = await api.sched.list().catch(() => null);
  if (!r || !r.ok) return;
  SCHED = r; renderSchedules(); schedShowNow();
}
function openScheduler() {
  showSchedList();
  openModal('#schedModal');
  loadSchedules();
}
$('#schedBtn').onclick = openScheduler;
function showSchedList() {
  $('#schedEditView').hidden = true; $('#schedListView').hidden = false;
  $('#schedTitle').textContent = 'Scheduler'; seItem = null;
}
function whenText(n) {
  if (!n) return '—';
  if (n.today) return 'next ' + n.time;
  const d = new Date(n.date + 'T00:00:00'), t = new Date(); t.setDate(t.getDate() + 1);
  const tomorrow = d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
  return (tomorrow ? 'tomorrow ' : DAYS[d.getDay()] + ' ') + n.time;
}
const AFTER_TEXT = { resume: 'then back to the interrupted video', next: 'then the next in the queue', stop: 'then stop' };
function renderSchedules() {
  if (!SCHED) return;
  $('#schedOn').checked = !!SCHED.on;
  $('#schedClock').textContent = `Times use this computer’s clock — now ${SCHED.now}`;
  const el = $('#schedList');
  el.classList.toggle('all-off', !SCHED.on);
  if (!SCHED.items.length) {
    el.innerHTML = '<div class="empty">No schedules yet.<br>Press <b>Add schedule</b> to play videos, pictures or a YouTube live at set times — every day, today only, on a date or on selected days.</div>';
    return;
  }
  el.innerHTML = SCHED.items.map(it => {
    const next = it.done ? 'done' : !it.enabled ? 'off' : whenText(it.next);
    const n = (it.videos || []).length, waitN = (it.videos || []).filter(s => s.where === 'wait').length;
    return `<div class="row sched-row ${it.enabled && !it.done ? '' : 'off'}" data-id="${esc(it.id)}">
      <input type="checkbox" class="sched-en" data-act="enable" title="This schedule on / off" ${it.enabled ? 'checked' : ''}>
      <div class="t"><div>${esc(it.name || (it.videos[0] && it.videos[0].name) || 'Schedule')}</div>
        <div class="sub">${esc(it.summary)} · ${n} item${n === 1 ? '' : 's'} · ${esc(AFTER_TEXT[it.after] || '')}${waitN ? ` · <span class="se-where wait">${waitN} waiting to be copied to this computer</span>` : ''}</div></div>
      <span class="sub sched-next">${esc(next)}</span>
      <button class="icon-btn" data-act="run" title="Play it now (to try it)">${icon('playSmall')}</button>
      <button class="icon-btn" data-act="edit" title="Edit">${icon('edit')}</button>
      <button class="icon-btn" data-act="delete" title="Delete">${icon('trash')}</button>
    </div>`;
  }).join('');
}
// what is playing from a schedule now (top of the window), and the clock button lit while it plays
function schedShowNow() {
  const curT = S.queue[S.current];
  const on = !!(curT && curT.sched);
  const waiting = Object.keys(schedWaits).length;
  $('#schedBtn').classList.toggle('on', on || !!waiting);
  const box = $('#schedNowBox'); if (!box) return;
  const parts = [];
  if (on) parts.push(`Playing scheduled “${esc(curT.sched.name)}” (${esc(curT.sched.time)}) on the video screen`);
  if (waiting) parts.push(`${waiting === 1 ? 'A schedule is' : waiting + ' schedules are'} waiting for a YouTube live to start`);
  box.hidden = !parts.length;
  if (parts.length) box.innerHTML = `${icon('clock')}<span>${parts.join('<br>')}</span><button id="schedStopBtn" class="text-btn">Stop</button>`;
}
$('#schedNowBox').addEventListener('click', (e) => { if (e.target.closest('#schedStopBtn')) schedStop(); });
player.addEventListener('play', schedShowNow);
player.addEventListener('pause', schedShowNow);
// coming up within the hour: the time and the videos, in amber above the queue (as in BK Audio Player)
let schedSoonList = [], soonSig = null;
function soonWhen(m) { return m <= 0 ? 'now' : m < 60 ? `in ${m} min` : 'in 1 hour'; }
function renderSoon() {
  const list = Array.isArray(schedSoonList) ? schedSoonList : [];
  const sig = JSON.stringify(list);
  if (sig === soonSig) return;
  soonSig = sig;
  const el = $('#schedSoon');
  el.hidden = !list.length;
  if (!list.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="soon-hdr">${icon('clock')}<span>Coming up — next hour</span></div>` + list.map(s => {
    const shown = (s.videos || []).slice(0, 3);
    const txt = shown.join(' · ') + (s.count > shown.length ? ` + ${s.count - shown.length} more` : '');
    return `<div class="row soon-row" data-sid="${esc(s.id)}" title="Open this schedule">
      <span class="soon-time"><b>${esc(s.time)}${s.until ? `–${esc(s.until)}` : ''}</b><small>${esc(soonWhen(s.mins))}</small></span>
      <div class="t"><div>${esc(txt || s.name || 'Scheduled videos')}</div>
        <div class="sub">${esc(s.name || 'Schedule')} · ${s.count} item${s.count === 1 ? '' : 's'} · what plays fades out and it plays on the video screen, ${esc(AFTER_TEXT[s.after] || '')}</div></div>
    </div>`;
  }).join('');
}
$('#schedSoon').addEventListener('click', async (e) => {
  const row = e.target.closest('[data-sid]'); if (!row) return;
  openScheduler();
  const r = await api.sched.list().catch(() => null);
  if (!r || !r.ok) return;
  SCHED = r; renderSchedules();
  const it = SCHED.items.find(x => x.id === row.dataset.sid);
  if (it) editSchedule(it);
});
$('#schedOn').addEventListener('change', async (e) => { const r = await api.sched.setOn(e.target.checked); if (r && r.msg) toast(r.msg); loadSchedules(); });
$('#schedAddBtn').onclick = () => editSchedule(null);
$('#schedList').addEventListener('click', async (e) => {
  const row = e.target.closest('[data-id]'); if (!row || !SCHED) return;
  const id = row.dataset.id, it = SCHED.items.find(x => x.id === id); if (!it) return;
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'enable') { await api.sched.enable(id, e.target.checked); loadSchedules(); return; }
  if (act === 'run') { api.sched.runNow(id); return; }
  if (act === 'delete') {
    if (confirm(`Delete the schedule “${it.name || 'Schedule'}”?\nThe videos themselves are not touched.`)) {
      const r = await api.sched.remove(id); if (r && r.msg) toast(r.msg); loadSchedules();
    }
    return;
  }
  editSchedule(it);
});

// ---- one schedule ----
function editSchedule(it) {
  seItem = it ? JSON.parse(JSON.stringify(it)) : { name: '', videos: [], times: [], ends: {}, repeat: 'daily', date: '', days: [], after: 'resume', enabled: true };
  if (!seItem.ends) seItem.ends = {};
  $('#seUntil').value = '';
  seItem.ui = seItem.repeat === 'date' && SCHED && seItem.date === SCHED.today ? 'today' : seItem.repeat;
  if (!seItem.date && SCHED) seItem.date = SCHED.today;
  $('#schedTitle').textContent = it ? 'Edit schedule' : 'New schedule';
  $('#schedListView').hidden = true; $('#schedEditView').hidden = false;
  $('#seName').value = seItem.name || '';
  $('#seEnabled').checked = seItem.enabled !== false;
  $('#seSearch').value = ''; $('#seResults').hidden = true; $('#seYt').value = '';
  $('#seDate').value = seItem.date || '';
  fillSchedPlaylists(); fillSchedLiveChannels(); renderEditor();
  const d = $('#schedModal .dialog'); if (!d.dataset.moved) openModal('#schedModal');   // taller now: centred again
  setTimeout(() => $('#seName').focus(), 30);
}
function renderEditor() {
  const it = seItem; if (!it) return;
  $('#seSongs').innerHTML = it.videos.length ? it.videos.map((s, i) => { const w = seWhere(s); return `<div class="row se-song" data-i="${i}">
      <span class="num">${i + 1}</span>
      <div class="t"><div>${esc(s.name || String(s.path).split(/[\\/]/).pop())}</div><div class="sub"><span class="se-where ${w[0]}">${esc(w[1])}</span>${w[2] ? ' ' + esc(w[2]) : ''}</div></div>
      <button class="icon-btn" data-act="up" title="Play it earlier" ${i === 0 ? 'disabled' : ''}>${icon('up')}</button>
      <button class="icon-btn se-down" data-act="down" title="Play it later" ${i === it.videos.length - 1 ? 'disabled' : ''}>${icon('up')}</button>
      <button class="icon-btn" data-act="rm" title="Take it out">${icon('x')}</button>
    </div>`; }).join('') : '<div class="empty small">Nothing yet — search the library below, add files, a playlist, the playing video or a YouTube link.</div>';
  it.times.sort();
  // each time with its end ("until", optional); a YouTube live needs one: a time without it is outlined in amber
  const ends = it.ends || {};
  const hasLive = it.videos.some(s => liveLinkOf(s.path));
  $('#seTimes').innerHTML = it.times.length ? it.times.map(t => `<span class="se-chip${hasLive && !ends[t] ? ' warn' : ''}" title="${ends[t] ? `From ${esc(t)} until ${esc(ends[t])}` : hasLive ? 'A YouTube live needs an end time: take this time out and add it again with “until”' : ''}">${esc(t)}${ends[t] ? ` – ${esc(ends[t])}` : ''}<button data-t="${esc(t)}" title="Take this time out">${icon('x')}</button></span>`).join('')
    : '<span class="sub">No time yet — choose one below and press “Add this time”.</span>';
  $('#seRepeat').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.r === it.ui));
  $('#seDateRow').hidden = it.ui !== 'date';
  $('#seDays').hidden = it.ui !== 'days';
  $('#seDays').querySelectorAll('button').forEach(b => b.classList.toggle('on', it.days.includes(+b.dataset.d)));
  $('#seAfter').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.a === (it.after || 'resume')));
  $('#seNote').textContent = `At its time what is playing fades out (fade-out length ${S.fadeLen} s), the scheduled videos play on the video screen — shown in amber in the queue — and each leaves the queue when it has played. A picture shows for its “Show for” time. Then what you choose here.`;
}
// the YouTube live channels of Settings › YouTube (the list is hidden while there are none)
function fillSchedLiveChannels() {
  const sel = $('#seLiveCh');
  const list = S.ytChannels || [];
  sel.hidden = !list.length;
  sel.innerHTML = '<option value="">Add a YouTube live channel…</option>' + list.map(c => `<option value="${esc(c.url)}">${esc(c.name || channelLabel(c.url))}</option>`).join('');
}
$('#seLiveCh').addEventListener('change', (e) => {
  const url = e.target.value; e.target.value = ''; if (!url) return;
  const name = channelName(url);
  seAdd([{ path: url, name: `${name} — live`, sub: 'YouTube live' }]).then(() =>
    toast(`Added “${name}” — it plays what the channel streams live at the scheduled time. Give each time an end time (“until”)`));
});
async function fillSchedPlaylists() {
  const items = await api.playlists.list().catch(() => []);
  $('#sePlaylist').innerHTML = '<option value="">Add a playlist…</option>' + items.map(p => `<option value="${esc(p.name)}">${esc(p.name)}${p.count !== undefined ? ` (${p.count})` : ''}</option>`).join('');
}
// add videos; ones on a network / USB drive are marked (they are copied to this computer when the schedule is saved)
async function seAdd(list) {
  const it = seItem;
  const add = list.filter(s => s && s.path).map(s => ({ path: s.path, name: s.name || '', sub: s.sub || '' }));
  if (!add.length || !it) return;
  const where = await api.sched.whereOf(add.map(s => s.path)).catch(() => []);
  add.forEach((s, i) => { if (where[i] === 'remote') s.remote = true; });
  if (seItem !== it) return;
  it.videos.push(...add);
  renderEditor();
  toast(add.length === 1 ? `Added “${add[0].name || 'video'}”` : `Added ${add.length} items`);
}
// a queue / library item → a schedule item (YouTube by its watch link, a live channel by its live page)
function seOf(t) {
  if (isChannel(t)) return { path: t.liveCh, name: `${t.name} — live`, sub: 'YouTube live' };
  if (isYT(t) && t.ch) return { path: t.ch, name: `${channelName(t.ch)} — live`, sub: 'YouTube live' };
  if (isYT(t)) return { path: ytWatch(ytIdOf(t)), name: t.name, sub: 'YouTube' };
  return { path: t.path, name: t.name, sub: (t.rootName || '') + (t.rel ? ' › ' + relShow(t) : '') };
}
// where a schedule item plays from: [badge class, badge text, more]
function seWhere(s) {
  const parent = (p) => String(p).split(/[\\/]/).slice(-2, -1)[0] || '';
  if (liveLinkOf(s.path)) return ['yt', 'YouTube live', '· what the channel streams live at the time — needs the internet'];
  if (seYtId(s.path)) return ['yt', 'YouTube', '· streamed, needs the internet'];
  if (s.where === 'gone') return ['gone', 'Not found', '· ' + s.path];
  if (s.where === 'wait') return ['wait', 'Waiting to be copied to this computer', '· is the drive connected? (' + parent(s.path) + ')'];
  if (s.remote) return ['wait', 'Copied to this computer when you save', '· from a network / USB drive › ' + parent(s.path)];
  if (s.from) return ['here', 'On this computer', '· copied from › ' + parent(s.from)];
  return ['here', 'On this computer', s.sub ? '· ' + s.sub : ''];
}
$('#seFiles').onclick = async () => {
  const it = seItem;
  const files = await api.sched.pickFiles().catch(() => []);
  if (!files.length || seItem !== it) return;
  seAdd(files.map(p => ({ path: p, name: p.split(/[\\/]/).pop().replace(/\.[^.]+$/, '') })));
};
// search the library — names that start with the words come first, as in the search list
const seSearch = debounce(() => {
  const term = $('#seSearch').value.trim().toLowerCase();
  const box = $('#seResults');
  if (!term) { box.hidden = true; box.innerHTML = ''; return; }
  const terms = term.split(/\s+/).filter(Boolean), out = [];
  for (const f of S.folders) {
    if (!f.enabled) continue;
    for (const t of f.tracks || []) { const h = (t.name + ' ' + (t.rootName || '') + ' ' + (t.rel || '') + ' ' + (t.ext || '')).toLowerCase(); if (terms.every(w => h.includes(w))) out.push(t); }
  }
  const ranked = rankResults(out, terms).slice(0, 40);
  box.hidden = false;
  box.innerHTML = ranked.length ? ranked.map((t, i) => `<div class="row se-res" data-i="${i}" title="Add it"><span class="plus">${icon('plus')}</span><div class="t"><div>${esc(t.name)}</div><div class="sub">${esc(t.rootName || '')}${t.rel ? ' › ' + esc(relShow(t)) : ''}</div></div></div>`).join('')
    + (out.length > 40 ? `<div class="sub se-more">${out.length - 40} more — type more of the name</div>` : '')
    : '<div class="sub se-more">Nothing matches</div>';
  box._list = ranked;
}, 150);
$('#seSearch').addEventListener('input', seSearch);
$('#seResults').addEventListener('click', (e) => {
  const r = e.target.closest('.se-res'); if (!r) return;
  const t = $('#seResults')._list[+r.dataset.i];
  if (t) seAdd([seOf(t)]);
});
$('#sePlaylist').addEventListener('change', async (e) => {
  const name = e.target.value; e.target.value = ''; if (!name) return;
  const r = await api.playlists.load(name).catch(() => null);
  if (r && r.tracks) seAdd(r.tracks.map(seOf));      // (a live channel stays its live page)
});
$('#sePlaying').onclick = () => {
  const t = S.queue[S.current];
  if (!t || t.sched || !player.src) { toast('Nothing is playing'); return; }
  seAdd([seOf(t)]);
};
$('#seYtAdd').onclick = async () => {
  const text = $('#seYt').value.trim(); if (!text) return;
  const b = $('#seYtAdd');
  // a channel's live page: what the channel streams live at the scheduled time (it need not be live now)
  const live = liveLinkOf(text);
  if (live) {
    b.disabled = true; b.textContent = 'Reading…';
    const r = await api.youtube.liveNow(live).catch(e => ({ error: String(e?.message || e) }));
    b.disabled = false; b.textContent = 'Add';
    const who = (r && r.channel) || channelName(live);
    await seAdd([{ path: live, name: `${who} — live`, sub: 'YouTube live' }]);
    $('#seYt').value = '';
    toast(r && r.live ? `“${who}” is live now${r.title ? ` (“${r.title}”)` : ''} — give each time an end time (“until”)`
      : `Added “${who}” — not live now (${r && r.upcoming ? 'a live stream is coming' : (r && r.error) || 'not live'}); it plays what is live at the scheduled time. Give each time an end time (“until”)`);
    return;
  }
  b.disabled = true; b.textContent = 'Reading…';
  const r = await api.youtube.resolve(text).catch(e => ({ error: String(e?.message || e) }));
  b.disabled = false; b.textContent = 'Add';
  const items = (r && r.items) || [];
  if (!items.length) { toast((r && r.error) || 'That doesn’t look like a YouTube link'); return; }
  const add = items.map(v => {
    rememberYT(v);
    return v.ch ? { path: v.ch, name: `${channelName(v.ch)} — live`, sub: 'YouTube live' } : { path: ytWatch(v.id), name: v.title || 'YouTube video', sub: 'YouTube' + (v.author ? ' · ' + v.author : '') };
  });
  $('#seYt').value = '';
  seAdd(add);
};
$('#seYt').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#seYtAdd').click(); } });
$('#seSongs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'), row = e.target.closest('[data-i]'); if (!b || !row) return;
  const i = +row.dataset.i, s = seItem.videos;
  if (b.dataset.act === 'rm') s.splice(i, 1);
  if (b.dataset.act === 'up' && i > 0) [s[i - 1], s[i]] = [s[i], s[i - 1]];
  if (b.dataset.act === 'down' && i < s.length - 1) [s[i + 1], s[i]] = [s[i], s[i + 1]];
  renderEditor();
});
$('#seTimeAdd').onclick = () => {
  const t = $('#seTime').value, u = $('#seUntil').value;
  if (!/^\d{2}:\d{2}$/.test(t)) { toast('Choose a time'); return; }
  if (u && u === t) { toast('The end time is the same as the start'); return; }
  if (!seItem.times.includes(t)) seItem.times.push(t);
  seItem.ends = { ...(seItem.ends || {}) };
  if (u) seItem.ends[t] = u; else delete seItem.ends[t];
  $('#seUntil').value = '';
  renderEditor();
};
$('#seTimes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  seItem.times = seItem.times.filter(t => t !== b.dataset.t);
  if (seItem.ends) delete seItem.ends[b.dataset.t];      // (its end goes with it)
  renderEditor();
});
$('#seRepeat').addEventListener('click', (e) => {
  const b = e.target.closest('[data-r]'); if (!b) return;
  seItem.ui = b.dataset.r;
  if (seItem.ui === 'days' && !seItem.days.length) seItem.days = [0, 1, 2, 3, 4, 5, 6];
  renderEditor();
});
$('#seDays').addEventListener('click', (e) => {
  const b = e.target.closest('[data-d]'); if (!b) return;
  const d = +b.dataset.d;
  seItem.days = seItem.days.includes(d) ? seItem.days.filter(x => x !== d) : [...seItem.days, d];
  renderEditor();
});
$('#seDate').addEventListener('change', (e) => { seItem.date = e.target.value; });
$('#seAfter').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) { seItem.after = b.dataset.a; renderEditor(); } });
$('#seCancel').onclick = () => showSchedList();
$('#seSave').onclick = async () => {
  const it = seItem; if (!it) return;
  const item = {
    id: it.id, name: $('#seName').value.trim(), videos: it.videos.map(s => ({ path: s.path, name: s.name, ...(s.from ? { from: s.from } : {}) })), times: it.times,
    ends: Object.fromEntries(Object.entries(it.ends || {}).filter(([t]) => it.times.includes(t))),
    repeat: it.ui === 'today' ? 'date' : it.ui, date: it.ui === 'today' ? (SCHED ? SCHED.today : '') : $('#seDate').value,
    days: it.days, after: it.after || 'resume', enabled: $('#seEnabled').checked,
  };
  const r = await api.sched.save(item).catch(e => ({ ok: false, error: String(e?.message || e) }));
  if (!r || !r.ok) { toast((r && r.error) || 'Could not save the schedule'); return; }
  toast(r.msg);
  showSchedList(); loadSchedules();
};

// ---- Settings › Scheduler ----
async function loadSchedSettings() {
  const r = await api.sched.list().catch(() => null);
  if (!r || !r.ok) return;
  SCHED = r;
  $('#setSchedOn').checked = !!r.on;
  const items = r.items || [];
  const next = items.filter(i => i.enabled && i.next && !i.done).sort((a, b) => (a.next.date + a.next.time).localeCompare(b.next.date + b.next.time))[0];
  $('#setSchedSum').innerHTML = !items.length ? 'No schedules yet.'
    : `${items.length} schedule${items.length === 1 ? '' : 's'}` + (!r.on ? ' · <b>all off</b>'
      : next ? ` · next: <b>${esc(next.next.today ? 'today ' + next.next.time : whenText(next.next))}</b> “${esc(next.name || (next.videos[0] && next.videos[0].name) || 'Schedule')}”` : '');
  const c = r.copies || {};
  const mb = (b) => (b >= 1073741824 ? (b / 1073741824).toFixed(1) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  $('#setSchedFolder').textContent = 'Copied to this computer: ' + (r.folder || '') +
    (c.count ? `  ·  ${c.count} cop${c.count === 1 ? 'y' : 'ies'} (${mb(c.bytes)})` : '') +
    (r.waiting ? `  ·  ${r.waiting} waiting to be copied (drive not connected?)` : '');
}
$('#setSchedOn').addEventListener('change', async (e) => { const r = await api.sched.setOn(e.target.checked); if (r && r.msg) toast(r.msg); loadSchedSettings(); });
const schedFromSettings = async (add) => {
  if (settingsWin && !settingsWin.closed) settingsWin.close();
  window.focus();
  openScheduler();
  if (add) { const r = await api.sched.list().catch(() => null); if (r && r.ok) { SCHED = r; renderSchedules(); } editSchedule(null); }
};
$('#setSchedOpen').onclick = () => schedFromSettings(false);
$('#setSchedAdd').onclick = () => schedFromSettings(true);
$('#setSchedFolderOpen').onclick = () => api.sched.openFolder();

// ================= SETTINGS =================
$('#settingsBtn').onclick = () => openSettings();
$('#themeSelect').addEventListener('change', (e) => applyTheme(e.target.value));
$('#themeCards').addEventListener('click', (e) => { const b = e.target.closest('[data-theme]'); if (b) applyTheme(b.dataset.theme); });
$('#fadeLen').addEventListener('change', (e) => { S.fadeLen = +e.target.value; save(); });
$('#globalKeys').addEventListener('change', async (e) => { S.globalShortcuts = e.target.checked; save(); warnTakenKeys(await api.setGlobalShortcuts(S.globalShortcuts)); });
// another app (e.g. BK Audio Player) already holds some of the global keys: say which, instead of failing silently
const KEY_NAMES = { CommandOrControl: isMac ? '⌘' : 'Ctrl', Alt: isMac ? '⌥' : 'Alt', Shift: isMac ? '⇧' : 'Shift', Left: '←', Right: '→', Up: '↑', Down: '↓' };
function warnTakenKeys(taken) {
  if (!Array.isArray(taken) || !taken.length) return;
  const names = taken.map(acc => acc.split('+').map(p => KEY_NAMES[p] || p).join(isMac ? '' : '+'));
  toast(`Another app is already using ${names.join(', ')} — ${names.length > 1 ? 'these global shortcuts' : 'this global shortcut'} won't work in BK Video Player`, 8000);
}
if (isMac) document.querySelectorAll('.mod').forEach(m => m.textContent = '⌘');

// ================= NEW VERSIONS (updater.js) =================
// Windows installed copy: downloaded in the background → "Update to X" in the top bar restarts and installs
// (or it installs when the app closes). Portable copy and Mac: "X available" opens the download page.
let upd = null;
function updText(s) {
  switch (s.status) {
    case 'checking': return 'checking…';
    case 'none': return '— the newest version';
    case 'downloading': return `— downloading ${s.version}${s.percent ? ` (${s.percent}%)` : ''}…`;
    case 'ready': return `— ${s.version} is downloaded; it installs when you close the app`;
    case 'available': return `— ${s.version} is available`;
    case 'error': return `— could not check (${s.error})`;
    default: return '';
  }
}
function showUpdate(s) {
  if (!s) return;
  const prev = upd; upd = s;
  $('#appVersion').textContent = s.current;
  $('#updateStatus').textContent = updText(s);
  const offer = s.status === 'ready' || s.status === 'available';
  $('#updateGoBtn').hidden = !offer;
  $('#updateGoBtn').textContent = s.status === 'ready' ? 'Restart and update' : 'Download';
  const pill = $('#updateBtn');
  pill.hidden = !offer;
  pill.textContent = s.status === 'ready' ? `Update to ${s.version}` : `${s.version} available`;
  pill.title = s.status === 'ready'
    ? `BK Video Player ${s.version} is downloaded. Click to restart and update now, or it installs when you close the app.`
    : `BK Video Player ${s.version} is out. Click to open the download page.`;
  if (offer && (!prev || prev.status !== s.status || prev.version !== s.version))
    toast(s.status === 'ready' ? `BK Video Player ${s.version} is ready: it installs when you close the app` : `BK Video Player ${s.version} is available`, 6000);
}
function updateGo() {
  if (!upd) return;
  // never restart in the middle of a show without asking
  if (upd.status === 'ready' && !confirm(`Restart BK Video Player and update to ${upd.version}?\n\nThe video stops for a moment. Your queue, library, playlists and settings are kept.`)) return;
  api.update.install();
}
(async () => {
  let s = null;
  try { s = await api.update.get(); } catch {}
  if (!s) return;
  $('#autoUpdate').checked = s.on;
  $('#updateNote').textContent = !s.supported ? 'Available in the installed app.'
    : s.mode === 'install' ? 'New versions download in the background and are installed when you close the app (or click “Restart and update”).'
    : isMac ? 'The app tells you when a new version is out and opens its download page (macOS lets only apps with a paid Apple signature update themselves).'
    : 'This portable copy can’t update itself: the app tells you when a new version is out and opens its download page.';
  $('#autoUpdate').disabled = $('#updateCheckBtn').disabled = !s.supported;
  showUpdate(s);
  api.update.onState(showUpdate);
  $('#autoUpdate').addEventListener('change', async (e) => showUpdate(await api.update.set(e.target.checked)));
  $('#updateCheckBtn').onclick = async () => showUpdate(await api.update.check());
  $('#updateGoBtn').onclick = updateGo;
  $('#updateBtn').onclick = updateGo;
})();
// video screen
function pushOutSettings() {
  api.out.settings({ between: S.between, logo: S.logo, fit: S.fit, mouseMode: S.mouseMode, keepOnTop: S.keepOnTop, transition: S.transition, fadeDur: S.fadeDur,
    imageFit: S.imageFit, imageBg: S.imageBg, logoFit: S.logoFit, logoBg: S.logoBg });
  renderPlayOn(); save();
}
function showLogoName() {
  let name = 'No picture chosen';
  if (S.logo) { try { name = decodeURIComponent(S.logo.split('/').pop()); } catch { name = S.logo; } }
  $('#logoName').textContent = name;
  $('#logoRow').style.display = S.between === 'logo' ? '' : 'none';
  document.querySelectorAll('.logo-opt').forEach(el => { el.style.display = S.between === 'logo' ? '' : 'none'; });
  settingsWin?.document?.querySelectorAll?.('.logo-opt').forEach(el => { el.style.display = S.between === 'logo' ? '' : 'none'; });
}
$('#mouseMode').addEventListener('change', (e) => { S.mouseMode = e.target.value; pushOutSettings(); });
$('#betweenSel').addEventListener('change', async (e) => {
  S.between = e.target.value;
  if (S.between === 'logo' && !S.logo) { const u = await api.pickImage(); if (u) S.logo = u; else { S.between = 'black'; e.target.value = 'black'; } }
  showLogoName(); pushOutSettings();
});
$('#logoBtn').onclick = async () => { const u = await api.pickImage(); if (u) { S.logo = u; showLogoName(); pushOutSettings(); showDefPic(); if (S.pic) sendFade('pic'); } };
$('#logoClear').onclick = () => { S.logo = ''; S.between = 'black'; $('#betweenSel').value = 'black'; showLogoName(); pushOutSettings(); showDefPic(); if (S.pic) sendFade('pic'); };
$('#fitSel').addEventListener('change', (e) => { S.fit = e.target.value; pushOutSettings(); });
$('#keepOnTop').addEventListener('change', (e) => { S.keepOnTop = e.target.checked; pushOutSettings(); });
// Cut or Fade when going from the preview to the program; the fade time is chosen under CUT / FADE (Studio) or in Settings
const FADE_TIMES = [0.3, 0.5, 0.8, 1, 1.5, 2, 3];
const fadeTimeText = (t) => (t < 1 ? `${Math.round(t * 1000)} ms` : `${t} s`);
$('#transSel').innerHTML = '<option value="cut">Cut — instant</option>' + FADE_TIMES.map(t => `<option value="fade:${t}">Fade — ${fadeTimeText(t)}</option>`).join('');
$('#tkDur').innerHTML = FADE_TIMES.map(t => `<option value="${t}">${fadeTimeText(t)}</option>`).join('');
function setTransition(type, dur, notify) {
  S.transition = type === 'fade' ? 'fade' : 'cut';
  if (dur && FADE_TIMES.includes(+dur)) S.fadeDur = +dur;
  $('#tkDur').value = String(S.fadeDur);
  $('#tkDur').classList.toggle('off', S.transition === 'cut');
  $('#cutBtn').classList.toggle('on', S.transition === 'cut');
  $('#mixBtn').classList.toggle('on', S.transition === 'fade');
  $('#transSel').value = S.transition === 'cut' ? 'cut' : `fade:${S.fadeDur}`;
  if (!$('#transSel').value) $('#transSel').value = 'fade:1';
  pushOutSettings();
  if (notify) toast(S.transition === 'cut' ? 'Transition: Cut (instant)' : `Transition: Fade (${fadeTimeText(S.fadeDur)})`);
}
$('#cutBtn').onclick = () => setTransition('cut', 0, true);
$('#mixBtn').onclick = () => setTransition('fade', 0, true);
$('#transSel').addEventListener('change', (e) => { const [t, d] = e.target.value.split(':'); setTransition(t, d, true); });
$('#tkDur').addEventListener('change', (e) => { setTransition('fade', e.target.value, true); e.target.blur(); save(); });
// pictures
function updateImageSecsNote() {
  const sel = $('#imageSecs');
  sel.disabled = studioMode();
  sel.title = studioMode() ? 'Studio (theme or layout): pictures stay on the screen until you press Next / TAKE' : '';
}
$('#imageSecs').addEventListener('change', (e) => {
  S.imageSecs = +e.target.value;
  const cur = S.queue[S.current];
  if (isPic(cur) && player.src && (cur.imgDur === undefined || cur.imgDur === null)) api.out.cmd({ cmd: 'dur', v: imgDur(cur) });
  renderQueue(); schedulePreload(); save();
});
$('#picturesChk').addEventListener('change', (e) => {
  S.pictures = e.target.checked;
  if (!S.pictures && S.kindFilter !== 'all') S.kindFilter = 'all';
  saveNow();                                  // the library scan reads this setting
  setTimeout(() => S.folders.forEach(scan), 100);
  toast(S.pictures ? 'Pictures are shown in the library' : 'Pictures are hidden from the library');
});
// formats / converter
$('#prepareAhead').addEventListener('change', (e) => { S.prepareAhead = e.target.checked; if (S.prepareAhead) prepareAhead(S.queue); save(); });
const fmtBytes = (b) => b > 1024 ** 3 ? (b / 1024 ** 3).toFixed(1) + ' GB' : b > 1024 ** 2 ? Math.round(b / 1024 ** 2) + ' MB' : b ? Math.round(b / 1024) + ' KB' : '0 MB';
async function refreshCacheInfo() {
  try { const c = await api.media.cacheSize(); $('#cacheInfo').textContent = `Converted copies: ${fmtBytes(c.bytes)} (${c.files} file${c.files === 1 ? '' : 's'}) — unused copies are removed after 30 days`; } catch {}
  $('#ffmpegInfo').textContent = ffmpegOk ? 'Converter (FFmpeg): ready — every common video format can be played.'
    : 'Converter (FFmpeg) not found — only MP4, MOV, WebM and MKV can be played. Reinstall the app to fix this.';
}
$('#cacheClear').onclick = async () => {
  const cur = S.queue[S.current];
  const inUse = [player.src, cur && playable.get(cur.path)?.url].filter(Boolean);   // the copy on screen stays
  await api.media.clearCache(inUse);
  for (const [p, r] of [...playable]) if (r.state === 'ready' && (!cur || cur.path !== p)) playable.delete(p);
  preKey = ''; schedulePreload();
  refreshCacheInfo(); toast('Converted copies cleared');
};

// ================= KEYBOARD — every option has a shortcut =================
const MOD = isMac ? '⌘' : 'Ctrl';
const ALT = isMac ? '⌥' : 'Alt';
const SHORTCUTS = [
  ['Playback', [
    ['Space', 'Play / pause'], ['T', 'TAKE — show the preview on the screen now'], ['Q', 'TAKE with Cut / Fade'], ['X', 'Stop'], ['D', 'Fade out and stop'],
    [`${MOD} + → / ←`, 'Next / previous'], ['→ / ←', 'Jump 5 seconds'], [`${ALT} + → / ←`, 'Jump 30 seconds'], ['Home', 'Back to the start of the video'],
    ['↑ / ↓', 'Volume'], ['M', 'Mute'], ['L', 'Loop: off → all → one'], ['S', 'Shuffle'], ['G', 'Seamless on / off'], ['A', 'AUTO (play the next item by itself) on / off'], ['K', 'Stop after: play the current video and stop'], ['J', 'Remove played: each video leaves the queue as soon as it has finished'], ['Shift + K', 'Clear the queue list when the last video has finished'],
    ['[ / ]', 'Slower / faster'], ['\\', 'Normal speed'], ['Z', 'Sleep timer (off → 15 → 30 → 60 min → after this video)'], ['F', 'Favourite the playing video'], ['C', 'Change how times are shown'],
  ]],
  ['Video screen', [
    ['0 or W', 'Play in a window'], ['1 – 9', 'Play full screen on Screen 1 – 9'], ['Hold B', 'Fade to black (FTB) — press B again to bring the picture back'], ['Hold I', 'Fade to the default picture (PIC) — press I again to go back'],
    ['Esc', 'Move the video from full screen into a window (also ends full screen of the video window)'], ['O', 'Next sound output'], [`${MOD} + Shift + M`, 'Mouse on the screen: locked / pass-through'],
    [`${MOD} + Shift + F`, 'Video size: fit → fill → stretch'], [`${MOD} + Shift + P`, 'Picture size: fit → fill → stretch → original → original (shrink)'],
    [`${MOD} + Shift + G`, 'Behind pictures: black → white → blurred picture'], ['Shift + S', 'Size of the picture in the preview'],
    [`${MOD} + Shift + L`, 'Size of the picture after a video'], [`${MOD} + Shift + K`, 'Behind the picture after a video'], [`${MOD} + Shift + B`, 'Between videos: black → last picture → my picture'],
  ]],
  ['Preview', [
    ['P', 'Play / pause the preview'], ['H', 'Listen to the preview on the preview sound card'], ['Shift + → / ←', 'Move the start point 1 second'], [`${MOD} + Shift + → / ←`, 'Move the start point 10 seconds'],
    ['R', 'Start from the beginning'], ['E', 'Show the selected queue item in the preview'], ['N', 'Back to the next item'],
  ]],
  ['Queue & library', [
    ['Click / Ctrl-click / Shift-click', 'Select one / add or remove one / select a range (queue and library)'], [`${MOD} + A`, 'Select everything in the list you last clicked'],
    ['Enter', 'Play the selected queue item (library: add the selected videos to the queue)'], ['Delete', 'Remove the selected items from the queue'], [`${ALT} + ↑ / ↓`, 'Select the item above / below'],
    [`${ALT} + Shift + ↑ / ↓`, 'Move the selected items up / down'], ['Drag', 'Move several selected items at once, or drag them from the library into the queue'], [`${MOD} + F`, 'Search'], [`${MOD} + O`, 'Add a folder'], ['F5', 'Rescan folders'],
    [`${MOD} + S`, 'Playlists (save / load)'], [`${MOD} + Y`, 'Add from YouTube (stream or download)'], [`${MOD} + V`, 'Paste a YouTube link'], [`${MOD} + Shift + Delete`, 'Clear the queue'], [`${ALT} + A / V / P`, 'Show all / videos / pictures'],
  ]],
  ['Look', [
    [`${MOD} + 1 / 2 / 3`, 'Layout A Standard / B Studio / C Simple'], [`${MOD} + L`, 'Next layout'], [`${MOD} + T`, 'Next theme'],
    [`${MOD} + + / − / 0`, 'Interface size bigger / smaller / auto'], [`${MOD} + ,`, 'Settings'], ['F1 or ?', 'Show these shortcuts'], ['Right-click', 'More options on videos, folders and controls'],
  ]],
  ['Anywhere (even when the app is in the background)', [
    [`${MOD} + ${ALT} + Space`, 'Play / pause'], [`${MOD} + ${ALT} + → / ←`, 'Next / previous'], [`${MOD} + ${ALT} + ↑ / ↓`, 'Volume'],
    [`${MOD} + ${ALT} + T`, 'TAKE'], [`${MOD} + ${ALT} + B`, 'Fade to black on / off (at once, no hold)'], [`${MOD} + ${ALT} + W`, 'Video into a window'], ['Media keys', 'Play-pause / previous / next'],
  ]],
];
function buildKeysTable() {
  $('#keysTable').innerHTML = SHORTCUTS.map(([group, rows]) =>
    `<tr class="kgroup"><td colspan="2">${esc(group)}</td></tr>` + rows.map(([k, d]) => `<tr><td>${esc(k)}</td><td>${esc(d)}</td></tr>`).join('')).join('');
}
// shortcut shown in each button's tooltip
const KEY_HINTS = {
  '#playBtn': 'Space', '#stopBtn': 'X', '#fadeBtn': 'D', '#nextBtn': `${MOD}+→`, '#prevBtn': `${MOD}+←`, '#shuffleBtn': 'S', '#loopAllBtn': 'L', '#loopOneBtn': 'L',
  '#seamlessBtn': 'G', '#stopAfterBtn': 'K', '#clearEndBtn': 'Shift+K', '#removePlayedBtn': 'J', '#pvCtlPlay': 'P', '#cutBtn': 'Q', '#mixBtn': 'Q', '#transSel': 'Q', '#muteBtn': 'M', '#blackBtn': 'B', '#blackBtn2': 'B', '#takeBtn': 'T', '#autoBtn': 'A', '#pvPlayBtn': 'P', '#pvFromStart': 'R', '#pvListenBtn': 'H',
  '#pvBackBtn': 'N', '#pvPlayNow': 'T', '#favBtn': 'F', '#settingsBtn': `${MOD}+,`, '#addFolderBtn': `${MOD}+O`, '#rescanBtn': 'F5', '#savePlBtn': `${MOD}+S`, '#loadPlBtn': `${MOD}+S`,
  '#clearBtn': `${MOD}+Shift+Delete`, '#playOnSelect': '0 = window, 1–9 = screen', '#outputSelect': 'O', '#speedSel': '[ and ]', '#sleepSel': 'Z', '#uiSelect': `${MOD}+1 / 2 / 3`,
  '#themeSelect': `${MOD}+T`, '#imgFitSel': `${MOD}+Shift+P`, '#imgBgSel': `${MOD}+Shift+G`, '#pvFitSel': 'Shift+S', '#fitSel': `${MOD}+Shift+F`,
  '#logoFitSel': `${MOD}+Shift+L`, '#logoBgSel': `${MOD}+Shift+K`, '#ytBtn': `${MOD}+Y`, '#pvSeek': 'Shift+← / →', '#searchInput': `${MOD}+F`,
};
function addKeyHints() {
  for (const [sel, k] of Object.entries(KEY_HINTS)) {
    const el = document.querySelector(sel); if (!el) continue;
    let t = (el.getAttribute('title') || '').replace(/\s*\((Space|[A-Z]|F\d+|Ctrl[^)]*|⌘[^)]*|Ctrl\/⌘[^)]*)\)\s*$/, '');
    t = t.replace(/ \((B|T|S|M|F)\)/, '');
    el.setAttribute('title', `${t}${t ? ' ' : ''}(${k})`);
  }
}
const cycle = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];
function nudgeStart(sec) {
  const t = pvT;
  if (!t || isPic(t)) return;
  const d = pvDur();
  const v = clamp((t.startAt || 0) + sec, 0, d ? Math.max(0, d - 0.5) : 1e9);
  setStart(t, v);
  if (pvHasMedia()) { pvSeekTo(v, true); pvSeekUpdate(); }
  toast(`“${t.name}” starts at ${fmtTime(v)}`);
}
function selectQueue(i) {
  if (!S.queue.length) return;
  S.selected = clamp(i, 0, S.queue.length - 1); qSel.clear(); qSel.add(S.queue[S.selected]); activeList = 'queue';
  renderQueue();
  qList.querySelector('.row.sel')?.scrollIntoView({ block: 'nearest' });
}
function stepSpeed(dir) {
  const v = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
  const i = v.findIndex(x => Math.abs(x - S.speed) < 0.001);
  setSpeed(v[clamp((i < 0 ? 3 : i) + dir, 0, v.length - 1)]);
}
function cycleSleep() {
  // Off → 15 → 30 → 60 min → After this video → Off (a time picked in the menu goes on to the next longer step)
  const steps = ['15', '30', '60'];
  const nx = !S.sleep ? '15' : S.sleep.mode === 'end' ? '0' : (steps.find(s => +s > (S.sleep.mins || 0)) || 'end');
  setSleep(nx);
  if (nx === '0') toast('Sleep timer: off');
}
function cycleOutput() {
  const sel = $('#outputSelect'); const ids = [...sel.options].map(o => o.value);
  if (ids.length < 2) { toast('Only one sound output is available'); return; }
  const nx = cycle(ids, S.outputDeviceId);
  $('#outputSelect').value = nx; setOutput(nx);
}
function screenKey(n) {
  if (n === 0) { choosePlayOn('window'); return; }
  if (!displaysList.some(d => d.n === n)) { toast(`There is no Screen ${n} connected`); return; }
  choosePlayOn('s' + n);
}
function cycleSetting(id, list, labels, name) {
  const nx = cycle(list, $(id).value);
  $(id).value = nx; $(id).dispatchEvent(new Event('change'));
  toast(`${name}: ${labels[list.indexOf(nx)]}`);
}
function handleKey(e) {
  const typing = e.target.matches?.('input[type=text], input[type=search], textarea, select');
  const mod = isMac ? e.metaKey : e.ctrlKey;
  const code = e.code || '';
  const k = e.key;
  const lower = (k || '').length === 1 ? k.toLowerCase() : k;
  const letter = code.startsWith('Key') ? code.slice(3).toLowerCase() : lower;
  // ---- with Ctrl / ⌘ ----
  if (mod && !e.altKey) {
    if (letter === 'f' && !e.shiftKey) { e.preventDefault(); $('#searchInput').focus(); $('#searchInput').select(); return; }
    if (letter === 'a' && !e.shiftKey && !typing && !e.target.closest?.('.dialog')) { e.preventDefault(); selectAllIn(activeList); return; }
    if (k === '+' || k === '=') { e.preventDefault(); stepZoom(1); return; }
    if (k === '-' || k === '_') { e.preventDefault(); stepZoom(-1); return; }
    if (k === '0' || code === 'Digit0') { e.preventDefault(); S.uiZoom = 'auto'; applyZoom(true); save(); return; }
    if (['Digit1', 'Digit2', 'Digit3'].includes(code) || ['1', '2', '3'].includes(k)) { e.preventDefault(); applyUI(['standard', 'broadcast', 'simple'][+(code.slice(-1) || k) - 1], true); return; }
    if (letter === 'l' && !e.shiftKey) { e.preventDefault(); applyUI(cycle(['standard', 'broadcast', 'simple'], S.ui), true); return; }
    if (letter === 't') { e.preventDefault(); applyTheme(cycle(['midnight', 'studio', 'serene', 'serene-dark'], S.theme)); toast(`Theme: ${$('#themeSelect').selectedOptions[0].textContent}`); return; }
    if (k === ',') { e.preventDefault(); openSettings(); return; }
    if (letter === 'o') { e.preventDefault(); $('#addFolderBtn').click(); return; }
    if (letter === 'y') { e.preventDefault(); openYT(); return; }
    if (letter === 's') { e.preventDefault(); $('#loadPlBtn').click(); return; }
    if (e.shiftKey && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); $('#clearBtn').click(); return; }
    if (e.shiftKey && letter === 'm') { e.preventDefault(); cycleSetting('#mouseMode', ['lock', 'pass'], ['locked', 'pass-through'], 'Mouse on the screen'); return; }
    if (e.shiftKey && letter === 'f') { e.preventDefault(); cycleSetting('#fitSel', ['contain', 'cover', 'fill'], ['fit', 'fill', 'stretch'], 'Video size'); return; }
    if (e.shiftKey && letter === 'p') { e.preventDefault(); setImageFit(cycle(Object.keys(FIT_NAMES), S.imageFit), true); return; }
    if (e.shiftKey && letter === 'g') { e.preventDefault(); setImageBg(cycle(Object.keys(BG_NAMES), S.imageBg), true); return; }
    if (e.shiftKey && letter === 'l') { e.preventDefault(); setLogoFit(cycle(Object.keys(FIT_NAMES), S.logoFit), true); return; }
    if (e.shiftKey && letter === 'k') { e.preventDefault(); setLogoBg(cycle(Object.keys(BG_NAMES), S.logoBg), true); return; }
    if (e.shiftKey && letter === 'b') { e.preventDefault(); cycleSetting('#betweenSel', ['black', 'hold', 'logo'], ['black screen', 'last picture', 'my picture'], 'Between videos'); return; }
    if (e.shiftKey && (k === 'ArrowRight' || k === 'ArrowLeft')) { e.preventDefault(); nudgeStart(k === 'ArrowRight' ? 10 : -10); return; }
  }
  if (k === 'Escape') {
    const busy = !ctx.hidden || [...document.querySelectorAll('.modal')].some(m => !m.hidden) || typing;
    hideMenu(); closeModals(); if (typing) e.target.blur();
    if (!busy) toWindow();
    return;
  }
  if (k === 'MediaPlayPause') { togglePlay(); return; }
  if (k === 'MediaTrackNext') { next(false); return; }
  if (k === 'MediaTrackPrevious') { prev(); return; }
  if (k === 'MediaStop') { stop(); return; }
  if (k === 'F5') { e.preventDefault(); $('#rescanBtn').click(); return; }
  if (k === 'F1') { e.preventDefault(); showShortcuts(); return; }
  if (typing || !$('#playlistModal').hidden || !$('#ytModal').hidden || e.target.closest?.('.dialog')) return;
  // ---- with Alt / ⌥ ----
  if (e.altKey && !mod) {
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      e.preventDefault();
      const dir = k === 'ArrowUp' ? -1 : 1;
      if (e.shiftKey && qSel.size > 1) nudgeSelection(dir);
      else if (e.shiftKey && S.selected >= 0) moveInQueue(S.selected, S.selected + dir);
      else selectQueue(S.selected < 0 ? (dir > 0 ? 0 : S.queue.length - 1) : S.selected + dir);
      return;
    }
    if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); player.currentTime = clamp(player.currentTime + (k === 'ArrowRight' ? 30 : -30), 0, player.duration || 0); return; }
    const kf = { a: 'all', v: 'video', p: 'image' }[letter];
    if (kf) { e.preventDefault(); if (kf !== 'all' && !S.pictures) return; S.kindFilter = kf; renderResults(); save(); toast(`Showing ${{ all: 'videos and pictures', video: 'videos', image: 'pictures' }[kf]}`); return; }
    return;
  }
  if (mod) {
    if (k === 'ArrowRight') { e.preventDefault(); next(false); }
    if (k === 'ArrowLeft') { e.preventDefault(); prev(); }
    return;
  }
  // ---- plain keys ----
  if (e.shiftKey && (k === 'ArrowRight' || k === 'ArrowLeft')) { e.preventDefault(); nudgeStart(k === 'ArrowRight' ? 1 : -1); return; }
  if (e.shiftKey && letter === 'k') { setClearEnd(!S.clearEnd, true); return; }
  if (e.shiftKey && letter === 's') { if (pvT && isPic(pvT)) setPicFit(pvT, cycle(['', ...Object.keys(FIT_NAMES)], pvT.imgFit || '')); return; }
  const digit = /^Digit\d$|^Numpad\d$/.test(code) ? +code.slice(-1) : (/^\d$/.test(k) ? +k : -1);
  if (digit >= 0 && !e.shiftKey) { e.preventDefault(); screenKey(digit); return; }
  if (k === '?') { showShortcuts(); return; }
  switch (k) {
    case ' ': e.preventDefault(); togglePlay(); return;
    case 'ArrowRight': e.preventDefault(); player.currentTime = Math.min(player.currentTime + 5, player.duration || 0); return;
    case 'ArrowLeft': e.preventDefault(); player.currentTime = Math.max(player.currentTime - 5, 0); return;
    case 'ArrowUp': e.preventDefault(); changeVolume(5); return;
    case 'ArrowDown': e.preventDefault(); changeVolume(-5); return;
    case 'Home': e.preventDefault(); player.currentTime = 0; return;
    case 'Delete': case 'Backspace':
      if (activeList !== 'queue' || (k === 'Backspace' && !isMac)) return;
      if (qSel.size > 1) removeEntries(qSelected());
      else if (S.selected >= 0) removeFromQueue(S.selected);
      return;
    case 'Enter':
      if (activeList === 'results' && rSel.size) { resultsSelAction('add'); return; }
      if (S.selected >= 0) playFromQueue(S.selected);
      return;
    case '[': stepSpeed(-1); return;
    case ']': stepSpeed(1); return;
    case '\\': setSpeed(1); return;
  }
  switch (letter) {
    case 'm': S.muted = !S.muted; applyVolume(); save(); toast(S.muted ? 'Muted' : 'Sound on'); break;
    case 'l': cycleLoop(); break;
    case 'b': if (!e.repeat) ftbStart('black'); break;   // hold B: fade to black (a press brings it back)
    case 'i': if (!e.repeat) ftbStart('pic'); break;     // hold I: fade to the default picture
    case 'p': togglePreviewPlay(); break;
    case 't': take(); break;
    case 'q': setTransition(S.transition === 'cut' ? 'fade' : 'cut', 0, true); break;
    case 'x': stop(); toast('Stopped'); break;
    case 'd': fadeOut(); break;
    case 'g': setSeamless(!S.seamless, true); break;
    case 'a': setAuto(!S.autoAdvance, true); break;
    case 'k': setAuto(!S.autoAdvance, true); break;
    case 'j': setRemovePlayed(!S.removePlayed, true); break;
    case 'z': cycleSleep(); break;
    case 'o': cycleOutput(); break;
    case 'w': screenKey(0); break;
    case 'r': if (pvT && !isPic(pvT)) $('#pvFromStart').click(); break;
    case 'e': if (S.selected >= 0) previewQueue(S.selected); break;
    case 'n': pvPinned = null; updatePreview(); break;
    case 'h': if (pvT && !isPic(pvT)) setListen(!S.pvListen); break;
    case 'c': $('#durTime').click(); break;
    case 'f': if (S.queue[S.current]) toggleFav(S.queue[S.current]); break;
    case 's': setShuffle(!S.shuffle); toast(S.shuffle ? 'Shuffle: on' : 'Shuffle: off'); break;
  }
}
function showShortcuts() {
  openSettings();
  setTimeout(() => { const t = $('#keysTable'); t?.scrollIntoView({ block: 'start' }); }, 300);
}
document.addEventListener('keydown', handleKey);
// global shortcuts from the main process
api.onCommand((cmd, arg) => {
  const f = ({ toggle: togglePlay, next: () => next(false), prev, volUp: () => changeVolume(5), volDown: () => changeVolume(-5),
     black: () => setBlack(!S.black), toWindow, take })[cmd];
  if (f) f(); else remoteCommand(cmd, arg);      // Stream Deck / phone commands (see REMOTE CONTROL)
});

// ================= FAVOURITES & HISTORY =================
const isFav = (t) => !!t && favSet.has(t.path);
const favMark = (t) => isFav(t) ? `<span class="favmark" title="Favourite">${icon('heartFill')}</span>` : '';
const slim = (t) => ({ path: t.path, url: t.url, name: t.name, ext: t.ext, root: t.root, rootName: t.rootName, rel: t.rel, kind: t.kind || 'video' });
function refreshLists() { renderQueue(); renderResults(); renderFolders(); updateFavBtn(); }
function addFavs(list) {
  let n = 0;
  for (const t of list) if (t && !favSet.has(t.path)) { S.favs.unshift(slim(t)); favSet.add(t.path); n++; }
  refreshLists(); save();
  toast(n ? `Added ${n} to favourites` : 'They are already favourites');
}
function toggleFav(t) {
  if (!t) return;
  if (favSet.has(t.path)) {
    S.favs = S.favs.filter(x => x.path !== t.path); favSet.delete(t.path);
    toast(`Removed “${t.name}” from favourites`);
  } else {
    S.favs.unshift(slim(t)); favSet.add(t.path);
    toast(`Added “${t.name}” to favourites`);
  }
  refreshLists(); save();
}
function updateFavBtn() {
  const t = S.queue[S.current], b = $('#favBtn');
  b.disabled = !t;
  b.classList.toggle('on', isFav(t));
  setIcon(b, isFav(t) ? 'heartFill' : 'heart');
}
$('#favBtn').onclick = () => toggleFav(S.queue[S.current]);
function recordPlay(t) {
  if (!t) return;
  const now = Date.now();
  S.recent = [{ track: slim(t), ts: now }, ...S.recent.filter(r => r.track.path !== t.path)].slice(0, 100);
  const c = S.counts[t.path] || { n: 0 };
  c.n++; c.last = now; c.track = slim(t);
  S.counts[t.path] = c;
  const keys = Object.keys(S.counts);
  if (keys.length > 1000) keys.sort((a, b) => S.counts[a].last - S.counts[b].last).slice(0, keys.length - 1000).forEach(k => delete S.counts[k]);
  renderFolders();
  if (S.scope?.coll) renderResults();
  save();
}
function collTracks(c) {
  if (c === 'fav') return S.favs;
  if (c === 'recent') return S.recent.map(r => r.track);
  if (c === 'most') return Object.values(S.counts).sort((a, b) => b.n - a.n || b.last - a.last).slice(0, 300).map(x => x.track);
  if (c === 'live') return (S.ytChannels || []).map(channelTrack);
  return [];
}
function timeAgo(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24); return `${d} day${d > 1 ? 's' : ''} ago`;
}
function extraInfo(t) {
  if (S.scope?.coll === 'most') { const n = S.counts[t.path]?.n || 0; return ` · ${n} play${n === 1 ? '' : 's'}`; }
  if (S.scope?.coll === 'recent') { const r = S.recent.find(r => r.track.path === t.path); return r ? ' · ' + timeAgo(r.ts) : ''; }
  return '';
}
function clearColl(c) {
  if (c === 'fav') { S.favs = []; favSet.clear(); toast('Favourites cleared'); }
  if (c === 'recent') { S.recent = []; toast('History cleared'); }
  if (c === 'most') { S.counts = {}; toast('Play counts reset'); }
  refreshLists(); save();
}

// ================= SPEED & SLEEP TIMER =================
function setSpeed(v, notify = true) {
  S.speed = clamp(+v || 1, 0.5, 2);
  player.playbackRate = S.speed;
  $('#speedSel').value = String(S.speed);
  $('#speedSel').closest('.mini').classList.toggle('on', S.speed !== 1);
  if (notify) { toast(`Speed: ${S.speed}×`); save(); }
}
$('#speedSel').addEventListener('change', (e) => setSpeed(e.target.value));
let sleepTick = null, sleepStopping = false;
function setSleep(v) {
  clearInterval(sleepTick); sleepTick = null;
  S.sleep = v === 'end' ? { mode: 'end' } : (+v > 0 ? { mode: 'time', until: Date.now() + v * 60000, mins: +v } : null);
  player.loop = wantLoop(); preKey = ''; schedulePreload();
  $('#sleepSel').value = v === 'end' ? 'end' : String(+v || 0);
  $('#sleepSel').closest('.mini').classList.toggle('on', !!S.sleep);
  if (S.sleep?.mode === 'time') sleepTick = setInterval(updateSleepLeft, 1000);
  updateSleepLeft();
  if (S.sleep) toast(S.sleep.mode === 'end' ? 'Sleep timer: stop after this video' : `Sleep timer: ${v} min`);
}
function updateSleepLeft() {
  const el = $('#sleepLeft');
  if (S.sleep?.mode !== 'time') { el.textContent = S.sleep?.mode === 'end' ? 'after video' : ''; return; }
  const left = (S.sleep.until - Date.now()) / 1000;
  if (left <= 0) {
    setSleep('0');
    if (!player.paused) { sleepStopping = true; fadeOut(Math.max(S.fadeLen, 5)); }
    toast('Sleep timer: playback stopped');
    return;
  }
  el.textContent = fmtTime(left);
}
$('#sleepSel').addEventListener('change', (e) => setSleep(e.target.value));

// ================= RIGHT-CLICK MENUS =================
const ctx = $('#ctxMenu');
let ctxItems = [];
function hideMenu() { ctx.hidden = true; }
function showMenu(e, items) {
  e.preventDefault();
  ctxItems = items.filter(Boolean);
  ctx.innerHTML = ctxItems.map((it, k) => it === '-' ? '<div class="ctx-sep"></div>' :
    `<button data-k="${k}" class="${it.danger ? 'danger' : ''}" ${it.disabled ? 'disabled' : ''}>${icon(it.icon || 'dot')}<span>${esc(it.label)}</span></button>`).join('');
  ctx.style.left = '0px'; ctx.style.top = '0px';
  ctx.hidden = false;
  const r = ctx.getBoundingClientRect();
  ctx.style.left = Math.max(4, Math.min(e.clientX, innerWidth - r.width - 6)) + 'px';
  ctx.style.top = Math.max(4, Math.min(e.clientY, innerHeight - r.height - 6)) + 'px';
}
ctx.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]'); if (!b) return;
  const it = ctxItems[+b.dataset.k]; hideMenu(); it.action();
});
ctx.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('mousedown', (e) => { if (!ctx.hidden && !ctx.contains(e.target)) hideMenu(); });
document.addEventListener('scroll', hideMenu, true);
window.addEventListener('blur', hideMenu);
window.addEventListener('resize', hideMenu);
const revealLabel = `Show in ${isMac ? 'Finder' : 'Explorer'}`;
const sepFor = (p) => (p.includes('\\') ? '\\' : '/');
const favItem = (t) => ({ label: isFav(t) ? 'Remove from favourites' : 'Add to favourites', icon: isFav(t) ? 'heartFill' : 'heart', action: () => toggleFav(t) });

function moveInQueue(from, to) {
  if (from < 0 || from >= S.queue.length) return;
  const cur = S.queue[S.current];
  const [t] = S.queue.splice(from, 1);
  to = clamp(to, 0, S.queue.length);
  S.queue.splice(to, 0, t);
  S.current = cur ? S.queue.indexOf(cur) : -1;
  S.selected = S.queue.indexOf(t); qSel.clear(); qSel.add(t); S.shuffleHistory = [];
  renderQueue(); save();
}
function playNextTrack(t) { addToQueue([t], S.current >= 0 ? S.current + 1 : 0); }
function playAll(list) {
  if (!list.length) return;
  if (list.some(isChannel)) { resolveChannels(list).then(({ list: l }) => { if (l.length) playAll(l); }); return; }
  stop(true);
  S.queue = list.map(entry); S.current = -1; S.selected = -1; S.shuffleHistory = []; S.shuffleNextT = null; pvPinned = null;
  renderQueue(); prepareAhead(S.queue);
  playIndex(S.shuffle ? Math.floor(Math.random() * S.queue.length) : 0);
  toast(`Playing ${plural(list.length, list)}`);
}
function tracksIn(f, key) { return key ? f.tracks.filter(t => { const k = relKey(t); return k === key || k.startsWith(key + '/'); }) : f.tracks; }
function removeFolder(i) {
  const f = S.folders[i]; if (!f) return;
  S.folders.splice(i, 1);
  if (S.scope?.root === f.path) S.scope = null;
  for (const k of [...S.expanded]) if (k.startsWith(f.path + '|')) S.expanded.delete(k);
  toast('Folder removed from library (files are not deleted)');
  syncWatchers(); renderFolders(); renderResults(); save();
}

qList.addEventListener('contextmenu', (e) => {
  const row = e.target.closest('.q'); if (!row) return;
  const i = +row.dataset.i, t = S.queue[i];
  activeList = 'queue';
  if (qSel.size > 1 && qSel.has(t)) {
    const list = qSelected(), n = list.length;
    showMenu(e, [
      { label: `${n} selected`, icon: 'check', disabled: true },
      '-',
      { label: 'Play next', icon: 'playNext', action: () => queueSelAction('next') },
      { label: 'Move to top', icon: 'top', action: () => queueSelAction('top') },
      { label: 'Move to bottom', icon: 'bottom', action: () => queueSelAction('bottom') },
      '-',
      { label: 'Add to favourites', icon: 'heart', action: () => addFavs(list) },
      { label: 'Select all', icon: 'list', action: () => selectAllIn('queue') },
      { label: 'Clear the selection', icon: 'dot', action: () => queueSelAction('none') },
      '-',
      { label: `Remove ${n} from the queue`, icon: 'x', danger: true, action: () => removeEntries(list) },
    ]);
    return;
  }
  S.selected = i; qSel.clear(); qSel.add(t); markQueueSel();
  showMenu(e, [
    { label: 'Play now', icon: 'playSmall', action: () => playIndex(i) },
    i !== S.current && { label: 'Play next', icon: 'playNext', action: () => moveInQueue(i, S.current < 0 ? 0 : (i < S.current ? S.current : S.current + 1)) },
    { label: 'Move to top', icon: 'top', disabled: i === 0, action: () => moveInQueue(i, 0) },
    { label: 'Move to bottom', icon: 'bottom', disabled: i === S.queue.length - 1, action: () => moveInQueue(i, S.queue.length) },
    '-',
    { label: isPic(t) ? 'Show in the preview' : 'Show in the preview (choose where it starts)', icon: 'eye', action: () => previewQueue(i) },
    isPic(t) && '-',
    ...(isPic(t) ? [['', `Default size (${FIT_NAMES[S.imageFit]})`], ['contain', 'Fit to screen'], ['cover', 'Fill screen'], ['fill', 'Stretch to screen'], ['none', 'Original size'], ['scale-down', 'Original size, shrink if too big']]
      .map(([v, label]) => ({ label: `Size: ${label}`, icon: (t.imgFit || '') === v ? 'check' : 'dot', action: () => setPicFit(t, v) })) : []),
    isPic(t) && '-',
    isYT(t) && !t.live && { label: 'Download instead (plays without internet)', icon: 'download', action: () => ytDownload(['https://www.youtube.com/watch?v=' + ytIdOf(t)], t) },
    isDL(t) && t.dl && !['done', 'failed'].includes(t.dl.state) && { label: 'Cancel download', icon: 'x', danger: true, action: () => api.youtube.cancel(t.job) },
    !isPic(t) && t.startAt > 0 && { label: `Start from the beginning (now ${fmtTime(t.startAt)})`, icon: 'reset', action: () => { t.startAt = 0; renderQueue(); pvInfo(); schedulePreload(); save(); } },
    favItem(t),
    isFile(t) && { label: revealLabel, icon: 'reveal', action: () => api.reveal(t.path) },
    '-',
    { label: 'Remove from queue', icon: 'x', danger: true, action: () => removeFromQueue(i) },
  ]);
});
$('#resultsList').addEventListener('contextmenu', (e) => {
  const row = e.target.closest('.res'); if (!row) return;
  const t = results[+row.dataset.i];
  const c = S.scope?.coll;
  activeList = 'results';
  if (rSel.size > 1 && rSel.has(t.path)) {
    const list = selectedResults(), n = list.length;
    showMenu(e, [
      { label: `${n} selected`, icon: 'check', disabled: true },
      '-',
      { label: `Add ${n} to the queue`, icon: 'plus', action: () => resultsSelAction('add') },
      { label: 'Play next', icon: 'playNext', action: () => resultsSelAction('next') },
      { label: 'Play now', icon: 'playSmall', action: () => resultsSelAction('play') },
      '-',
      { label: 'Add to favourites', icon: 'heart', disabled: list.every(isChannel), action: () => addFavs(list.filter(x => !isChannel(x))) },
      { label: 'Select all', icon: 'list', action: () => selectAllIn('results') },
      { label: 'Clear the selection', icon: 'dot', action: () => resultsSelAction('none') },
    ]);
    return;
  }
  if (!rSel.has(t.path)) { rSel.clear(); rSel.add(t.path); rAnchor = +row.dataset.i; markResSel(); }
  if (isChannel(t)) {             // a YouTube live channel: plays what the channel streams live now
    showMenu(e, [
      { label: 'Play now', icon: 'playSmall', action: () => playNow(t) },
      { label: 'Play next', icon: 'playNext', action: () => playNextTrack(t) },
      { label: 'Add to queue', icon: 'plus', action: () => addToQueue([t]) },
      { label: 'Show in the preview', icon: 'eye', action: () => previewLibrary(t) },
      '-',
      { label: 'Live channels in Settings…', icon: 'gear', action: () => openSettings('YouTube') },
      { label: 'Remove this live channel', icon: 'x', danger: true, action: () => removeYtChannel(t.liveCh) },
    ]);
    return;
  }
  showMenu(e, [
    { label: 'Play now', icon: 'playSmall', action: () => playNow(t) },
    { label: 'Play next', icon: 'playNext', action: () => playNextTrack(t) },
    { label: 'Add to queue', icon: 'plus', action: () => addToQueue([t]) },
    '-',
    { label: 'Show in the preview', icon: 'eye', action: () => previewLibrary(t) },
    favItem(t),
    { label: revealLabel, icon: 'reveal', action: () => api.reveal(t.path) },
    c === 'recent' && '-',
    c === 'recent' && { label: 'Remove from history', icon: 'x', danger: true, action: () => { S.recent = S.recent.filter(r => r.track.path !== t.path); refreshLists(); save(); } },
    c === 'most' && '-',
    c === 'most' && { label: 'Reset play count', icon: 'x', danger: true, action: () => { delete S.counts[t.path]; refreshLists(); save(); } },
  ]);
});
$('#folderList').addEventListener('contextmenu', (e) => {
  const cr = e.target.closest('.coll');
  if (cr) {
    const c = cr.dataset.coll, list = collTracks(c);
    showMenu(e, [
      { label: 'Play all (replace queue)', icon: 'playSmall', disabled: !list.length, action: () => playAll(list) },
      { label: 'Add all to queue', icon: 'plus', disabled: !list.length, action: () => addToQueue(list) },
      '-',
      c === 'live' ? { label: 'Add / remove live channels…', icon: 'gear', action: () => openSettings('YouTube') }
        : { label: { fav: 'Clear favourites', recent: 'Clear history', most: 'Reset play counts' }[c], icon: 'trash', danger: true, disabled: !list.length, action: () => clearColl(c) },
      { label: 'Hide from this list', icon: 'x', action: () => hidePart(c) },
    ]);
    return;
  }
  const row = e.target.closest('.folder, .subf'); if (!row) return;
  const i = +row.dataset.i, f = S.folders[i], key = row.dataset.key || '';
  const list = tracksIn(f, key).filter(kindOk);
  const sep = sepFor(f.path);
  const full = key ? f.path.replace(/[\\/]+$/, '') + sep + key.split('/').join(sep) : f.path;
  showMenu(e, [
    { label: 'Play all (replace queue)', icon: 'playSmall', disabled: !list.length, action: () => playAll(list) },
    { label: `Add all ${list.length} to queue`, icon: 'plus', disabled: !list.length, action: () => addToQueue(list) },
    { label: 'Browse this folder', icon: 'search', action: () => { S.scope = { root: f.path, key }; f.enabled = true; renderFolders(); renderResults(); } },
    { label: `Open in ${isMac ? 'Finder' : 'Explorer'}`, icon: 'folderOpen', action: () => api.openFolder(full) },
    !key && '-',
    !key && { label: 'Rescan', icon: 'refresh', action: () => scan(f) },
    !key && { label: 'Remove from library', icon: 'x', danger: true, action: () => removeFolder(i) },
  ]);
});

// ================= AUTO-DETECT NEW FILES =================
function syncWatchers() { api.watchFolders?.(S.folders.map(f => f.path)); }
api.onLibraryChanged?.((root) => {
  const f = S.folders.find(x => x.path === root);
  if (!f || f.scanning) return;
  const before = f.tracks.length;
  scan(f).then(() => {
    const d = f.tracks.length - before;
    if (d > 0) toast(`${d} new file${d > 1 ? 's' : ''} found in ${folderName(f.path)}`);
  });
});

// ================= MORE SETTINGS =================
$('#resumeLong').addEventListener('change', (e) => { S.resumeLong = e.target.checked; if (!S.resumeLong) S.resume = {}; save(); });
(async () => { try { $('#startLogin').checked = !!(await api.getOpenAtLogin()); } catch {} })();
$('#startLogin').addEventListener('change', (e) => { api.setOpenAtLogin(e.target.checked); toast(e.target.checked ? 'BK Video Player will start when you sign in' : 'BK Video Player won’t start automatically'); });
if (!isMac) $('#startLoginLabel').textContent = 'Start BK Video Player when Windows starts';

// ================= DISPLAY: interface size & what to show =================
const ZOOMS = [0.75, 0.8, 0.85, 0.9, 1, 1.1, 1.25, 1.5];
let autoZoomValue = 1;
async function computeAutoZoom() {
  try {
    const d = await api.displayInfo();
    autoZoomValue = (d.height < 700 || d.width < 1150) ? 0.85 : (d.height < 850 || d.width < 1400) ? 0.9 : 1;
  } catch { autoZoomValue = 1; }
}
const currentZoom = () => (S.uiZoom === 'auto' ? autoZoomValue : +S.uiZoom || 1);
function applyZoom(notify) {
  api.setZoom?.(currentZoom());
  $('#uiZoom').value = String(S.uiZoom);
  if (notify) toast(`Interface size: ${Math.round(currentZoom() * 100)}%${S.uiZoom === 'auto' ? ' (auto)' : ''}`);
  setTimeout(applyLayout, 50);
}
function stepZoom(dir) {
  const z = currentZoom();
  const nx = dir > 0 ? ZOOMS.find(v => v > z + 0.001) : [...ZOOMS].reverse().find(v => v < z - 0.001);
  if (nx) { S.uiZoom = String(nx); applyZoom(true); save(); }
}
$('#uiZoom').addEventListener('change', (e) => { S.uiZoom = e.target.value; applyZoom(true); save(); });

// every part of the window that can be hidden
const SHOW_ITEMS = [
  ['Library list', [['fav', 'Favourites'], ['recent', 'Recently played'], ['most', 'Most played'], ['live', 'YouTube live channels'], ['addAll', '“Add all” button'], ['rescan', 'Rescan button'], ['kind', 'All / Videos / Pictures filter']]],
  ['Videos', [['thumbs', 'Thumbnails'], ['sub', 'Folder name under each video'], ['fmt', 'Format tags (MP4, MKV…)'], ['dur', 'Lengths'], ['acts', 'Quick buttons on hover'], ['pvBtn', 'Preview (eye) buttons']]],
  ['Queue', [['preview', 'Preview of the next video'], ['queueTools', 'Save / playlists / clear buttons']]],
  ['Player', [['art', 'Live picture'], ['favBtn', 'Favourite (♡) button'], ['times', 'Time counters'], ['shuffle', 'Shuffle'], ['loopAll', 'Loop all'], ['loopOne', 'Loop one'], ['seamless', 'Seamless'], ['stopAfter', 'Stop after'], ['removePlayed', 'Remove played'], ['clearEnd', 'Clear at end'],
              ['stop', 'Stop'], ['fade', 'Fade out'], ['volume', 'Volume'], ['output', 'Sound output'], ['playOn', 'Play on (Window / Screens) and Black'], ['speed', 'Speed'], ['sleep', 'Sleep timer']]],
  ['Top bar', [['themePick', 'Theme picker'], ['status', 'Video screen status']]],
];
const isShown = (k) => S.show[k] !== false;
function buildShowChecks() {
  $('#showChecks').innerHTML = SHOW_ITEMS.map(([group, items]) =>
    `<div class="show-group">${group}</div>` +
    items.map(([k, label]) => `<label><input type="checkbox" data-show="${k}" ${isShown(k) ? 'checked' : ''}> ${esc(label)}</label>`).join('')).join('');
}
function applyShow() {
  const app = $('#app');
  for (const [, items] of SHOW_ITEMS) for (const [k] of items) app.classList.toggle('hide-' + k, !isShown(k));
  if (!isShown('speed') && S.speed !== 1) setSpeed(1, false);
  if (!isShown('sleep') && S.sleep) setSleep('0');
  if (S.scope?.coll && !isShown(S.scope.coll)) S.scope = null;
  requestAnimationFrame(() => typeof fitControls === 'function' && fitControls());
  $('#showChecks').querySelectorAll('input[data-show]').forEach(cb => { cb.checked = isShown(cb.dataset.show); });
}
$('#showChecks').addEventListener('change', (e) => {
  const k = e.target.dataset.show; if (!k) return;
  if (e.target.checked) delete S.show[k]; else S.show[k] = false;
  applyShow(); renderFolders(); renderResults(); save();
});
$('#showAllBtn').onclick = () => { S.show = {}; applyShow(); renderFolders(); renderResults(); save(); toast('Everything is shown again'); };
buildShowChecks();

// right-click a control → "Hide"
const HIDE_TARGETS = [['.theme-pick', 'themePick'], ['#addAllBtn', 'addAll'], ['#rescanBtn', 'rescan'], ['#kindFilter', 'kind'], ['.queue-pane .hdr-actions', 'queueTools'],
  ['.art', 'art'], ['#favBtn', 'favBtn'], ['.seek-row .time', 'times'], ['#shuffleBtn', 'shuffle'], ['#loopAllBtn', 'loopAll'], ['#loopOneBtn', 'loopOne'], ['#seamlessBtn', 'seamless'], ['#stopAfterBtn', 'stopAfter'], ['#removePlayedBtn', 'removePlayed'], ['#clearEndBtn', 'clearEnd'],
  ['#stopBtn', 'stop'], ['#fadeBtn', 'fade'], ['.vol-g', 'volume'], ['.out-dev', 'output'], ['#playOnBox', 'playOn'], ['#speedMini', 'speed'], ['#sleepMini', 'sleep'],
  ['.status-pill', 'status'], ['#pvPane .hdr', 'preview']];
const showLabel = (k) => SHOW_ITEMS.flatMap(g => g[1]).find(([kk]) => kk === k)?.[1] || k;
function hidePart(k) {
  S.show[k] = false; applyShow(); renderFolders(); renderResults(); save();
  toast(`“${showLabel(k)}” hidden — bring it back in Settings › Show / hide`);
}
document.addEventListener('contextmenu', (e) => {
  if (e.defaultPrevented) return;
  const hit = HIDE_TARGETS.find(([sel]) => e.target.closest(sel));
  if (!hit) return;
  showMenu(e, [
    { label: `Hide “${showLabel(hit[1])}”`, icon: 'x', action: () => hidePart(hit[1]) },
    { label: 'Show / hide settings…', icon: 'gear', action: () => openSettings('Show / hide') },
  ]);
});

// ================= FIT PLAYER CONTROLS TO THE REAL FREE SPACE =================
const ctrlEl = $('.ctrl'), btnRow = $('.btn-row');
function fitControls() {
  ctrlEl.classList.remove('fit-0', 'fit-1', 'fit-2', 'fit-3');
  const over = () => btnRow.scrollWidth > btnRow.clientWidth + 1 ||
    [...btnRow.children].some(g => g.scrollWidth > g.clientWidth + 1);
  for (const c of ['fit-0', 'fit-1', 'fit-3', 'fit-2']) { if (!over()) break; ctrlEl.classList.add(c); }
}
new ResizeObserver(() => requestAnimationFrame(fitControls)).observe(ctrlEl);

// folders on a disconnected drive are re-checked every 30 seconds
setInterval(() => S.folders.filter(f => f.missing && !f.scanning).forEach(scan), 30000);

// files opened with the app (double-click / "Open with" / dropped on the shortcut)
api.onOpenFiles?.(async (tracks) => {
  await appReady;
  if (!tracks?.length) return;
  const at = S.current >= 0 ? S.current + 1 : S.queue.length;
  const list = addToQueue(tracks, at, true);
  if (list[0] && !(list[0] === S.queue[S.current] && player.src)) playIndex(S.queue.indexOf(list[0]));
});

// ================= REMOTE CONTROL (Stream Deck / phone / tablet) =================
// As in BK Audio Player: remote.js (main process) serves the Stream Deck links and the phone / tablet page
// (remote-ui/). This window answers: its state is pushed live to the phones (remoteState), the page asks for
// lists and actions (remoteHandlers), and the Stream Deck's simple commands come in through api.onCommand.
let remoteOn = false, remotePushTimer = null, remotePushAt = 0, lastRemoteJSON = '', remotePlVer = 0;
// toast() and saveNow() call this, also before this part of the file has run: the "on" flag lives on the function
function remoteNotify(msg) {
  if (!remoteNotify.on) return;
  if (msg) { remoteNotify.last = String(msg); api.remote.toast(remoteNotify.last); }   // phones show the player's messages too
  pushRemoteState(true);
}
const rIds = new WeakMap(); let rIdN = 0;     // queue entries get a number the phone can refer to
const entryId = (t) => { if (!rIds.has(t)) rIds.set(t, ++rIdN); return rIds.get(t); };
const entryIndex = (id) => S.queue.findIndex(t => rIds.get(t) === +id);
const plainSub = (t) => (isChannel(t) ? 'YouTube · live channel' : isDL(t) ? 'Downloading from YouTube…'
  : isYT(t) ? 'YouTube' + (t.live ? ' · live' : '') + (t.rel ? ' · ' + t.rel : '') : (t.rootName || '') + (t.rel ? ' › ' + relShow(t) : ''));
const rTrack = (t, extra) => ({ path: t.path, name: t.name || 'Video', sub: plainSub(t), dur: isPic(t) || t.live || isChannel(t) ? 0 : durations.get(t.path) || 0,
  pic: isPic(t), yt: isYT(t) || isDL(t), live: !!t.live || isChannel(t), fav: isFav(t), ...extra });
// the queue's "version": the phone fetches the list again when it changes
function queueSig() { let h = S.queue.length; for (const t of S.queue) h = (h * 31 + entryId(t)) >>> 0; return h; }
function remoteState() {
  const t = S.queue[S.current], nx = upNext();
  const live = !!(t && t.live), d = player.duration;
  const pi = pvT && !pvT._lib ? S.queue.indexOf(pvT) : -1;
  return {
    title: t ? t.name : '', folder: t ? plainSub(t) : '', pic: isPic(t),
    playing: !player.paused, position: player.currentTime || 0, duration: !live && player.src && isFinite(d) && d > 0 ? d : 0, live,
    volume: S.volume, muted: S.muted, loop: S.loopMode, shuffle: S.shuffle, auto: S.autoAdvance,
    removePlayed: !!S.removePlayed, clearEnd: !!S.clearEnd, speed: S.speed, fadeLen: S.fadeLen,
    sleep: !S.sleep ? null : S.sleep.mode === 'end' ? 'end' : Math.max(0, Math.round((S.sleep.until - Date.now()) / 1000)),
    fav: isFav(t),
    // video screen / Studio
    black: !!S.black, pic: !!S.pic, hasPic: true, transition: S.transition, fadeDur: S.fadeDur, trans: S.transition === 'cut' ? 'cut' : `fade:${S.fadeDur}`, ui: S.ui,
    playOn: outStatus.mode === 'screen' ? 's' + outStatus.n : 'window', shown: !!outStatus.visible,
    screens: displaysList.map(x => ({ n: x.n, label: x.label, primary: !!x.primary })),
    preview: pvT ? { name: pvT.name, where: pvT._lib ? 'library' : pi === nx ? 'next' : pi >= 0 ? `#${pi + 1}` : '' } : null,
    out: $('#outputSelect')?.selectedOptions[0]?.textContent || 'System default',
    queue: S.queue.length, index: S.current, currentId: t ? entryId(t) : 0, next: nx >= 0 && nx !== S.current && S.queue[nx] ? S.queue[nx].name : '',
    qv: queueSig(), pv: remotePlVer, version: upd?.current || '',
  };
}
// send soon (now = within 60 ms, otherwise within ~1 s); only when something changed
function pushRemoteState(now) {
  if (!remoteOn) return;
  const due = Date.now() + (now ? 60 : 900);
  if (remotePushTimer && remotePushAt <= due) return;
  clearTimeout(remotePushTimer);
  remotePushAt = due;
  remotePushTimer = setTimeout(() => {
    remotePushTimer = null;
    let s; try { s = remoteState(); } catch { return; }
    const json = JSON.stringify(s);
    if (json === lastRemoteJSON) return;
    lastRemoteJSON = json; api.remote.state(s);
  }, Math.max(0, due - Date.now()));
}
setInterval(() => pushRemoteState(false), 1000);   // position, sleep timer, changes made on the PC
for (const ev of ['play', 'pause', 'advanced']) player.addEventListener(ev, () => pushRemoteState(true));
// the preview cue (Studio): the next / previous queue item in the preview
function movePreview(dir) {
  if (!S.queue.length) { toast('The queue is empty'); return; }
  const i = pvT && !pvT._lib ? S.queue.indexOf(pvT) : -1;
  const j = i >= 0 ? i + dir : (dir > 0 ? 0 : S.queue.length - 1);
  if (j < 0 || j >= S.queue.length) { toast(dir > 0 ? 'The preview is at the end of the queue' : 'The preview is at the top of the queue'); return; }
  previewQueue(j);
  toast(`Preview: ${S.queue[j].name}`);
}
// Stream Deck commands (remote.js COMMANDS) and the phone's buttons
const REMOTE_COMMANDS = {
  playpause: () => togglePlay(), play: () => { if (player.paused) togglePlay(); }, pause: () => { if (!player.paused) player.pause(); },
  next: () => next(false), prev: () => prev(), stop: () => { stop(); toast('Stopped'); }, fade: () => fadeOut(),
  volup: () => changeVolume(5), voldown: () => changeVolume(-5),
  mute: () => { S.muted = !S.muted; applyVolume(); save(); toast(S.muted ? 'Muted' : 'Sound on'); },
  shuffle: () => { setShuffle(!S.shuffle); toast(S.shuffle ? 'Shuffle: on' : 'Shuffle: off'); }, loop: () => cycleLoop(),
  stopeach: () => setAuto(!S.autoAdvance, true), auto: () => setAuto(!S.autoAdvance, true),
  volume: (v) => { if (isFinite(v)) { S.volume = clamp(Math.round(v), 0, 100); S.muted = false; applyVolume(); save(); } },
  seek: (s) => { if (isFinite(s) && player.src && !playingLive() && isFinite(player.duration)) player.currentTime = clamp(+s, 0, Math.max(0, player.duration - 0.5)); },
  jump: (s) => { if (isFinite(s) && player.src && !playingLive() && isFinite(player.duration)) player.currentTime = clamp(player.currentTime + +s, 0, Math.max(0, player.duration - 0.5)); },
  take: () => take(), black: () => setBlack(!S.black), picture: () => setPic(!S.pic),
  cut: () => setTransition('cut', 0, true), fadeon: () => setTransition('fade', 0, true),
  towindow: () => toWindow(),
  screen: (n) => { if (Number.isInteger(+n) && +n >= 0) screenKey(+n); else toast('Screen: add ?n=0 (window) or ?n=1, 2… to the link'); },
  preview: (d) => movePreview(d === 'prev' ? -1 : 1),
};
function remoteCommand(cmd, arg) {
  if (Object.prototype.hasOwnProperty.call(REMOTE_COMMANDS, cmd)) REMOTE_COMMANDS[cmd](arg);
  pushRemoteState(true);
}
// a video by its path: from the library, favourites / history, YouTube live channels, YouTube, or read from the disk
function remoteLibTrack(p) {
  for (const f of S.folders) { const t = f.tracks.find(x => x.path === p); if (t) return t; }
  const c = (S.ytChannels || []).find(x => x.url === p); if (c) return channelTrack(c);
  const k = (x) => x && x.path === p;
  return S.favs.find(k) || S.recent.map(r => r.track).find(k) || Object.values(S.counts).map(x => x.track).find(k) || null;
}
async function remoteTracksFor(paths) {
  const list = (Array.isArray(paths) ? paths : []).slice(0, 5000).map(String);
  const found = new Map(), missing = [];
  for (const p of list) {
    let t = remoteLibTrack(p);
    if (!t && /^youtube:[\w-]{11}$/.test(p)) { const id = p.slice(8), m = S.ytMeta[id] || {}; t = ytTrack({ id, title: m.title, author: m.author }); }
    if (t) found.set(p, t); else if (!/^(youtube|ytdl):/.test(p)) missing.push(p);
  }
  if (missing.length) { try { for (const t of await api.tracksFromPaths(missing)) found.set(t.path, t); } catch {} }
  return list.map(p => found.get(p)).filter(Boolean);
}
function remoteSearch(q, limit) {
  const terms = String(q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return { total: 0, items: [] };
  const out = [];
  for (const f of S.folders) {
    if (!f.enabled) continue;
    for (const t of f.tracks) {
      const hay = (t.name + ' ' + t.rel + ' ' + t.rootName + ' ' + t.ext + (isPic(t) ? ' picture' : ' video')).toLowerCase();
      if (terms.every(w => hay.includes(w))) out.push(t);
    }
  }
  const ranked = rankResults(out, terms);
  return { total: ranked.length, items: ranked.slice(0, limit).map(t => rTrack(t)) };
}
const gone = () => ({ ok: false, error: 'That video is no longer in the queue' });
const said = (fallback = '') => ({ ok: true, msg: remoteNotify.last || fallback });
const optionsOf = (sel) => [...($(sel)?.options || [])].map(o => ({ value: o.value, label: o.textContent }));
const remoteHandlers = {
  // ---- playback
  cmd: ({ name, arg }) => { remoteNotify.last = ''; remoteCommand(String(name), arg); return said(); },
  set: async ({ what, value }) => {
    remoteNotify.last = '';
    const has = (sel) => optionsOf(sel).some(o => o.value === String(value));
    switch (what) {
      case 'loop': setLoop(['off', 'all', 'one'].includes(value) ? value : 'off'); toast(S.loopMode === 'off' ? 'Loop: off' : `Loop ${S.loopMode}: on`); break;
      case 'shuffle': setShuffle(!!value); toast(S.shuffle ? 'Shuffle: on' : 'Shuffle: off'); break;
      case 'auto': setAuto(!!value, true); break;
      case 'removePlayed': setRemovePlayed(!!value, true); break;
      case 'clearEnd': setClearEnd(!!value, true); break;
      case 'speed': if (has('#speedSel')) setSpeed(value); break;
      case 'sleep': if (has('#sleepSel')) { setSleep(String(value)); if (String(value) === '0') toast('Sleep timer: off'); } break;
      case 'muted': S.muted = !!value; applyVolume(); save(); break;
      case 'black': setBlack(!!value); break;
      case 'pic': setPic(!!value); break;
      case 'trans': if (has('#transSel')) { const [tr, d] = String(value).split(':'); setTransition(tr, d, true); } break;
      case 'fadeLen': if (has('#fadeLen')) { S.fadeLen = +value; $('#fadeLen').value = String(S.fadeLen); save(); toast(`Fade-out length: ${S.fadeLen} s`); } break;
      case 'playOn':
        if (value !== 'window' && !displaysList.some(x => 's' + x.n === value)) return { ok: false, error: 'That screen is not connected' };
        await choosePlayOn(value); break;
      default: return { ok: false, error: 'unknown setting' };
    }
    return said();
  },
  options: () => ({ ok: true, speeds: optionsOf('#speedSel'), sleeps: optionsOf('#sleepSel'), transitions: optionsOf('#transSel'), fadeLens: optionsOf('#fadeLen') }),
  // ---- queue
  queue: () => ({ ok: true, version: queueSig(), current: S.current, items: S.queue.map(t => rTrack(t, { id: entryId(t) })) }),
  playAt: ({ id }) => { const i = entryIndex(id); if (i < 0) return gone(); playFromQueue(i); return { ok: true }; },
  previewAt: ({ id }) => { const i = entryIndex(id); if (i < 0) return gone(); previewQueue(i); return { ok: true, msg: `In the preview: “${S.queue[i].name}”` }; },
  nextAt: ({ id }) => {
    const i = entryIndex(id); if (i < 0) return gone();
    if (i === S.current) return { ok: false, error: 'That video is playing now' };
    const t = S.queue[i]; moveEntries([t], nextSlot()); return { ok: true, msg: `“${t.name}” plays next` };
  },
  removeAt: ({ id }) => { const i = entryIndex(id); if (i < 0) return gone(); const n = S.queue[i].name; removeFromQueue(i); return { ok: true, msg: `Removed “${n}”` }; },
  moveAt: ({ id, to }) => {
    const i = entryIndex(id); if (i < 0) return gone();
    const at = { up: i - 1, down: i + 2, top: 0, bottom: S.queue.length }[to];
    if (at === undefined || (to === 'up' && i === 0) || (to === 'down' && i === S.queue.length - 1)) return { ok: true };
    moveEntries([S.queue[i]], at); return { ok: true };
  },
  clearQueue: () => { if (!S.queue.length) return { ok: true, msg: 'The queue is already empty' }; remoteNotify.last = ''; $('#clearBtn').click(); return said('Queue cleared'); },
  // ---- library
  search: ({ q, limit }) => ({ ok: true, ...remoteSearch(q, Math.min(+limit || 200, 500)) }),
  folders: () => ({ ok: true, items: S.folders.map(f => ({ root: f.path, name: folderName(f.path), count: f.tracks.length, enabled: f.enabled, missing: !!f.missing, scanning: !!f.scanning })) }),
  browse: ({ root, key = '' }) => {
    key = String(key);
    const f = S.folders.find(x => x.path === root);
    const node = f && f.tree && (key ? findNode(f.tree, key) : f.tree);
    if (!node) return { ok: false, error: 'Folder not found' };
    return { ok: true, root, key, crumbs: [folderName(root), ...key.split('/').filter(Boolean)],
      subs: kids(node).map(n => ({ name: n.name, key: n.key, count: n.count })),
      videos: f.tracks.filter(t => relKey(t) === key).sort((a, b) => coll.compare(a.name, b.name)).slice(0, 3000).map(t => rTrack(t)) };
  },
  coll: ({ which }) => {
    if (!['fav', 'recent', 'most', 'live'].includes(which)) return { ok: false, error: 'unknown list' };
    const extra = (t) => which === 'most' ? { extra: `${S.counts[t.path]?.n || 0} plays` }
      : which === 'recent' ? { extra: timeAgo(S.recent.find(r => r.track.path === t.path)?.ts || Date.now()) } : {};
    return { ok: true, items: collTracks(which).slice(0, 500).map(t => rTrack(t, extra(t))) };
  },
  add: async ({ paths, how }) => {
    const list = await remoteTracksFor(paths);
    if (!list.length) return { ok: false, error: 'Video not found' };
    remoteNotify.last = '';
    if (how === 'play') addToQueue(list, S.current >= 0 ? S.current + 1 : S.queue.length, true, (added) => { if (added[0]) playIndex(S.queue.indexOf(added[0])); });
    else if (how === 'next') addToQueue(list, nextSlot());
    else addToQueue(list);
    return said(how === 'play' ? `Playing “${list[0].name}”` : '');
  },
  addFolder: ({ root, key = '', how }) => {
    const f = S.folders.find(x => x.path === root); if (!f) return { ok: false, error: 'Folder not found' };
    return remoteHandlers.add({ paths: tracksIn(f, String(key)).map(t => t.path), how });
  },
  previewPath: async ({ path }) => { const [t] = await remoteTracksFor([path]); if (!t) return { ok: false, error: 'Video not found' }; previewLibrary(t); return { ok: true, msg: `In the preview: “${t.name}”` }; },
  fav: async ({ path }) => { const [t] = await remoteTracksFor([path]); if (!t || isChannel(t) || isDL(t)) return { ok: false, error: 'Video not found' }; remoteNotify.last = ''; toggleFav(t); return said(); },
  // ---- playlists
  playlists: async () => ({ ok: true, items: (await api.playlists.list()).map(p => ({ name: p.name, count: p.count })) }),
  playlistLoad: async ({ name, replace }) => {
    const r = await api.playlists.load(String(name));
    remoteNotify.last = ''; loadTracks(r.tracks, !!replace, r.missing, String(name)); return said();
  },
  playlistSave: async ({ name }) => {
    name = String(name || '').trim();
    if (!name) return { ok: false, error: 'Type a name for the playlist' };
    if (!S.queue.length) return { ok: false, error: 'The queue is empty' };
    // as Save in the Playlists window: a live broadcast from a channel is kept as the channel's live page
    const names = {};
    for (const t of S.queue) if (t.ch) names[t.ch] = channelName(t.ch);
    await api.playlists.save(name, S.queue.map(t => t.ch || t.path), S.queue.map(t => (t.ch ? 0 : t.startAt || 0)),
      S.queue.map(t => (t.imgDur === undefined ? null : t.imgDur)), S.queue.map(t => t.imgFit || ''), names);
    remotePlVer++;
    return { ok: true, msg: `Saved playlist “${name}”` };
  },
  // ---- YouTube links pasted on the phone: streamed, or downloaded (a live stream can only be streamed)
  youtube: async ({ text, mode, where }) => {
    const links = ytLinksIn(text).slice(0, 50);
    if (!links.length) return { ok: false, error: 'That doesn’t look like a YouTube link' };
    let at = where === 'next' ? (S.current >= 0 ? S.current + 1 : S.queue.length) : undefined;
    let nStream = 0, nDl = 0, err = '';
    for (const link of links) {
      let r;
      try { r = await api.youtube.resolve(link); } catch { r = null; }
      const items = (r && !r.error && r.items) || [];
      if (!items.length) { err = (r && r.error) || 'Could not read that link'; continue; }
      if (mode === 'download' && !items.some(x => x.live)) {
        await ytDownloadOne(link, { at, title: r.playlist || items[0].title });
        if (at !== undefined) at++;
        nDl += items.length;
      } else {
        items.forEach(rememberYT);
        const list = addToQueue(items.map(ytTrack), at, true);
        if (at !== undefined) at += list.length;
        nStream += list.length;
      }
    }
    if (!nStream && !nDl) return { ok: false, error: err || 'Could not read that link' };
    save();
    const n = (k) => `${k} video${k === 1 ? '' : 's'}`;
    return { ok: true, msg: [nStream && `${n(nStream)} streaming`, nDl && `${n(nDl)} downloading`].filter(Boolean).join(' · ') + ' — added to the queue' };
  },
  // ---- sound output on the PC
  devices: async () => { await refreshDevices(); return { ok: true, list: optionsOf('#outputSelect').map(o => ({ id: o.value, label: o.label })), out: S.outputDeviceId }; },
  setDevice: async ({ id }) => {
    if (!optionsOf('#outputSelect').some(o => o.value === String(id))) return { ok: false, error: 'That sound output is not connected' };
    remoteNotify.last = ''; await setOutput(String(id)); return said();
  },
};
api.remote.onRequest(async (id, name, params) => {
  const h = Object.prototype.hasOwnProperty.call(remoteHandlers, name) ? remoteHandlers[name] : null;
  let r;
  try { r = h ? await h(params && typeof params === 'object' ? params : {}) : { ok: false, error: 'unknown request' }; } catch (e) { r = { ok: false, error: String(e?.message || e) }; }
  api.remote.reply(id, r);
  pushRemoteState(true);
});
// ---- Settings › Remote control: on / off, Wi-Fi, the key, the Stream Deck links and the phone's QR code.
// The QR code is made by the app (nothing goes online); click it or "Bigger QR" for a large one. A PC can be on
// several networks (Wi-Fi, cable, VPN, ZeroTier…): the phone link uses the one picked under "Network".
let remoteSt = null, remoteBigQR = false;
const qrCache = new Map();
async function qrSvg(url) {
  if (!qrCache.has(url)) { try { qrCache.set(url, await api.remote.qr(url)); } catch { return ''; } }
  return qrCache.get(url);
}
const remoteNet = (st = remoteSt) => { const nets = st?.nets || []; return nets.find(n => n.ip === st.net) || nets[0] || null; };
async function showRemote(st) {
  remoteSt = st;
  remoteOn = remoteNotify.on = !!st.on;
  $('#remoteOn').checked = remoteOn;
  $('#remoteLan').checked = !!st.lan;
  $('#remoteKey').textContent = st.key || '';
  const box = $('#remoteInfo');
  box.hidden = !remoteOn;
  if (remoteOn && st.urls) {
    const link = (cmd) => st.urls[0].replace('/?k=', `/api/${cmd}?k=`);
    const nets = st.nets || [], net = remoteNet(st);
    let phone;
    if (!st.lan) phone = `<div class="rl sub">Tick “Allow phones and tablets on the same Wi-Fi” to control the player from a phone.</div>`;
    else if (!net) phone = `<div class="rl sub">This computer isn't on a network right now — connect it to Wi-Fi or a network cable.</div>`;
    else {
      phone = `<div class="rl rq-title"><b>Phone / tablet on the same Wi-Fi</b></div>
        <div class="rq-card${remoteBigQR ? ' big' : ''}">
          <button class="rq-qr" data-rq="size" title="${remoteBigQR ? 'Click for a smaller QR code' : 'Click for a bigger QR code'}">${await qrSvg(net.url)}</button>
          <div class="rq-side">
            <div class="rq-hint">Scan with the phone's camera</div>
            <code>${esc(net.url)}</code>
            ${nets.length > 1
              ? `<label class="rq-net">Network <select id="remoteNet">${nets.map(n => `<option value="${esc(n.ip)}"${n === net ? ' selected' : ''}>${esc(n.name)} — ${esc(n.ip)}</option>`).join('')}</select></label>`
              : `<div class="rq-net">Network: ${esc(net.name)} — ${esc(net.ip)}</div>`}
            <div class="rq-btns"><button data-rq="copy">Copy link</button><button data-rq="size">${remoteBigQR ? 'Smaller QR' : 'Bigger QR'}</button></div>
          </div>
        </div>`;
    }
    $('#remoteLinks').innerHTML =
      `<div class="rl"><b>Stream Deck on this PC</b> — use a web-request (Website / HTTP GET) action with:<code>${esc(link('take'))}</code><code>${esc(link('black'))}</code><code>${esc(link('picture'))}</code>
         <span class="sub">Replace <i>take</i> / <i>black</i> / <i>picture</i> with playpause, next, prev, stop, fade, auto, cut, fadeon, towindow, volup, voldown, mute, loop or shuffle —
         or screen?n=1 (Screen 1; n=0 = window), preview?d=next / preview?d=prev (move the preview), jump?s=-10 (10 seconds back), volume?v=80.</span></div>` + phone;
    pushRemoteState(true);
  }
  if (st.error) toast('Remote control: ' + st.error);
}
async function setRemote(opts) {
  const st = await api.remote.set(opts);
  await showRemote(st);
  if (opts.on !== undefined && opts.key === undefined && !opts.newKey) toast(st.on ? 'Remote control is on' : (st.error ? 'Remote control could not start' : 'Remote control is off'));
  return st;
}
$('#remoteOn').addEventListener('change', (e) => setRemote({ on: e.target.checked }));
$('#remoteLan').addEventListener('change', (e) => setRemote({ lan: e.target.checked, on: $('#remoteOn').checked }));
$('#remoteNewKey').onclick = async () => { await setRemote({ newKey: true, on: $('#remoteOn').checked }); toast('New remote key — scan the new QR code on each phone'); };
$('#remoteInfo').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-rq]'); if (!b) return;
  if (b.dataset.rq === 'size') {
    remoteBigQR = !remoteBigQR;
    // the bigger QR may reach below what can be seen: bring all of it into view
    Promise.resolve(showRemote(remoteSt)).then(() => { const c = $('#remoteLinks .rq-card'); if (c) c.scrollIntoView({ block: 'nearest' }); });
  }
  if (b.dataset.rq === 'copy') { const n = remoteNet(); if (n) { await api.remote.copy(n.url); toast('Link copied — paste it on the phone, or scan the QR code'); } }
});
$('#remoteInfo').addEventListener('change', (e) => { if (e.target.id === 'remoteNet') setRemote({ net: e.target.value }); });
// ---- your own remote key
const KEY_NOTE = '4 to 20 letters or numbers. Saving a new key stops all old links and QR codes (Stream Deck buttons too) — scan the new QR code on each phone.';
function keyEditing(on) {
  $('#remoteKeyView').hidden = on; $('#remoteKeyEditRow').hidden = !on;
  const note = $('#remoteKeyNote'); note.hidden = !on; note.textContent = KEY_NOTE; note.classList.remove('warn');
  if (on) { const i = $('#remoteKeyInput'); i.value = remoteSt?.key || ''; setTimeout(() => { i.focus(); i.select(); }, 30); }
}
async function saveKey() {
  const v = $('#remoteKeyInput').value.trim(), note = $('#remoteKeyNote');
  const bad = (msg) => { note.textContent = msg; note.classList.add('warn'); $('#remoteKeyInput').focus(); };
  if (!/^[A-Za-z0-9]{4,20}$/.test(v)) return bad('Use 4 to 20 letters or numbers (no spaces or other signs).');
  if (v === remoteSt?.key) { keyEditing(false); return; }
  const st = await setRemote({ key: v, on: $('#remoteOn').checked });
  if (st.keyError) return bad(st.keyError);
  keyEditing(false);
  toast('Remote key saved — scan the new QR code on each phone');
}
$('#remoteKeyEdit').onclick = () => keyEditing(true);
$('#remoteKeyCancel').onclick = () => keyEditing(false);
$('#remoteKeySave').onclick = saveKey;
$('#remoteKeyInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); saveKey(); }
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); keyEditing(false); }   // don't close Settings
});
(async () => { try { showRemote(await api.remote.get()); } catch {} })();

// ================= SETTINGS WINDOW (a real window you can move anywhere) =================
const settingsDialog = document.querySelector('#settingsModal .dialog');
let settingsWatch = null;
function syncSettingsTheme() {
  if (!settingsWin || settingsWin.closed) return;
  const box = settingsWin.document.getElementById('app');
  if (box) box.className = [...$('#app').classList].filter(c => c.startsWith('theme-')).join(' ') + ' settings-window';
}
function settingsClosed() {
  clearInterval(settingsWatch); settingsWatch = null;
  if (settingsDialog.ownerDocument !== document) $('#settingsModal').appendChild(document.adoptNode(settingsDialog));
  settingsWin = null;
}
// ---- Settings: each section folds open / closed with its arrow — one at a time, easier to read ----
// (the sections are made here from the headings, so the window's markup stays as it was)
(function foldSettings() {
  const body = settingsDialog.querySelector('.dlg-body');
  let inner = null;
  for (const el of [...body.children]) {
    if (el.tagName === 'H4') {
      const name = el.textContent.trim();
      const sec = document.createElement('section');
      sec.className = 'set-sec'; sec.dataset.sec = name;
      sec.innerHTML = `<button type="button" class="set-sec-head" aria-expanded="false" title="Show / hide ${esc(name)}"><span>${esc(name)}</span><i class="chev" aria-hidden="true">${svg('chev')}</i></button><div class="set-sec-body"></div>`;
      body.insertBefore(sec, el); el.remove();
      inner = sec.querySelector('.set-sec-body');
      continue;
    }
    if (inner) inner.appendChild(el);
  }
  body.addEventListener('click', (e) => {
    const h = e.target.closest('.set-sec-head'); if (!h) return;
    const sec = h.parentElement;
    openSetSec(sec.classList.contains('open') ? null : sec.dataset.sec);
  });
})();
// open one section (and close the others); null closes them all
function openSetSec(name) {
  let opened = null;
  settingsDialog.querySelectorAll('.set-sec').forEach(s => {
    const on = s.dataset.sec === name;
    s.classList.toggle('open', on);
    s.querySelector('.set-sec-head').setAttribute('aria-expanded', String(on));
    if (on) opened = s;
  });
  if (opened) setTimeout(() => opened.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
}
function openSettings(section = null) {
  refreshDevices(); refreshCacheInfo(); refreshYtInfo();
  if (settingsWin && !settingsWin.closed) { if (section) openSetSec(section); settingsWin.focus(); return; }
  openSetSec(section);                 // opens with every section folded (or the one asked for)
  const b = S.settingsBounds || {};
  const w = b.w || 580, h = b.h || Math.min(800, screen.availHeight - 40);
  const x = b.x ?? (window.screenX + Math.max(0, window.outerWidth - w - 30));
  const y = b.y ?? (window.screenY + 40);
  const win = window.open('', 'vpSettings', `width=${w},height=${h},left=${x},top=${y}`);
  if (!win) { openModal('#settingsModal'); return; }
  settingsWin = win;
  const d = win.document;
  d.open();
  d.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Settings — BK Video Player</title>
    <link rel="stylesheet" href="${new URL('styles.css', location.href).href}"></head>
    <body><div id="app" class="settings-window"></div></body></html>`);
  d.close();
  d.getElementById('app').appendChild(d.adoptNode(settingsDialog));
  syncSettingsTheme();
  win.addEventListener('keydown', (e) => { if (e.key === 'Escape') win.close(); });
  const remember = () => {
    try { S.settingsBounds = { x: win.screenX, y: win.screenY, w: win.outerWidth, h: win.outerHeight }; save(); } catch {}
  };
  win.addEventListener('resize', debounce(remember, 400));
  win.addEventListener('beforeunload', () => { remember(); settingsClosed(); });
  settingsWatch = setInterval(() => { if (win.closed) settingsClosed(); else remember(); }, 1500);
}
window.addEventListener('beforeunload', () => { if (settingsWin && !settingsWin.closed) settingsWin.close(); });

// ================= OS DRAG & DROP (folders / files) =================
let dragDepth = 0;
const isExternal = (e) => !drag && [...(e.dataTransfer?.types || [])].includes('Files');
const isLinkDrop = (e) => !drag && !isExternal(e) && [...(e.dataTransfer?.types || [])].some(t => t === 'text/uri-list' || t === 'text/plain');
window.addEventListener('dragenter', (e) => { if (isExternal(e)) { dragDepth++; $('#dropHint').classList.add('show'); } });
window.addEventListener('dragleave', (e) => { if (isExternal(e) && --dragDepth <= 0) { dragDepth = 0; $('#dropHint').classList.remove('show'); } });
window.addEventListener('dragover', (e) => { if (isExternal(e) || isLinkDrop(e)) e.preventDefault(); });
window.addEventListener('drop', async (e) => {
  if (isLinkDrop(e)) {
    const txt = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (ytLinksIn(txt).length) { e.preventDefault(); if (!$('#ytModal').hidden) ytAddLinks(txt); else openYT(txt); }
    // any other link would otherwise open in place of the app (text dropped into a box is still typed in)
    else if (!e.target.closest?.('input, textarea, [contenteditable]')) e.preventDefault();
    return;
  }
  if (!isExternal(e)) return;
  e.preventDefault(); dragDepth = 0; $('#dropHint').classList.remove('show');
  const paths = [...e.dataTransfer.files].map(f => api.pathForFile(f)).filter(Boolean);
  const { folders, tracks } = await api.classifyPaths(paths);
  if (folders.length) addFolders(folders);
  if (tracks.length) addToQueue(tracks);
});

// ================= STARTUP =================
const appReady = (async function init() {
  hydrateIcons();
  buildKeysTable();
  addKeyHints();
  const cfg = await api.getConfig();
  // what the built-in player can decode (HEVC needs hardware support)
  let hevc = false;
  try { hevc = document.createElement('video').canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"') === 'probably'; } catch {}
  try { ffmpegOk = !!(await api.media.setCaps({ hevc })).ffmpeg; } catch {}
  Object.assign(S.layout, cfg.layout || {});
  S.volume = cfg.volume ?? 80; S.muted = !!cfg.muted;
  S.fadeLen = cfg.fadeLen || 3; $('#fadeLen').value = String(S.fadeLen);
  S.expanded = new Set(cfg.expanded || []);
  S.favs = Array.isArray(cfg.favs) ? cfg.favs : []; favSet = new Set(S.favs.map(t => t.path));
  S.recent = Array.isArray(cfg.recent) ? cfg.recent : [];
  S.counts = cfg.counts && typeof cfg.counts === 'object' ? cfg.counts : {};
  S.resume = cfg.resume && typeof cfg.resume === 'object' ? cfg.resume : {};
  S.resumeLong = cfg.resumeLong !== false; $('#resumeLong').checked = S.resumeLong;
  S.show = {}; for (const [k, v] of Object.entries(cfg.show || {})) if (v === false) S.show[k] = false;
  S.uiZoom = cfg.uiZoom || 'auto';
  setTimeMode(cfg.timeMode || 'left');
  S.settingsBounds = cfg.settingsBounds || null;
  await computeAutoZoom(); applyZoom(false);
  setSpeed(cfg.speed || 1, false);
  applyShow();
  S.cueDeviceId = cfg.cueDeviceId || 'default';
  S.cueVolume = cfg.cueVolume ?? 80; applyCueVolume();
  S.globalShortcuts = cfg.globalShortcuts !== false; $('#globalKeys').checked = S.globalShortcuts;
  S.outputDeviceId = cfg.outputDeviceId || 'default';
  // video screen + pictures
  S.between = ['black', 'hold', 'logo'].includes(cfg.between) ? cfg.between : 'black'; $('#betweenSel').value = S.between;
  S.logo = cfg.logo || ''; showLogoName();
  S.fit = cfg.fit || 'contain'; $('#fitSel').value = S.fit;
  S.mouseMode = cfg.mouseMode === 'pass' ? 'pass' : 'lock'; $('#mouseMode').value = S.mouseMode;
  S.keepOnTop = !!cfg.keepOnTop; $('#keepOnTop').checked = S.keepOnTop;
  S.transition = cfg.transition === 'fade' ? 'fade' : 'cut'; S.fadeDur = FADE_TIMES.includes(cfg.fadeDur) ? cfg.fadeDur : 1;
  S.ftbLen = [0.5, 1, 2, 3].includes(cfg.ftbLen) ? cfg.ftbLen : 1; S.ftbSound = cfg.ftbSound !== false;
  $('#ftbLen').value = String(S.ftbLen); $('#ftbSound').checked = S.ftbSound;
  S.defPic = typeof cfg.defPic === 'string' ? cfg.defPic : ''; S.defPicFit = DEFPIC_SIZE[cfg.defPicFit] ? cfg.defPicFit : 'contain'; showDefPic();
  S.pictures = cfg.pictures !== false; $('#picturesChk').checked = S.pictures;
  S.imageSecs = cfg.imageSecs ?? 10; $('#imageSecs').value = String(S.imageSecs);
  S.imageFit = FIT_NAMES[cfg.imageFit] ? cfg.imageFit : 'contain'; $('#imgFitSel').value = S.imageFit;
  S.imageBg = BG_NAMES[cfg.imageBg] ? cfg.imageBg : 'black'; $('#imgBgSel').value = S.imageBg;
  S.logoFit = FIT_NAMES[cfg.logoFit] ? cfg.logoFit : 'contain'; $('#logoFitSel').value = S.logoFit;
  S.logoBg = BG_NAMES[cfg.logoBg] ? cfg.logoBg : 'black'; $('#logoBgSel').value = S.logoBg;
  showLogoName();
  S.prepareAhead = cfg.prepareAhead !== false; $('#prepareAhead').checked = S.prepareAhead;
  S.kindFilter = ['all', 'video', 'image'].includes(cfg.kindFilter) ? cfg.kindFilter : 'all';
  S.ytDir = cfg.ytDir || ''; S.ytQuality = ['720', '1080', 'best'].includes(cfg.ytQuality) ? cfg.ytQuality : '1080';
  S.ytLibrary = cfg.ytLibrary !== false; S.ytMeta = cfg.ytMeta && typeof cfg.ytMeta === 'object' ? cfg.ytMeta : {};
  S.ytChannels = Array.isArray(cfg.ytChannels) ? cfg.ytChannels.filter(c => c && liveLinkOf(c.url)).map(c => ({ url: liveLinkOf(c.url), name: String(c.name || '').slice(0, 80) })) : [];
  S.ytMode = ['stream', 'download', 'audio'].includes(cfg.ytMode) ? cfg.ytMode : 'stream'; S.ytWhere = cfg.ytWhere === 'next' ? 'next' : 'end';
  try { ytBase = await api.youtube.base(); } catch {}
  pv.muted = true;
  try { displaysList = await api.out.displays(); outStatus = await api.out.status(); } catch {}
  applyLayout();
  applyTheme(cfg.theme || 'studio');
  applyUI(cfg.ui || 'broadcast');
  setAuto(cfg.autoAdvance !== false);
  setClearEnd(!!cfg.clearEnd, false);
  setRemovePlayed(!!cfg.removePlayed, false);
  S.pgmMode = ['auto', 'video', 'frames'].includes(cfg.pgmMode) ? cfg.pgmMode : 'auto'; $('#pgmModeSel').value = S.pgmMode;
  updateImageSecsNote();
  setLoop(cfg.loopMode || 'off');
  setShuffle(!!cfg.shuffle);
  setSeamless(!!cfg.seamless);
  setTransition(S.transition, S.fadeDur);
  applyVolume();
  renderPlayOn();

  S.folders = (cfg.folders || []).map(f => ({ path: f.path, enabled: f.enabled !== false, tracks: [], tree: null, scanning: true }));
  renderFolders(); renderResults();
  S.folders.forEach(scan);
  syncWatchers();

  if (cfg.queue?.length) {
    const found = await api.tracksFromPaths(cfg.queue.filter(p => !String(p).startsWith('youtube:')));
    // rebuild the queue in order (files + YouTube items) with each entry's own start point / picture time
    const list = [];
    let fi = 0;
    for (const [k, p] of cfg.queue.entries()) {
      let t = null;
      if (String(p).startsWith('youtube:')) {
        const id = p.slice(8), m = S.ytMeta[id] || {}, lv = cfg.queueLive?.[k];
        t = ytTrack({ id, title: m.title, author: m.author, live: !!lv, ch: typeof lv === 'string' ? liveLinkOf(lv) : '' });
      }
      else if (found[fi] && found[fi].path === p) t = found[fi++];
      if (!t) continue;
      if (cfg.queueStarts?.[k]) t.startAt = cfg.queueStarts[k];
      if (cfg.queueDurs && cfg.queueDurs[k] !== null && cfg.queueDurs[k] !== undefined) t.imgDur = cfg.queueDurs[k];
      if (cfg.queueFits?.[k]) t.imgFit = cfg.queueFits[k];
      list.push(t);
    }
    S.queue = list;
    renderQueue(); prepareAhead(S.queue);
    const cur = cfg.current >= 0 ? S.queue.findIndex(t => t.path === cfg.queue[cfg.current]) : -1;
    // position 0 (e.g. it was stopped): let a long video's saved place apply instead of starting from 0:00
    if (cur >= 0) playIndex(cur, { autoplay: false, startAt: cfg.position || undefined });
  } else renderQueue();
  initDone = true;

  await refreshDevices();
  if (S.outputDeviceId !== 'default') await setOutput(S.outputDeviceId, false);
  if (S.cueDeviceId !== 'default') await setCueOutput(S.cueDeviceId, false);
  if (!ffmpegOk) toast('The video converter is missing — only MP4, MOV, WebM and MKV will play');
  if (S.globalShortcuts) api.shortcutsTaken().then((taken) => setTimeout(() => warnTakenKeys(taken), ffmpegOk ? 0 : 3000)).catch(() => {});
})();
window.addEventListener('beforeunload', () => { rememberPosition(); saveNow(); });   // save right away when closing
