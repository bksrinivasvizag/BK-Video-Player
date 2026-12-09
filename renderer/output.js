/* BK Video Player — the video screen (a window, or full screen on Screen 1 / 2 / …)
   Every video or picture is its own layer. A new layer is only shown once its first
   picture is ready, and the next item can be loaded in advance, so going to the next
   item (or looping) happens without a black gap when "Seamless" is on. */
'use strict';
const $ = (s) => document.querySelector(s);
const stage = $('#stage'), cover = $('#cover'), logo = $('#logo'), blackout = $('#blackout'), defpic = $('#defpic'), defpicImg = $('#defpicImg');
let settings = { between: 'black', logo: '', fit: 'contain', mouseMode: 'lock', transition: 'cut', fadeDur: 1, ytBase: '', imageFit: 'contain', imageBg: 'black', logoFit: 'contain', logoBg: 'black' };
let mode = 'window';
let vol = 1, rate = 1, sinkId = '', seamless = false;
let cur = null;       // layer on screen
let pending = null;   // layer that will replace it as soon as it is ready
let pre = null;       // next item, loaded in advance (Seamless)
const ev = (type, extra) => out.event({ type, ...extra });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// YouTube layers are controlled by messages to the player page
const kindOf = (k) => (k === 'image' || k === 'youtube' ? k : 'video');
function ytCmd(L, cmd, extra) { try { L.el.contentWindow.postMessage(Object.assign({ bkytCmd: cmd }, extra || {}), '*'); } catch {} }
function ytVol(L, v) { L.vol = clamp(v, 0, 1); ytCmd(L, 'volume', { v: L.vol }); }
function ytRamp(L, from, to, secs, done) {
  const steps = Math.max(1, Math.round(secs * 10)); let k = 0;
  ytVol(L, from);
  const id = setInterval(() => { k++; ytVol(L, from + (to - from) * k / steps); if (k >= steps) { clearInterval(id); if (done) done(); } }, 100);
  return id;
}
window.addEventListener('message', (e) => {
  const m = e.data; if (!m || !m.bkyt) return;
  const L = [cur, pending, pre].find(x => x && x.kind === 'youtube' && x.el.contentWindow === e.source);
  if (!L || L.dead) return;
  if (m.type === 'ready') { L.yt.d = m.d; if (L.onYtReady) L.onYtReady(); return; }
  if (m.type === 'error') { L.failed = true; if (L === cur || L === pending) ev('error', { code: 'yt' + m.code, yt: m.code, url: L.url }); return; }
  if (isFinite(m.t)) L.yt.t = m.t;
  if (isFinite(m.d) && m.d > 0) L.yt.d = m.d;
  if (m.type === 'state') {
    if (m.s === 1) { L.playing = true; if (L === cur) { hideCover(); ev('play'); ev('playing'); } }
    else if (m.s === 2) { L.playing = false; if (L === cur) ev('pause', { t: L.yt.t }); }
    else if (m.s === 0) {
      L.playing = false;
      if (L === cur) { if (L.loop) { ytCmd(L, 'seek', { t: L.startAt || 0 }); ytCmd(L, 'play'); } else onEnded(); }
    }
    if (L === cur) timeEv(true);
  } else if (L === cur) timeEv();
});
// smoothly change a video's volume (used by the Fade transition)
function ramp(el, from, to, secs, done) {
  const steps = Math.max(1, Math.round(secs * 25)); let k = 0;
  el.volume = clamp(from, 0, 1);
  const id = setInterval(() => {
    k++; el.volume = clamp(from + (to - from) * k / steps, 0, 1);
    if (k >= steps) { clearInterval(id); if (done) done(); }
  }, 40);
  return id;
}

// ---------- cover (black / picture between videos) ----------
function showCover() {
  cover.classList.toggle('logo', settings.between === 'logo' && !!settings.logo);
  cover.classList.add('on');
  sendFrame(true);
}
function hideCover() { cover.classList.remove('on'); }

// ---------- picture size & background ----------
//  contain = fit to screen · cover = fill screen (edges cut) · fill = stretch
//  none = original size (real pixels, centred) · scale-down = original size, shrunk to fit if bigger than the screen
function sizeImg(img, fit, natW, natH) {
  img.style.transform = '';
  if (fit === 'none' || fit === 'scale-down') {
    const dpr = window.devicePixelRatio || 1;
    const w = (natW || 0) / dpr, h = (natH || 0) / dpr;
    if (fit === 'scale-down' && (w > innerWidth || h > innerHeight)) img.style.objectFit = 'contain';
    else { img.style.objectFit = 'none'; if (dpr !== 1) img.style.transform = `scale(${1 / dpr})`; }
  } else img.style.objectFit = ['contain', 'cover', 'fill'].includes(fit) ? fit : 'contain';
}
function applyPicStyle(L) {
  if (!L || L.kind !== 'image') return;
  const bg = L.bg || settings.imageBg || 'black';
  L.el.style.background = bg === 'white' ? '#fff' : '#000';
  L.el.querySelector('.picblur').style.display = bg === 'blur' ? 'block' : 'none';
  sizeImg(L.img, L.fit || settings.imageFit || 'contain', L.w, L.h);
}
// the picture shown after a video ends / when stopped gets the same choices
function applyLogoStyle() {
  cover.classList.toggle('bg-white', settings.logoBg === 'white');
  cover.classList.toggle('bg-blur', settings.logoBg === 'blur');
  $('#logoBlur').style.backgroundImage = settings.logo ? `url("${String(settings.logo).replace(/"/g, '%22')}")` : '';
  sizeImg(logo, settings.logoFit || 'contain', logo.naturalWidth, logo.naturalHeight);
}
logo.addEventListener('load', applyLogoStyle);
window.addEventListener('resize', () => { [cur, pre, pending].forEach(applyPicStyle); applyLogoStyle(); });

// ---------- layers ----------
// The sound card must be set before the file is attached: if both happen at the same moment, Chromium
// sometimes keeps the system default (the next video then played on the wrong speakers).
async function attachSrc(L, url) {
  const el = L.el;
  if (el.setSinkId) {
    for (let i = 0; i < 3 && el.sinkId !== sinkId; i++) {   // a newer choice may arrive while waiting
      try { await el.setSinkId(sinkId); } catch { break; }
    }
  }
  if (!L.dead) el.src = url;
}
function makeLayer(c) {
  const kind = kindOf(c.kind);
  const L = { kind, url: c.url, startAt: +c.startAt || 0, loop: !!c.loop, dur: +c.dur || 0, auto: !!c.auto,
    title: c.title || '', ready: false, failed: false, elapsed: 0, playing: false, stopped: false };
  let el;
  if (kind === 'image') {
    // a picture sits in its own box: optional blurred copy behind it + the picture, sized as chosen
    el = document.createElement('div');
    el.className = 'layer picbox';
    el.innerHTML = '<div class="picblur"></div><img class="pic" alt="">';
    L.img = el.querySelector('img');
    L.fit = c.fit || ''; L.bg = c.bg || '';     // '' = use the default from Settings
  } else {
    el = document.createElement(kind === 'youtube' ? 'iframe' : 'video');
    el.className = 'layer' + (kind === 'youtube' ? ' yt' : '');
    el.style.objectFit = settings.fit;
  }
  L.el = el;
  const markReady = () => { if (L.ready || L.dead) return; L.ready = true; if (L.onReady) L.onReady(); };
  const isLive = () => L === cur || L === pending;
  if (kind === 'youtube') {
    // YouTube's own player, hosted on the app's local page
    const id = String(c.url).replace(/^youtube:/, '');
    L.yt = { t: L.startAt, d: NaN }; L.vol = vol;
    L.onYtReady = markReady;
    el.allow = 'autoplay; encrypted-media';
    el.setAttribute('tabindex', '-1');
    el.src = `${settings.ytBase}/yt.html?id=${encodeURIComponent(id)}&start=${Math.floor(L.startAt)}&vol=${vol}&rate=${rate}`;
    if (!settings.ytBase) setTimeout(() => { L.failed = true; if (isLive()) ev('error', { code: 'yt-host', url: L.url }); }, 0);
  } else if (kind === 'image') {
    const img = L.img;
    img.decoding = 'async';
    img.onload = () => { L.w = img.naturalWidth; L.h = img.naturalHeight; applyPicStyle(L); (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(markReady); };
    img.onerror = () => { L.failed = true; if (isLive()) ev('error', { code: 'image', url: L.url }); };
    el.querySelector('.picblur').style.backgroundImage = `url("${String(c.url).replace(/"/g, '%22')}")`;
    applyPicStyle(L);
    if (/^bkpic:/i.test(c.url)) img.crossOrigin = 'anonymous';   // TIFF copy: keeps the live-picture canvas readable
    img.src = c.url;
  } else {
    el.playsInline = true; el.preload = 'auto'; el.preservesPitch = true;
    el.volume = vol; el.defaultPlaybackRate = el.playbackRate = rate; el.loop = L.loop;
    el.addEventListener('loadedmetadata', () => {
      if (L === cur) ev('meta', { d: el.duration, w: el.videoWidth, h: el.videoHeight });
      if (L.startAt > 0) el.currentTime = Math.min(L.startAt, Math.max(0, el.duration - 0.5));
    });
    el.addEventListener('loadeddata', () => { if (L.startAt <= 0 && !el.seeking) markReady(); });
    el.addEventListener('seeked', () => { markReady(); if (L === cur) { timeEv(true); sendFrame(true); } });
    el.addEventListener('playing', () => { if (L === cur) { hideCover(); ev('playing'); } });
    el.addEventListener('play', () => { if (L === cur) ev('play'); });
    el.addEventListener('pause', () => { if (L === cur && !L.dead) { ev('pause', { t: el.currentTime }); sendFrame(true); } });
    el.addEventListener('ended', () => { if (L === cur) onEnded(); });
    el.addEventListener('error', () => {
      if (L.dead || !el.getAttribute('src')) return;
      L.failed = true;
      if (isLive()) ev('error', { code: el.error ? el.error.code : 0, url: L.url });
    });
    el.addEventListener('timeupdate', () => { if (L === cur) timeEv(); });
    el.addEventListener('durationchange', () => { if (L === cur) timeEv(true); });
    attachSrc(L, c.url);
  }
  stage.appendChild(el);
  return L;
}
function kill(L, delay, fadeSound) {
  if (!L || L.dead) return;
  L.dead = true;
  clearInterval(L.timer); clearInterval(L.ramp);
  const el = L.el;
  if (L.kind === 'video') {
    if (fadeSound && !el.paused) L.ramp = ramp(el, el.volume, 0, delay / 1000, () => { try { el.pause(); } catch {} });
    else { try { el.pause(); } catch {} }
  }
  if (L.kind === 'youtube') {
    if (fadeSound && L.playing) L.ramp = ytRamp(L, L.vol, 0, delay / 1000, () => ytCmd(L, 'pause'));
    else ytCmd(L, 'pause');
  }
  el.classList.add('leaving');
  el.style.zIndex = '1';
  const wait = delay !== undefined ? delay : (L.kind === 'image' || (cur && cur.kind === 'image') ? 520 : 80);
  setTimeout(() => {
    clearInterval(L.ramp);
    if (L.kind === 'video') { el.removeAttribute('src'); try { el.load(); } catch {} }
    if (L.kind === 'youtube') el.src = 'about:blank';
    el.remove();
  }, wait);
}
// put a ready layer on screen (the old one stays underneath until the new one is visible)
function show(L, play) {
  if (L.holdPaused) play = false;      // Pause (or ✕ on the window) was pressed while it was still loading
  L.holdPaused = false;
  const old = cur;
  // Fade: the new picture fades in over the old one and the sound crossfades; Cut: instant switch
  const fade = settings.transition === 'fade' && !!old && old !== L && !old.dead && !cover.classList.contains('on');
  const d = Math.max(0.2, +settings.fadeDur || 1);
  cur = L; if (pending === L) pending = null;
  L.stopped = false;
  const el = L.el;
  if (fade) {
    el.style.transition = `opacity ${d}s linear`;
    el.style.opacity = '0';
    el.style.zIndex = '5';
    void el.offsetWidth;
    el.classList.add('on');
    el.style.opacity = '1';
    setTimeout(() => { if (!L.dead) { el.style.transition = ''; el.style.opacity = ''; el.style.zIndex = ''; } }, d * 1000 + 60);
  } else {
    el.style.transition = 'none';
    el.style.zIndex = '';
    el.classList.add('on');
    setTimeout(() => { el.style.transition = ''; }, 50);
  }
  if (old && old !== L) kill(old, fade ? d * 1000 + 120 : undefined, fade);
  L.fadeIn = fade ? d : 0;
  hideCover();
  $('#title').textContent = L.title || 'BK Video Player';
  try { if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: L.title || 'BK Video Player', artist: 'BK Video Player' }); } catch {}
  if (L.kind === 'video') {
    L.el.volume = L.fadeIn && play ? 0 : vol; L.el.defaultPlaybackRate = L.el.playbackRate = rate; L.el.loop = L.loop;
    ev('meta', { d: L.el.duration, w: L.el.videoWidth, h: L.el.videoHeight });
    if (play) L.el.play().catch((e) => { if (e.name !== 'AbortError') ev('error', { code: 'play', url: L.url }); });
    if (L.fadeIn && play) L.ramp = ramp(L.el, 0, vol, L.fadeIn);
    else timeEv(true);
  } else if (L.kind === 'youtube') {
    ev('meta', { d: L.yt.d, w: 0, h: 0 });
    ytCmd(L, 'rate', { v: rate });
    if (L.fadeIn && play) { ytVol(L, 0); L.ramp = ytRamp(L, 0, vol, L.fadeIn); } else ytVol(L, vol);
    if (play) ytCmd(L, 'play'); else timeEv(true);
  } else {
    ev('meta', { d: L.dur > 0 ? L.dur : NaN, w: L.w, h: L.h });
    L.elapsed = 0;
    if (play) imgPlay(L); else timeEv(true);
  }
  ev('ytLive', { on: L.kind === 'youtube' });
  sendFrame(true);
}
function load(c) {
  const kind = kindOf(c.kind);
  const start = +c.startAt || 0;
  let L;
  if (pre && !pre.failed && pre.url === c.url && pre.kind === kind && Math.abs(pre.startAt - start) < 0.25) {
    L = pre; pre = null;                                       // already loaded in advance → instant
    if (L.kind === 'image') { L.fit = c.fit || ''; L.bg = c.bg || ''; applyPicStyle(L); }
  } else L = makeLayer(c);
  L.loop = !!c.loop; L.dur = +c.dur || 0; L.title = c.title || L.title; L.auto = false;
  if (L.kind === 'video') L.el.loop = L.loop;
  if (pending && pending !== L) kill(pending);
  pending = L;
  const play = c.autoplay !== false;
  const fade = settings.transition === 'fade';
  if (cur && !(seamless || fade || settings.between === 'hold')) { kill(cur); cur = null; showCover(); }
  else if (cur && cur.kind === 'video' && !fade) cur.el.pause();
  else if (cur && cur.kind === 'youtube' && !fade) ytCmd(cur, 'pause');
  if (L.ready) show(L, play);
  else L.onReady = () => { if (pending === L) show(L, play); };
}
function preload(c) {
  if (pre) { kill(pre); pre = null; }
  if (!c.url) return;
  pre = makeLayer(c);
  pre.auto = !!c.auto;
}
function onEnded() {
  if (pre && pre.auto && !pre.failed) {
    const L = pre; pre = null;
    const go = () => { show(L, true); ev('advanced', { url: L.url, startAt: L.startAt }); };
    if (L.ready) go();
    else { if (settings.between !== 'hold') showCover(); pending = L; L.onReady = () => { if (pending === L) go(); }; }
    return;
  }
  cur.playing = false;
  ev('ended');
  if (settings.between !== 'hold') showCover();
  sendFrame(true);
}

// ---------- pictures: shown for a set time ----------
function imgTick(L) {
  const now = performance.now();
  if (L.playing) L.elapsed += (now - L.last) / 1000;
  L.last = now;
  if (L !== cur) return;
  timeEv();
  if (L.playing && L.dur > 0 && L.elapsed >= L.dur) {
    if (L.loop) { L.elapsed = 0; return; }
    L.playing = false; clearInterval(L.timer); L.elapsed = L.dur;
    timeEv(true);
    onEnded();
  }
}
function imgPlay(L) {
  if (L.playing) return;
  if (L.dur > 0 && L.elapsed >= L.dur) L.elapsed = 0;
  L.playing = true; L.stopped = false; L.last = performance.now();
  clearInterval(L.timer); L.timer = setInterval(() => imgTick(L), 100);
  hideCover(); ev('play'); ev('playing'); timeEv(true);
}
function imgPause(L) {
  if (!L.playing) return;
  imgTick(L); L.playing = false; clearInterval(L.timer);
  ev('pause', { t: L.elapsed }); timeEv(true);
}

// ---------- time reports ----------
let lastTime = 0;
function state() {
  if (!cur) return { t: 0, d: NaN, paused: true };
  if (cur.kind === 'image') return { t: cur.elapsed, d: cur.dur > 0 ? cur.dur : NaN, paused: !cur.playing };
  if (cur.kind === 'youtube') return { t: cur.yt.t, d: cur.yt.d, paused: !cur.playing };
  return { t: cur.el.currentTime, d: cur.el.duration, paused: cur.el.paused };
}
function timeEv(force) {
  const now = performance.now();
  if (!force && now - lastTime < 200) return;
  lastTime = now;
  ev('time', state());
}

// ---------- commands from the control window ----------
out.onCmd((c) => {
  switch (c.cmd) {
    case 'load': load(c); break;
    case 'preload': preload(c); break;
    case 'seamless': seamless = !!c.on; if (!seamless && pre) { kill(pre); pre = null; } break;
    case 'play':
      if (pending) pending.holdPaused = false;
      if (!cur) return;
      if (cur.kind === 'image') { imgPlay(cur); break; }
      if (cur.kind === 'youtube') { if (cur.stopped) { ytCmd(cur, 'seek', { t: cur.startAt || 0 }); cur.stopped = false; } ytVol(cur, vol); ytCmd(cur, 'play'); hideCover(); break; }
      if (cur.stopped || cur.el.ended) { cur.el.currentTime = cur.startAt > 0 ? cur.startAt : 0; cur.stopped = false; }
      cur.el.play().catch(() => {});
      break;
    case 'pause': if (pending) pending.holdPaused = true; if (!cur) return; if (cur.kind === 'image') imgPause(cur); else if (cur.kind === 'youtube') ytCmd(cur, 'pause'); else cur.el.pause(); break;
    case 'seek':
      if (!cur || !isFinite(c.t)) return;
      cur.stopped = false;          // a place chosen after Stop: Play carries on from it instead of the start
      if (cur.kind === 'image') { cur.elapsed = clamp(c.t, 0, cur.dur > 0 ? cur.dur : c.t); timeEv(true); }
      else if (cur.kind === 'youtube') { cur.yt.t = c.t; ytCmd(cur, 'seek', { t: c.t, keepPaused: !cur.playing }); timeEv(true); }
      else cur.el.currentTime = clamp(c.t, 0, cur.el.duration || c.t);
      break;
    case 'volume': vol = clamp(c.v, 0, 1); if (cur && cur.kind === 'video') { clearInterval(cur.ramp); cur.el.volume = vol; } if (cur && cur.kind === 'youtube') { clearInterval(cur.ramp); ytVol(cur, vol); } break;
    case 'rate': rate = c.v || 1; if (cur && cur.kind === 'video') cur.el.defaultPlaybackRate = cur.el.playbackRate = rate; if (cur && cur.kind === 'youtube') ytCmd(cur, 'rate', { v: rate }); break;
    case 'loop': if (cur) { cur.loop = !!c.v; if (cur.kind === 'video') cur.el.loop = cur.loop; } break;
    case 'picStyle':   // size / background of the picture on the screen changed
      if (cur && cur.kind === 'image') { cur.fit = c.fit || ''; cur.bg = c.bg || ''; applyPicStyle(cur); sendFrame(true); }
      break;
    case 'dur':   // a picture's time on screen changed (e.g. Studio theme = until Next)
      if (cur && cur.kind === 'image') {
        cur.dur = +c.v || 0;
        ev('meta', { d: cur.dur > 0 ? cur.dur : NaN, w: cur.w, h: cur.h });
        if (cur.playing && cur.dur > 0 && cur.elapsed >= cur.dur) cur.elapsed = Math.max(0, cur.dur - 1);
        timeEv(true);
      }
      break;
    case 'winstate':
      document.body.classList.toggle('full', !!c.full);
      document.body.classList.toggle('max', !!c.max);
      $('#exitFsLabel').textContent = c.full ? 'Exit full screen' : 'Restore window';
      if (c.full || c.max) flashBar();
      break;
    case 'frames':                                     // bigger, more frequent pictures for the Program monitor
      bigFrames = !!c.big;
      thumb.width = bigFrames ? 384 : 192; thumb.height = bigFrames ? 216 : 108;
      sendFrame(true);
      break;
    case 'sink':
      sinkId = c.id === 'default' ? '' : c.id;
      for (const L of [cur, pre, pending]) {
        if (L && L.kind === 'video' && L.el.setSinkId) L.el.setSinkId(sinkId).catch(() => { if (L === cur) ev('sinkError'); });
      }
      break;
    case 'stop':
      if (!cur) return;
      if (cur.kind === 'image') { imgPause(cur); cur.elapsed = 0; }
      else if (cur.kind === 'youtube') { ytCmd(cur, 'pause'); if (settings.between !== 'hold') ytCmd(cur, 'seek', { t: cur.startAt || 0, keepPaused: true }); }
      else { cur.el.pause(); if (settings.between !== 'hold') { try { cur.el.currentTime = cur.startAt || 0; } catch {} } }
      cur.stopped = true;
      if (settings.between !== 'hold') showCover();
      timeEv(true);
      break;
    case 'clear':
      if (pending) { kill(pending); pending = null; }
      if (pre) { kill(pre); pre = null; }
      if (cur) {
        if (cur.kind === 'image') imgPause(cur); else if (cur.kind === 'youtube') ytCmd(cur, 'pause'); else cur.el.pause();
        if (settings.between !== 'hold') { kill(cur); cur = null; showCover(); ev('ytLive', { on: false }); }
      } else showCover();
      break;
    case 'black':      // (fade to black: over dur seconds)
      blackout.style.transitionDuration = (c.dur > 0 ? Math.min(c.dur, 10) : 0.35) + 's';
      blackout.classList.toggle('on', !!c.on); sendFrame(true); break;
    case 'defpic':     // the default picture (PIC): over dur seconds
      defpic.style.transitionDuration = (c.dur > 0 ? Math.min(c.dur, 10) : 0.35) + 's';
      if (c.url && defpicImg.getAttribute('src') !== c.url) defpicImg.src = c.url;
      defpicImg.style.objectFit = ['contain', 'cover', 'fill'].includes(c.fit) ? c.fit : 'contain';
      defpic.classList.toggle('on', !!c.on && !!c.url);
      if (defpicImg.complete) sendFrame(true); else defpicImg.onload = () => sendFrame(true);
      break;
    case 'settings':
      settings = { ...settings, ...c };
      stage.querySelectorAll('video.layer').forEach(el => { el.style.objectFit = settings.fit; });
      [cur, pre, pending].forEach(applyPicStyle);
      if (settings.logo) { if (logo.getAttribute('src') !== settings.logo) logo.src = settings.logo; } else logo.removeAttribute('src');
      cover.classList.toggle('logo', settings.between === 'logo' && !!settings.logo);
      applyLogoStyle();
      sendFrame(true);
      break;
    case 'mode':
      mode = c.mode;
      document.body.classList.toggle('screen', mode === 'screen');
      document.body.classList.toggle('window', mode !== 'screen');
      break;
  }
});

// ---------- small live picture for the control window ----------
let bigFrames = false;
function drawFitted(src, w, h, fit) {
  const TW = thumb.width, TH = thumb.height;
  let dw, dh;
  if (fit === 'fill') { dw = TW; dh = TH; }
  else if (fit === 'cover') { const k = Math.max(TW / w, TH / h); dw = w * k; dh = h * k; }
  else if (fit === 'none' || fit === 'scale-down') {
    const k = TW / innerWidth / (window.devicePixelRatio || 1);
    dw = w * k; dh = h * k;
    if (fit === 'scale-down' && (dw > TW || dh > TH)) { const k2 = Math.min(TW / w, TH / h); dw = w * k2; dh = h * k2; }
  } else { const k = Math.min(TW / w, TH / h); dw = w * k; dh = h * k; }
  try { tctx.drawImage(src, (TW - dw) / 2, (TH - dh) / 2, dw, dh); } catch {}
}
const thumb = document.createElement('canvas');
thumb.width = 192; thumb.height = 108;
const tctx = thumb.getContext('2d');
let lastFrameSent = 0;
function sendFrame(force) {
  const now = performance.now();
  if (!force && now - lastFrameSent < (bigFrames ? 450 : 900)) return;
  lastFrameSent = now;
  requestAnimationFrame(() => {
    const TW = thumb.width, TH = thumb.height;
    if (blackout.classList.contains('on')) { out.frame('black'); return; }
    tctx.fillStyle = '#000'; tctx.fillRect(0, 0, TW, TH);
    if (defpic.classList.contains('on')) {          // the default picture is on the screen
      if (defpicImg.complete && defpicImg.naturalWidth) drawFitted(defpicImg, defpicImg.naturalWidth, defpicImg.naturalHeight, defpicImg.style.objectFit || 'contain');
      try { out.frame(thumb.toDataURL('image/jpeg', 0.7)); } catch {}
      return;
    }
    let src = null, w = 0, h = 0;
    if (cover.classList.contains('on')) {
      if (cover.classList.contains('logo') && logo.complete && logo.naturalWidth) {
        if (settings.logoBg === 'white') { tctx.fillStyle = '#fff'; tctx.fillRect(0, 0, TW, TH); }
        drawFitted(logo, logo.naturalWidth, logo.naturalHeight, settings.logoFit);
      }
    } else if (cur && cur.kind === 'youtube') {
      return;                                           // the app takes a snapshot of the window instead
    } else if (cur) {
      if (cur.kind === 'video' && cur.el.readyState >= 2) { src = cur.el; w = cur.el.videoWidth; h = cur.el.videoHeight; }
      if (cur.kind === 'image' && cur.img.complete && cur.img.naturalWidth) {
        if ((cur.bg || settings.imageBg) === 'white') { tctx.fillStyle = '#fff'; tctx.fillRect(0, 0, TW, TH); }
        drawFitted(cur.img, cur.img.naturalWidth, cur.img.naturalHeight, cur.fit || settings.imageFit);
      }
    }
    if (src && w && h) {
      const s = Math.min(TW / w, TH / h), dw = w * s, dh = h * s;
      try { tctx.drawImage(src, (TW - dw) / 2, (TH - dh) / 2, dw, dh); } catch {}
    }
    try { out.frame(thumb.toDataURL('image/jpeg', 0.7)); } catch {}
  });
}
setInterval(() => {
  if (cur && cur.kind === 'video' && !cur.el.paused && !cur.el.ended) sendFrame(false);
}, 500);

// ---------- media keys (the OS sends them to the window that plays) ----------
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  const k = (key) => () => out.key({ key });
  try {
    ms.setActionHandler('play', k('MediaPlayPause'));
    ms.setActionHandler('pause', k('MediaPlayPause'));
    ms.setActionHandler('nexttrack', k('MediaTrackNext'));
    ms.setActionHandler('previoustrack', k('MediaTrackPrevious'));
    ms.setActionHandler('stop', k('MediaStop'));
  } catch {}
}

// ---------- window mode: move / close / full screen; keys go to the player ----------
let idleTimer = null;
document.addEventListener('mousemove', () => {
  if (mode === 'screen') return;
  document.body.classList.add('active'); document.body.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { document.body.classList.remove('active'); document.body.classList.add('idle'); }, 2500);
});
document.addEventListener('mouseleave', () => document.body.classList.remove('active'));
document.addEventListener('dblclick', (e) => { if (mode !== 'screen' && !e.target.closest('#bar button')) out.ctl('fullscreen'); });
$('#fsBtn').onclick = () => out.ctl('fullscreen');
$('#closeBtn').onclick = () => out.ctl('close');
$('#exitFsBtn').onclick = () => out.ctl('exitFullscreen');
$('#closeFsBtn').onclick = () => out.ctl('close');
// show the buttons for a moment when the window becomes full screen, so it's clear how to get out
function flashBar() {
  if (mode === 'screen') return;
  document.body.classList.add('active'); document.body.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { document.body.classList.remove('active'); document.body.classList.add('idle'); }, 3500);
}
document.addEventListener('contextmenu', (e) => e.preventDefault());
// a file or link dropped on the video window must not replace the player page
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  if (mode === 'screen') return;
  if (e.key === 'Escape') { out.ctl('exitFullscreen'); return; }
  if (e.key === 'F11' || ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); out.ctl('fullscreen'); return; }
  e.preventDefault();
  out.key({ key: e.key, code: e.code, ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey, alt: e.altKey, repeat: e.repeat });
});
// B / I are held for fade to black / to the default picture: the control window needs to know when it is let go
document.addEventListener('keyup', (e) => {
  if (mode === 'screen' || (e.code !== 'KeyB' && e.code !== 'KeyI')) return;
  out.key({ key: e.key, code: e.code, up: true });
});
