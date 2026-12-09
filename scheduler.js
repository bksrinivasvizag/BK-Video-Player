// BK Video Player — Scheduler: videos, pictures and YouTube (also a channel's live stream) that play at set times
// (every day, today only, on a date, or on selected weekdays), at one or more times a day, on the video screen.
// Same rules as BK Audio Player. This file (main process) keeps the schedules and decides when one is due; the
// window plays it (renderer: schedulePlay). Times are this computer's clock. A schedule fires once per time; a time
// missed while the app was closed or the computer was asleep is not played late (only within 2 minutes).
//
// Videos on a network drive (NAS, \\server\share, a mapped drive) or a USB drive are copied to this computer
// (Videos › BK Video Player › Scheduled) when a schedule is saved, so they play even when the NAS is off or the
// pendrive is out at that time. A schedule video is then { path: the copy, from: where it came from }. A drive
// that can't be reached: tried again every minute. Copies no schedule uses any more are removed (only copies
// made here; other files in that folder are kept).
//
// End times ("until", e.g. a YouTube live 07:00 – 08:30): ends[start] = 'HH:MM'. At it the scheduled videos stop
// (then what "after" says); the app opened between the start and the end still plays it (late). An end at or
// before its start is the next day (23:00 – 01:00). A video may be a YouTube channel's live page (…/live): it plays
// what the channel streams live at that time, and such a schedule needs an end for every time.
const crypto = require('crypto');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { execFile } = require('child_process');

const GRACE_MS = 2 * 60000;
const YT_WATCH = /^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/)([\w-]{11})/i;   // (as main.js)
const YT_LIVE_PAGE = /^https?:\/\/(?:www\.|m\.)?youtube\.com\/((?:@[\w.-]+|channel\/[\w-]+|c\/[\w.-]+|user\/[\w.-]+))\/live\/?(?:[?#].*)?$/i;   // (as main.js)
const isYtLink = (p) => YT_WATCH.test(p) || YT_LIVE_PAGE.test(p);
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const firstTime = (it) => [...(it.times || [])].sort()[0] || '99:99';
const byTime = (a, b) => firstTime(a).localeCompare(firstTime(b)) || String(a.name || '').localeCompare(String(b.name || ''), undefined, { numeric: true });
function isInside(child, parent) {
  if (!child || !parent) return false;
  const r = path.relative(path.resolve(parent), path.resolve(child));
  return r === '' || (!!r && !r.startsWith('..') && !path.isAbsolute(r));
}
function withTimeout(p, ms, fallback) { return Promise.race([p, new Promise(r => setTimeout(() => r(fallback), ms))]); }

// ---- network / USB drives: their videos are copied to this computer ----
// Windows: \\server\share paths, and drive letters that are network (mapped) or removable (pendrives, card
// readers) — asked from Windows now and then. Mac: other volumes under /Volumes. Linux: /media, /mnt, /run/media.
let driveTypes = new Map(), drivesAt = 0, drivesAsking = null;
function refreshDrives() {
  if (process.platform !== 'win32') return Promise.resolve();
  if (drivesAsking) return drivesAsking;
  const cmd = "[System.IO.DriveInfo]::GetDrives() | ForEach-Object { $_.Name.Substring(0,1) + '|' + $_.DriveType }";
  drivesAsking = new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { windowsHide: true, timeout: 15000 }, (err, out) => {
      if (!err) {
        const m = new Map();
        for (const line of String(out).split(/\r?\n/)) { const [l, t] = line.trim().split('|'); if (l && t) m.set(l.toUpperCase(), t); }
        if (m.size) { driveTypes = m; drivesAt = Date.now(); }
      }
      resolve();
    });
  }).finally(() => { drivesAsking = null; });
  return drivesAsking;
}
function isRemote(p) {
  if (!p || isYtLink(p) || !path.isAbsolute(p)) return false;
  if (process.platform === 'win32') {
    if (/^\\\\/.test(p)) return true;                                   // \\server\share
    const t = driveTypes.get(p[0].toUpperCase());
    return t === 'Network' || t === 'Removable';
  }
  if (process.platform === 'darwin') {
    const m = /^\/Volumes\/([^/]+)/.exec(p); if (!m) return false;
    try { return fs.realpathSync('/Volumes/' + m[1]) !== '/'; } catch { return true; }   // the boot disk is a link to /
  }
  return /^\/(media|mnt|run\/media)\//.test(p);
}

class Scheduler {
  // opts: cfg { get, set, saveNow }, notify(event) → the window, folder (the copies), log, now (tests), tickMs
  constructor(opts) {
    this.cfg = opts.cfg; this.notify = opts.notify || (() => {});
    this.log = opts.log || (() => {});
    this.now = opts.now || (() => new Date());
    this.tickMs = opts.tickMs || 5000;
    this.folder = opts.folder || null;
    this.isRemote = opts.isRemote || isRemote;
    this.timer = null;
    this.syncing = null; this.syncAgain = false; this.lastSync = 0; this.announce = false;
    this.soon = []; this.soonSig = '';
  }
  items() { return this.cfg.get('schedules', []); }
  // the end of the time t (a start) on day — or null: no end time (the videos play to their end)
  endOf(it, t, day) {
    const e = it.ends && it.ends[t];
    if (!e || !TIME_RE.test(e)) return null;
    const [h, m] = t.split(':').map(Number), [eh, em] = e.split(':').map(Number);
    const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
    const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), eh, em);
    if (end <= start) end.setDate(end.getDate() + 1);
    return end;
  }
  // how late a time may still start: 2 minutes, or with an end time until 30 s before its end
  lateLimit(it, t, at) { const end = this.endOf(it, t, at); return end ? Math.max(GRACE_MS, end - at - 30000) : GRACE_MS; }
  on() { return this.cfg.get('schedulerOn', true) !== false; }
  start() {
    refreshDrives().then(() => this.syncCopies().catch(() => {}));
    this.tick(); this.timer = setInterval(() => this.tick(), this.tickMs);
  }
  stop() { clearInterval(this.timer); }
  changed() { this.refreshSoon(); this.notify({ kind: 'changed' }); }
  toast(msg) { this.notify({ kind: 'toast', msg }); }
  // what plays within the next hour: shown above the queue (amber), with the time and the videos
  upcoming(within = 3600000, now = this.now()) {
    if (!this.on()) return [];
    const out = [];
    for (const it of this.items()) {
      if (!it.enabled) continue;
      const videos = (it.videos || []).map(s => s.name || String(s.path || '').split(/[\\/]/).pop().replace(/\.[^.]+$/, ''));
      for (let d = 0; d < 2; d++) {          // today, and tomorrow just after midnight
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
        if (!this.dayMatches(it, day)) continue;
        for (const t of it.times || []) {
          const [h, m] = t.split(':').map(Number);
          const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
          const end = this.endOf(it, t, day);
          if (at - now > within || now - at >= this.lateLimit(it, t, at) || (it.fired || []).includes(`${ymd(at)} ${t}`)) continue;
          out.push({ id: it.id, name: it.name || '', time: t, ...(end ? { until: hm(end) } : {}), date: ymd(at), at: at.getTime(), mins: Math.max(0, Math.ceil((at - now) / 60000)),
            videos: videos.slice(0, 20), count: videos.length, after: it.after || 'resume' });
        }
      }
    }
    return out.sort((a, b) => a.at - b.at);
  }
  // the window sees it; it changes as time goes by (checked with each tick)
  refreshSoon() {
    const soon = this.upcoming();
    const sig = JSON.stringify(soon);
    if (sig === this.soonSig) return;
    this.soonSig = sig; this.soon = soon;
    this.notify({ kind: 'soon', soon });
  }
  save(list) { this.cfg.set({ schedules: list }); this.changed(); }

  dayMatches(it, d) {
    if (it.repeat === 'daily') return true;
    if (it.repeat === 'date') return it.date === ymd(d);
    if (it.repeat === 'days') return Array.isArray(it.days) && it.days.includes(d.getDay());
    return false;
  }
  // every few seconds: is a time due now?
  tick() {
    if (this.on()) this.fireDue();
    this.refreshSoon();
    // videos still waiting to be copied (the drive couldn't be reached when the schedule was saved): every minute
    if (Date.now() - this.lastSync > 60000 && this.waitingCopies()) refreshDrives().then(() => this.syncCopies().catch(() => {}));
    if (Date.now() - drivesAt > 5 * 60000) refreshDrives();
  }
  fireDue() {
    const now = this.now();
    for (const it of this.items()) {
      if (!it.enabled || !this.dayMatches(it, now)) continue;
      for (const t of it.times || []) {
        const [h, m] = t.split(':').map(Number);
        const due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
        const late = now - due;
        // with an end time: still played late, until the end (the app opened during a live stream's time)
        if (late < 0 || late > this.lateLimit(it, t, due)) continue;
        const key = `${ymd(now)} ${t}`;
        if ((it.fired || []).includes(key)) continue;
        this.markFired(it.id, key);
        const end = this.endOf(it, t, now);
        this.log(`scheduler: “${it.name || 'schedule'}” due at ${t}${end ? ` until ${hm(end)}` : ''}${late > GRACE_MS ? ` (${Math.round(late / 60000)} min late)` : ''}`);
        this.fire(it, t, end ? end.getTime() : 0);
      }
    }
  }
  // the window plays it: videos copied from a network / USB drive play from the copy (a copy that is gone: from where
  // it came from). endAt (ms, optional): the scheduled videos stop then
  fire(it, label, endAt = 0) {
    const paths = (it.videos || []).map(s => (s.from && !this.exists(s.path) ? s.from : s.path));
    this.notify({ kind: 'fire', item: { id: it.id, name: it.name || '', after: it.after || 'resume' }, paths, label, endAt });
  }
  markFired(id, key) {
    const list = this.items().map(x => (x.id === id ? { ...x, fired: [...(x.fired || []), key].slice(-20) } : x));
    this.cfg.set({ schedules: list }); this.cfg.saveNow();      // written at once: never twice after a restart
  }
  // the next time a schedule plays (within 8 days), or null
  nextRun(it, from = this.now()) {
    if (!it.enabled || !(it.times || []).length) return null;
    for (let d = 0; d < 8; d++) {
      const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + d);
      if (!this.dayMatches(it, day)) continue;
      const times = [...it.times].sort();
      for (const t of times) {
        const [h, m] = t.split(':').map(Number);
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
        if (at > from || (from - at < this.lateLimit(it, t, at) && !(it.fired || []).includes(`${ymd(at)} ${t}`))) return at;
      }
    }
    return null;
  }
  describe(it) {
    const when = it.repeat === 'daily' ? 'every day' : it.repeat === 'date' ? (it.date === ymd(this.now()) ? 'today only' : `on ${it.date}`)
      : (it.days || []).length === 7 ? 'every day' : (it.days || []).slice().sort().map(d => DAY_NAMES[d]).join(' ');
    return `${(it.times || []).slice().sort().map(t => (it.ends && it.ends[t] ? `${t}–${it.ends[t]}` : t)).join(' · ')} — ${when}`;
  }
  list() {
    const now = this.now();
    return {
      ok: true, on: this.on(), now: hm(now), today: ymd(now), day: now.getDay(),
      folder: this.folder, copies: this.copyInfo(), waiting: this.waitingCopies(),
      items: this.items().map(it => {
        const n = this.nextRun(it, now);
        const done = it.repeat === 'date' && it.date < ymd(now);
        const videos = (it.videos || []).map(s => ({ ...s, where: this.videoWhere(s) }));
        return { ...it, videos, fired: undefined, summary: this.describe(it), next: n ? { date: ymd(n), time: hm(n), today: ymd(n) === ymd(now) } : null, done };
      }).sort(byTime),            // arranged by time of day: the earliest time first (then the name)
    };
  }

  // ---- videos from a network / USB drive: copied to this computer ----
  needsCopy(p) { return !!this.folder && !!p && !isYtLink(p) && path.isAbsolute(p) && this.isRemote(p); }
  exists(p) { try { return fs.statSync(p).isFile(); } catch { return false; } }
  // where a schedule video plays from: 'here' (on this computer), 'wait' (to be copied here), 'yt' (YouTube:
  // needs the internet), 'gone' (not found)
  videoWhere(s) {
    if (isYtLink(s.path)) return 'yt';              // (a video, or a channel's live page)
    if (this.needsCopy(s.path)) return 'wait';
    if (this.exists(s.path)) return 'here';
    return s.from && this.needsCopy(s.from) ? 'wait' : 'gone';
  }
  // for the editor: is each of these videos on a network / USB drive (copied when saved)?
  async whereOf(paths) {
    await refreshDrives();
    return (paths || []).map(p => (isYtLink(p) ? 'yt' : this.needsCopy(p) ? 'remote' : 'here'));
  }
  // the video to copy for this schedule video, or null
  copySource(s) {
    if (this.needsCopy(s.path)) return s.path;
    if (s.from && this.needsCopy(s.from) && !this.exists(s.path)) return s.from;      // its copy was deleted
    return null;
  }
  waitingCopies() {
    if (!this.folder) return 0;
    const src = new Set();
    for (const it of this.items()) for (const s of it.videos || []) { const c = this.copySource(s); if (c) src.add(c); }
    return src.size;
  }
  copyInfo() {
    const copies = this.cfg.get('schedCopies', {});
    let count = 0, bytes = 0;
    for (const f of Object.keys(copies)) { try { bytes += fs.statSync(f).size; count++; } catch {} }
    return { count, bytes };
  }
  async reachable(src) { return withTimeout(fsp.stat(src).then(st => st.isFile(), () => false), 10000, false); }
  async copyIn(src) {
    const ext = path.extname(src), stem = path.basename(src, ext);
    let to = path.join(this.folder, stem + ext);
    for (let n = 2; fs.existsSync(to); n++) to = path.join(this.folder, `${stem} (${n})${ext}`);
    const part = path.join(this.folder, `.${path.basename(to)}.copying`);
    try { await fsp.copyFile(src, part); await fsp.rename(part, to); }
    catch (e) { await fsp.unlink(part).catch(() => {}); throw e; }
    return to;
  }
  // one at a time; asked again while running: runs once more at the end
  syncCopies(announce = false) {
    if (!this.folder) return Promise.resolve(null);
    if (announce) this.announce = true;
    if (this.syncing) { this.syncAgain = true; return this.syncing; }
    this.syncing = (async () => {
      let r;
      do { this.syncAgain = false; r = await this.doSync(); } while (this.syncAgain);
      return r;
    })().finally(() => { this.syncing = null; });
    return this.syncing;
  }
  async doSync() {
    this.lastSync = Date.now();
    const copies = { ...this.cfg.get('schedCopies', {}) };
    const bySrc = new Map(Object.entries(copies).filter(([l]) => this.exists(l)).map(([l, s]) => [s, l]));
    const sources = new Set();
    for (const it of this.items()) for (const s of it.videos || []) { const c = this.copySource(s); if (c) sources.add(c); }
    if (sources.size) await fsp.mkdir(this.folder, { recursive: true }).catch(() => {});
    let copied = 0, waiting = 0, failed = 0;
    for (const src of sources) {
      let local = bySrc.get(src);
      if (!local) {
        if (!(await this.reachable(src))) { waiting++; continue; }
        try {
          local = await this.copyIn(src);
          copies[local] = src; bySrc.set(src, local); copied++;
          this.cfg.set({ schedCopies: { ...this.cfg.get('schedCopies', {}), [local]: src } });
          this.log(`scheduler: copied ${src} → ${local}`);
        } catch (e) { failed++; this.log(`scheduler: could not copy ${src}: ${e.message}`); continue; }
      }
      // every schedule with this video plays the copy from now on
      const list = this.items().map(it => ({ ...it, videos: (it.videos || []).map(s => (this.copySource(s) === src ? { ...s, path: local, from: src } : s)) }));
      this.cfg.set({ schedules: list });
    }
    // copies no schedule uses any more
    const used = new Set();
    for (const it of this.items()) for (const s of it.videos || []) used.add(s.path);
    const keep = {};
    let removed = 0;
    for (const [local, src] of Object.entries(this.cfg.get('schedCopies', {}))) {
      if (used.has(local) || !isInside(local, this.folder)) { keep[local] = src; continue; }
      await fsp.unlink(local).catch(() => {}); removed++;
    }
    if (removed || Object.keys(keep).length !== Object.keys(this.cfg.get('schedCopies', {})).length) this.cfg.set({ schedCopies: keep });
    const announce = this.announce; this.announce = false;
    if (copied || removed) this.changed();
    if (copied) this.toast(`Scheduler: ${copied === 1 ? '1 video' : copied + ' videos'} copied to this computer (${path.basename(this.folder)}) — ${copied === 1 ? 'it plays' : 'they play'} even when the network or USB drive is not there`);
    if (announce && (waiting || failed)) this.toast(`Scheduler: ${waiting + failed === 1 ? '1 video' : waiting + failed + ' videos'} could not be copied to this computer yet — is the drive connected? Trying again every minute`);
    return { copied, waiting, failed, removed };
  }
  // ---- changes from the Scheduler window ----
  check(x) {
    const name = String(x.name || '').trim().slice(0, 80);
    const videos = (Array.isArray(x.videos) ? x.videos : []).slice(0, 200)
      .map(s => {
        const o = { path: String((s && s.path) || '').slice(0, 2000), name: String((s && s.name) || '').slice(0, 200) };
        // a copy remembers where it came from (only a network / USB place)
        const from = String((s && s.from) || '').slice(0, 2000);
        if (from && this.needsCopy(from) && this.folder && isInside(o.path, this.folder)) o.from = from;
        return o;
      }).filter(s => s.path);
    if (!videos.length) return { error: 'Add at least one video' };
    const times = [...new Set((Array.isArray(x.times) ? x.times : []).map(String).filter(t => TIME_RE.test(t)))].sort();
    if (!times.length) return { error: 'Add at least one time' };
    const repeat = ['daily', 'date', 'days'].includes(x.repeat) ? x.repeat : 'daily';
    let date = '', days = [];
    if (repeat === 'date') { date = String(x.date || ''); if (!DATE_RE.test(date)) return { error: 'Choose the date' }; }
    if (repeat === 'days') { days = [...new Set((Array.isArray(x.days) ? x.days : []).map(Number).filter(d => d >= 0 && d <= 6))].sort(); if (!days.length) return { error: 'Choose at least one day' }; }
    const after = ['resume', 'next', 'stop'].includes(x.after) ? x.after : 'resume';
    // end times, one for a start time (optional): never the same as its start; ends of times that are gone are dropped
    const ends = {};
    for (const [t, e] of Object.entries(x.ends && typeof x.ends === 'object' ? x.ends : {})) {
      if (!times.includes(t) || !e) continue;
      if (!TIME_RE.test(String(e))) return { error: `Choose the end time for ${t}` };
      if (e === t) return { error: `The end time for ${t} is the same as its start` };
      ends[t] = String(e);
    }
    // a channel's live page plays as long as it is live: it needs an end time
    if (videos.some(s => YT_LIVE_PAGE.test(s.path)) && times.some(t => !ends[t])) return { error: 'A YouTube live needs an end time for every start time (“until”)' };
    return { item: { name, videos, times, ...(Object.keys(ends).length ? { ends } : {}), repeat, date, days, after, enabled: x.enabled !== false } };
  }
  async upsert(x) {
    await refreshDrives();
    const c = this.check(x || {});
    if (c.error) return { ok: false, error: c.error };
    const list = this.items().slice();
    const i = x.id ? list.findIndex(s => s.id === x.id) : -1;
    const id = i >= 0 ? list[i].id : 's' + crypto.randomBytes(4).toString('hex');
    const item = { id, ...c.item, fired: i >= 0 ? (list[i].fired || []) : [] };
    if (i >= 0) list[i] = item; else list.push(item);
    this.save(list);
    const n = this.nextRun(item);
    const toCopy = item.videos.filter(s => this.copySource(s)).length;
    this.syncCopies(true).catch(() => {});        // network / USB videos → this computer; unused copies go
    return { ok: true, id, msg: `Saved “${item.name || 'schedule'}”` + (n ? ` — next: ${ymd(n) === ymd(this.now()) ? 'today' : ymd(n)} ${hm(n)}` : '') +
      (toCopy ? ` · copying ${toCopy === 1 ? '1 video' : toCopy + ' videos'} to this computer` : '') };
  }
  remove(id) {
    const list = this.items(); const it = list.find(s => s.id === id);
    if (!it) return { ok: false, error: 'That schedule was not found' };
    this.save(list.filter(s => s.id !== id));
    this.syncCopies().catch(() => {});            // its copies are removed when no other schedule uses them
    return { ok: true, msg: `Deleted “${it.name || 'schedule'}”` };
  }
  setEnabled(id, on) {
    const list = this.items().map(s => (s.id === id ? { ...s, enabled: !!on } : s));
    if (!list.some(s => s.id === id)) return { ok: false, error: 'That schedule was not found' };
    this.save(list); return { ok: true };
  }
  setOn(on) { this.cfg.set({ schedulerOn: !!on }); this.changed(); return { ok: true, msg: on ? 'Scheduler on' : 'Scheduler off — no schedule plays until it is on again' }; }
  runNow(id) {
    const it = this.items().find(s => s.id === id);
    if (!it) return { ok: false, error: 'That schedule was not found' };
    // played now, to try it: until the end of the time it is in now (if it has one), else as long as its first time
    // with an end lasts
    const now = this.now();
    let endAt = 0;
    for (const t of it.times || []) {
      for (const d of [0, -1]) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
        const [h, m] = t.split(':').map(Number);
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m), end = this.endOf(it, t, day);
        if (end && at <= now && now < end) endAt = end.getTime();
      }
    }
    if (!endAt && it.ends) {
      const t = (it.times || []).find(x => it.ends[x]);
      const end = t && this.endOf(it, t, now);
      if (end) { const [h, m] = t.split(':').map(Number); endAt = now.getTime() + (end - new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m)); }
    }
    this.fire(it, hm(now), endAt);
    return { ok: true };
  }
}

module.exports = { Scheduler, ymd, hm, isInside, isRemote, refreshDrives };
