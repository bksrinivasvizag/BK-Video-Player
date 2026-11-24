// BK Video Player — media helper (runs in the main process)
// Uses the bundled FFmpeg to read video details, make thumbnails and convert
// formats the built-in player can't play (AVI, WMV, FLV, MPEG, VOB, TS…) into MP4.
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const crypto = require('crypto');
const os = require('os');
const { spawn } = require('child_process');
const { pathToFileURL, fileURLToPath } = require('url');

function setLow(p, low) {
  try { if (p && p.pid) os.setPriority(p.pid, low ? os.constants.priority.PRIORITY_BELOW_NORMAL : os.constants.priority.PRIORITY_NORMAL); } catch {}
}
const BG_THREADS = String(Math.max(2, Math.floor((os.cpus() || []).length / 2) || 2));

let ffmpegPath = null;
try {
  ffmpegPath = require('ffmpeg-static');
  if (ffmpegPath) ffmpegPath = ffmpegPath.replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep);
  if (ffmpegPath && !fs.existsSync(ffmpegPath)) ffmpegPath = null;
} catch { ffmpegPath = null; }

// Played directly by the built-in (Chromium) player
const NATIVE_EXT = new Set(['.mp4', '.m4v', '.mov', '.webm', '.mkv', '.ogv']);
const PIC_EXT = new Set(['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.gif', '.bmp', '.avif', '.tif', '.tiff']);
// pictures Chromium can't show: they are served as a PNG copy (see pictureCopy and the bkpic: address in main.js)
const PIC_COPY_EXT = new Set(['.tif', '.tiff']);
const NATIVE_V = new Set(['h264', 'vp8', 'vp9', 'av1', 'theora']);
const NATIVE_A = new Set(['aac', 'mp3', 'opus', 'vorbis', 'flac']);

class Media {
  constructor(userDir, notify) {
    this.notify = notify;                       // (event) => send to the window
    this.cacheDir = path.join(userDir, 'converted');
    this.thumbDir = path.join(userDir, 'thumbs');
    this.infoFile = path.join(userDir, 'media-info.json');
    this.caps = { hevc: false };
    this.info = {};                             // key -> info
    this.pending = [];                          // probe jobs (newest first)
    this.probing = 0;
    this.waiters = new Map();                   // path -> [resolve]
    this.inFlight = new Set();                  // paths FFmpeg is reading right now
    this.jobs = new Map();                      // path -> conversion job
    this.convQueue = [];                        // background conversion order
    this.running = new Set();                   // running ffmpeg processes
    this.picJobs = new Map();                   // PNG copy path -> promise (TIFF pictures being copied)
    try { this.info = JSON.parse(fs.readFileSync(this.infoFile, 'utf8')); } catch { this.info = {}; }
    fs.mkdirSync(this.cacheDir, { recursive: true });
    fs.mkdirSync(this.thumbDir, { recursive: true });
    setTimeout(() => this.cleanup().catch(() => {}), 15000);
  }

  get available() { return !!ffmpegPath; }

  saveInfoSoon() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      const keys = Object.keys(this.info);
      if (keys.length > 20000) for (const k of keys.slice(0, keys.length - 20000)) delete this.info[k];
      fsp.writeFile(this.infoFile, JSON.stringify(this.info)).catch(() => {});
    }, 2000);
  }

  // Background work (thumbnails, converting ahead of time) runs at low priority so it never takes
  // the computer's power away from the video that is playing. A file you are waiting for runs normally.
  run(args, onErr, { low = true, job } = {}) {
    return new Promise((resolve) => {
      if (!ffmpegPath) return resolve({ code: -1, err: 'FFmpeg not found' });
      let err = '';
      const p = spawn(ffmpegPath, args, { windowsHide: true });
      if (low) setLow(p, true);
      if (job) job.proc = p;
      this.running.add(p);
      p.stderr.on('data', (d) => { const s = d.toString(); err += s; if (err.length > 200000) err = err.slice(-100000); onErr && onErr(s); });
      p.on('error', (e) => { this.running.delete(p); resolve({ code: -1, err: String(e) }); });
      p.on('close', (code) => { this.running.delete(p); resolve({ code, err }); });
    });
  }

  killAll() { for (const p of this.running) { try { p.kill(); } catch {} } }

  static parse(txt) {
    const info = { duration: 0, container: '', vcodec: '', vprofile: '', pix: '', acodec: '', width: 0, height: 0, interlaced: false };
    const m = txt.match(/Input #0, (\S+?), from/); if (m) info.container = m[1];
    const d = txt.match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/); if (d) info.duration = +d[1] * 3600 + +d[2] * 60 + +d[3];
    for (const line of txt.split(/\r?\n/)) {
      const s = line.match(/Stream #\d+:\d+.*?: (Video|Audio): (\w+)(.*)$/); if (!s) continue;
      if (s[1] === 'Video' && !info.vcodec && !/attached pic/.test(line)) {
        info.vcodec = s[2];
        const prof = s[3].match(/^ \(([^)]*)\)/); info.vprofile = prof ? prof[1] : '';
        const r = s[3].match(/, (\d{2,5})x(\d{2,5})/); if (r) { info.width = +r[1]; info.height = +r[2]; }
        const pf = s[3].match(/, ((?:yuv|yuvj|nv|p0|gray|rgb|bgr)\w*)/); info.pix = pf ? pf[1] : '';
        info.interlaced = /top first|bottom first|top coded first|bottom coded first/.test(line);
      }
      if (s[1] === 'Audio' && !info.acodec) info.acodec = s[2];
    }
    return info;
  }

  isNative(i) {
    if (!/mov|mp4|matroska|webm|ogg/.test(i.container)) return false;
    let okV = !i.vcodec || NATIVE_V.has(i.vcodec) || (i.vcodec === 'hevc' && this.caps.hevc);
    if (i.vcodec === 'h264' && (/High 10|4:2:2|4:4:4/.test(i.vprofile) || /10le|12le|422|444/.test(i.pix))) okV = false;
    const okA = !i.acodec || NATIVE_A.has(i.acodec);
    return okV && okA;
  }

  async keyFor(p) {
    const st = await fsp.stat(p);
    return p + '|' + st.size + '|' + Math.round(st.mtimeMs);
  }
  hash(s) { return crypto.createHash('sha1').update(s).digest('hex').slice(0, 24); }

  // ---------- details + thumbnail (queued, newest request first) ----------
  getInfo(p, urgent) {
    return new Promise((resolve) => {
      if (!this.waiters.has(p)) this.waiters.set(p, []);
      this.waiters.get(p).push(resolve);
      if (this.inFlight.has(p)) return;          // already being read: one FFmpeg run answers everyone waiting
      const at = this.pending.indexOf(p);
      if (at >= 0) this.pending.splice(at, 1);
      this.pending.unshift(p);
      if (urgent) this.probeOne(this.pending.shift());   // jump the line
      this.pump();
    });
  }
  pump() {
    while (this.probing < 2 && this.pending.length) this.probeOne(this.pending.shift());
  }
  async probeOne(p) {
    if (!p || this.inFlight.has(p)) return;
    this.probing++; this.inFlight.add(p);
    let out;
    try { out = await this.probe(p); } catch (e) { out = { error: 'missing', native: false }; }
    this.probing--; this.inFlight.delete(p);
    const ws = this.waiters.get(p) || []; this.waiters.delete(p);
    ws.forEach(r => r(out));
    this.pump();
  }
  async probe(p) {
    const key = await this.keyFor(p);
    const cached = this.info[key];
    if (PIC_EXT.has(path.extname(p).toLowerCase())) return this.probePic(p, key);
    if (cached && (cached.thumb === null || (cached.thumb && fs.existsSync(cached.thumbPath || '')))) {
      return { ...cached, native: cached.forceConvert ? false : (this.available ? this.isNative(cached) : NATIVE_EXT.has(path.extname(p).toLowerCase())) };
    }
    if (!this.available) {
      return { duration: 0, thumb: null, native: NATIVE_EXT.has(path.extname(p).toLowerCase()), noFfmpeg: true };
    }
    const r = await this.run(['-hide_banner', '-nostdin', '-i', p]);
    const i = Media.parse(r.err || '');
    // thumbnail
    let thumb = null, thumbPath = '';
    if (i.vcodec) {
      thumbPath = path.join(this.thumbDir, this.hash(key) + '.jpg');
      const at = i.duration ? Math.min(Math.max(i.duration * 0.12, 1), 90) : 1;
      const mk = (t) => this.run(['-hide_banner', '-nostdin', '-y', '-ss', String(t.toFixed(2)), '-i', p, '-an', '-frames:v', '1',
        '-vf', 'scale=320:-2', '-q:v', '5', thumbPath]);
      let t1 = await mk(at);
      if (t1.code !== 0 || !fs.existsSync(thumbPath)) t1 = await mk(0);
      if (fs.existsSync(thumbPath)) thumb = pathToFileURL(thumbPath).href + '?v=' + Date.now().toString(36);
    }
    const rec = { ...i, thumb, thumbPath };
    this.info[key] = rec; this.saveInfoSoon();
    return { ...rec, native: this.isNative(i) };
  }

  // pictures: size + a small thumbnail (the picture itself is shown as it is)
  async probePic(p, key) {
    const cached = this.info[key];
    if (cached && cached.kind === 'image' && (!cached.thumbPath || fs.existsSync(cached.thumbPath))) return { ...cached, native: true };
    const own = PIC_COPY_EXT.has(path.extname(p).toLowerCase()) ? null : pathToFileURL(p).href;   // a TIFF can't be its own thumbnail
    if (!this.available) return { kind: 'image', duration: 0, thumb: own, native: true };
    const thumbPath = path.join(this.thumbDir, this.hash(key) + '.jpg');
    const r = await this.run(['-hide_banner', '-nostdin', '-y', '-i', p, '-frames:v', '1', '-vf', 'scale=320:-2', '-q:v', '5', thumbPath]);
    const i = Media.parse(r.err || '');
    const ok = fs.existsSync(thumbPath);
    const rec = { kind: 'image', duration: 0, width: i.width, height: i.height, thumb: ok ? pathToFileURL(thumbPath).href + '?v=' + Date.now().toString(36) : own, thumbPath: ok ? thumbPath : '' };
    this.info[key] = rec; this.saveInfoSoon();
    return { ...rec, native: true };
  }

  // ---------- make a file playable ----------
  // returns { state: 'native' | 'ready' | 'queued' | 'converting' | 'failed', url, progress }
  async prepare(p, { urgent = false, force = false } = {}) {
    let inf;
    try { inf = await this.getInfo(p, urgent); } catch { inf = { error: 'missing' }; }
    if (inf.error === 'missing') return { path: p, state: 'failed', error: 'File not found' };
    if (force) {
      try { const key = await this.keyFor(p); if (this.info[key]) { this.info[key].forceConvert = true; this.saveInfoSoon(); } } catch {}
    }
    if (inf.native && !force) return { path: p, state: 'native', url: pathToFileURL(p).href };
    if (!this.available) return { path: p, state: 'failed', error: 'The converter (FFmpeg) is missing' };
    const key = await this.keyFor(p);
    const out = path.join(this.cacheDir, this.hash(key) + '.mp4');
    if (fs.existsSync(out)) {
      fsp.utimes(out, new Date(), new Date()).catch(() => {});
      return { path: p, state: 'ready', url: pathToFileURL(out).href };
    }
    let job = this.jobs.get(p);
    if (!job) {
      job = { path: p, out, inf, state: 'queued', progress: 0, urgent };
      this.jobs.set(p, job);
      if (urgent) this.startJob(job); else { this.convQueue.push(job); this.pumpConv(); }
    } else if (urgent && job.state === 'queued') {
      this.convQueue = this.convQueue.filter(j => j !== job);
      job.urgent = true; this.startJob(job);
    } else if (urgent && !job.urgent) {
      job.urgent = true; setLow(job.proc, false);        // now someone is waiting for it → full speed
    }
    return { path: p, state: job.state, progress: job.progress };
  }
  pumpConv() {
    const busy = [...this.jobs.values()].some(j => j.state === 'converting' && !j.urgent);
    if (busy) return;
    const next = this.convQueue.shift();
    if (next) this.startJob(next);
  }
  convertArgs(job, full) {
    const i = job.inf, v = i.vcodec, a = i.acodec;
    const vcopy = !full && (v === 'h264' || v === 'vp9' || v === 'av1') && !(v === 'h264' && (/High 10|4:2:2|4:4:4/.test(i.vprofile) || /10le|12le|422|444/.test(i.pix)));
    const acopy = !full && ['aac', 'mp3', 'opus', 'flac'].includes(a);
    const args = ['-hide_banner', '-nostdin', '-y'];
    if (/avi/.test(i.container)) args.push('-fflags', '+genpts');
    args.push('-i', job.path, '-map', '0:v:0?', '-map', '0:a:0?', '-sn', '-dn', '-map_metadata', '-1');
    if (vcopy) args.push('-c:v', 'copy');
    else {
      const vf = (i.interlaced ? 'yadif=0:-1:0,' : '') + 'scale=trunc(iw/2)*2:trunc(ih/2)*2';
      args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-vf', vf);
      if (!job.urgent) args.push('-threads', BG_THREADS);    // leave half the computer for the video that is playing
    }
    if (a) { if (acopy) args.push('-c:a', 'copy'); else args.push('-c:a', 'aac', '-b:a', '192k'); }
    args.push('-movflags', '+faststart', '-f', 'mp4', job.out + '.part');
    return args;
  }
  async startJob(job) {
    job.state = 'converting'; job.progress = 0;
    this.emit(job);
    const dur = job.inf.duration || 0;
    let last = 0;
    const onErr = (s) => {
      const m = s.match(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g);
      if (!m || !dur) return;
      const t = m[m.length - 1].match(/(\d+):(\d+):(\d+(?:\.\d+)?)/);
      job.progress = Math.min(99, Math.round((+t[1] * 3600 + +t[2] * 60 + +t[3]) / dur * 100));
      if (Date.now() - last > 500) { last = Date.now(); this.emit(job); }
    };
    let r = await this.run(this.convertArgs(job, false), onErr, { low: !job.urgent, job });
    if (r.code !== 0 && !job.cancelled) {
      job.progress = 0;
      r = await this.run(this.convertArgs(job, true), onErr, { low: !job.urgent, job });   // copying failed → full conversion
    }
    if (r.code === 0 && fs.existsSync(job.out + '.part')) {
      try { await fsp.rename(job.out + '.part', job.out); } catch {}
    }
    if (fs.existsSync(job.out)) { job.state = 'ready'; job.progress = 100; job.url = pathToFileURL(job.out).href; }
    else { job.state = 'failed'; job.error = 'Could not convert this file'; fsp.unlink(job.out + '.part').catch(() => {}); }
    this.emit(job);
    this.jobs.delete(job.path);
    this.pumpConv();
  }
  emit(job) {
    this.notify({ path: job.path, state: job.state, progress: job.progress, url: job.url, error: job.error });
  }

  // ---------- pictures Chromium can't show (TIFF): a PNG copy, made once and kept with the converted videos ----------
  async pictureCopy(p) {
    if (!ffmpegPath || !PIC_COPY_EXT.has(path.extname(p).toLowerCase())) return null;
    const key = await this.keyFor(p);
    const out = path.join(this.cacheDir, this.hash(key) + '.png');
    if (fs.existsSync(out)) { fsp.utimes(out, new Date(), new Date()).catch(() => {}); return out; }
    if (this.picJobs.has(out)) return this.picJobs.get(out);       // the same picture asked for twice (preview + screen)
    const job = (async () => {
      const part = out + '.part';
      const r = await this.run(['-hide_banner', '-nostdin', '-y', '-i', p, '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', part], null, { low: false });
      if (r.code === 0 && fs.existsSync(part)) { try { await fsp.rename(part, out); } catch {} }
      else fsp.unlink(part).catch(() => {});
      return fs.existsSync(out) ? out : null;
    })();
    this.picJobs.set(out, job);
    try { return await job; } finally { this.picJobs.delete(out); }
  }

  // ---------- converted copies on disk ----------
  async cacheSize() {
    let total = 0, files = 0;
    for (const f of await fsp.readdir(this.cacheDir).catch(() => [])) {
      try { const st = await fsp.stat(path.join(this.cacheDir, f)); total += st.size; files++; } catch {}
    }
    return { bytes: total, files };
  }
  // keepUrls: file:// addresses of copies in use (the one on screen) — those stay
  async clearCache(keepUrls = []) {
    const active = new Set([...this.jobs.values()].map(j => path.basename(j.out)));
    for (const o of this.picJobs.keys()) active.add(path.basename(o));
    for (const u of keepUrls) {
      try {
        const f = fileURLToPath(String(u).split('?')[0]);
        if (path.dirname(path.resolve(f)) === path.resolve(this.cacheDir)) active.add(path.basename(f));
      } catch {}
    }
    for (const f of await fsp.readdir(this.cacheDir).catch(() => [])) {
      if (active.has(f) || active.has(f.replace(/\.part$/, ''))) continue;
      await fsp.unlink(path.join(this.cacheDir, f)).catch(() => {});   // a file that is playing right now stays
    }
    for (const k of Object.keys(this.info)) delete this.info[k].forceConvert;
    return this.cacheSize();
  }
  // copies not used for 30 days are removed, and the folder is kept under 40 GB
  async cleanup() {
    const list = [];
    for (const f of await fsp.readdir(this.cacheDir).catch(() => [])) {
      const full = path.join(this.cacheDir, f);
      try {
        const st = await fsp.stat(full);
        if (f.endsWith('.part') && Date.now() - st.mtimeMs > 6 * 3600e3) { await fsp.unlink(full); continue; }
        list.push({ full, size: st.size, t: st.mtimeMs });
      } catch {}
    }
    const old = Date.now() - 30 * 86400e3;
    let total = 0;
    for (const x of list) { if (x.t < old) await fsp.unlink(x.full).catch(() => {}); else total += x.size; }
    const keep = list.filter(x => x.t >= old).sort((a, b) => a.t - b.t);
    while (total > 40 * 1024 ** 3 && keep.length) { const x = keep.shift(); total -= x.size; await fsp.unlink(x.full).catch(() => {}); }
  }
}

module.exports = { Media, NATIVE_EXT, PIC_COPY_EXT, getFfmpegPath: () => ffmpegPath };
