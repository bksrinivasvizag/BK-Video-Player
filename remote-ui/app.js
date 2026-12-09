// BK Video Player — phone / tablet remote (the same page as BK Audio Player's, for videos and the video screen)
// The player pushes its state live (/api/events); lists and actions go through /api/q/NAME (answered by the
// player itself, see remoteHandlers in renderer/app.js). What this page shows can be chosen in Customize (⚙),
// saved on this phone / tablet only.
(() => {
  'use strict';
  // the key from the link / QR code, remembered on this phone / tablet: the page also opens without it next time
  const KEY_LS = 'bkvp-remote-key';
  const K = (() => {
    let k = new URLSearchParams(location.search).get('k') || '';
    try { if (k) localStorage.setItem(KEY_LS, k); else k = localStorage.getItem(KEY_LS) || ''; } catch {}
    return k;
  })();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => {
    if (!isFinite(s) || s < 0) s = 0;
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
  };
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const videos = (n) => `${n} video${n === 1 ? '' : 's'}`;

  // ---------------- icons ----------------
  const ICON = {
    play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor" stroke="none"/>',
    prev: '<path d="M18 5v14L8 12z" fill="currentColor" stroke="none"/><path d="M6 5v14"/>',
    next: '<path d="M6 5v14l10-7z" fill="currentColor" stroke="none"/><path d="M18 5v14"/>',
    // the same icons as in the player
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/>',
    fade: '<path d="M3 6h3l4 4 4 4h7"/><path d="M17 10l4 4-4 4"/>',
    shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>',
    repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    repeat1: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/><path d="M10.6 10.2 12.4 9v6.2" stroke-width="2.4"/>',
    clearEnd: '<path d="M3 6h13M3 11h10M3 16h6"/><path d="M14.5 14.5l6 6M20.5 14.5l-6 6"/>',
    removePlayed: '<path d="M3 6h13M3 11h13M3 16h7"/><path d="M14 16.5l2.6 2.6L21.5 14"/>',
    back10: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9"/><text x="13" y="15.6" text-anchor="middle" font-size="7.5" font-weight="700" font-family="Arial, sans-serif" fill="currentColor" stroke="none">10</text>',
    fwd10: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9"/><path d="M19.5 4.5V9H15"/><text x="11" y="15.6" text-anchor="middle" font-size="7.5" font-weight="700" font-family="Arial, sans-serif" fill="currentColor" stroke="none">10</text>',
    vol: '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" stroke="none"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" stroke="none"/><path d="M17 9l5 6M22 9l-5 6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
    yt: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    heart: '<path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z"/>',
    heartFill: '<path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    playNext: '<path d="M4 6h10M4 12h10M4 18h6"/><path d="M15 15l5 3-5 3z" fill="currentColor" stroke="none"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    chevL: '<path d="M15 6l-6 6 6 6" stroke-width="2.5"/>', chevR: '<path d="M9 6l6 6-6 6" stroke-width="2.5"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    top: '<path d="M5 4h14M12 20V8M7 13l5-5 5 5"/>', bottom: '<path d="M5 20h14M12 4v12M7 11l5 5 5-5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    load: '<path d="M4 4h16v16H4z"/><path d="M8 12h8M12 8l4 4-4 4"/>',
    append: '<path d="M4 6h12M4 12h12M4 18h8"/><path d="M18 15v6M15 18h6"/>',
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ''}</svg>`;

  // ---------------- what this remote shows (Customize, saved on this device) ----------------
  const SECTIONS = [['now', 'Now playing', 'play'], ['queue', 'Queue', 'list'], ['library', 'Library', 'search'], ['playlists', 'Playlists', 'save'],
    ['youtube', 'YouTube', 'yt'], ['screen', 'Screen', 'monitor'], ['timer', 'Timer', 'clock']];
  const NOW_OPTS = [['jump', '−10 s / +10 s buttons'], ['studio', 'TAKE, BLACK, AUTO, Cut / Fade, Play on'], ['stopfade', 'Stop and Fade out'], ['loopAll', 'Loop all'], ['loopOne', 'Loop one'],
    ['shuffle', 'Shuffle'], ['removePlayed', 'Remove played'], ['clearEnd', 'Clear at end'], ['volume', 'Volume'], ['speed', 'Speed'], ['next', 'Next video name']];
  // side: where the player sits in landscape / on a tablet; combo: portrait shows the player and the queue together;
  // dock: in that view the player sits at the bottom (default) or on top
  const FULL = () => ({ sections: Object.fromEntries(SECTIONS.slice(1).map((s) => [s[0], true])), now: Object.fromEntries(NOW_OPTS.map((o) => [o[0], true])), theme: 'dark', text: 1, names: false, side: 'right', combo: true, dock: 'bottom' });
  const LOOK = ['theme', 'text', 'names', 'side', 'combo', 'dock'];   // kept when a preset is chosen
  const SIMPLE = { sections: { queue: true, library: false, playlists: false, youtube: false, screen: false, timer: false },
    now: { jump: false, studio: true, stopfade: true, loopAll: false, loopOne: false, shuffle: false, removePlayed: false, clearEnd: false, volume: true, speed: false, next: true } };
  const PKEY = 'bkvp-remote-prefs-v1';
  let prefs = (() => {
    const base = FULL();
    try {
      const p = JSON.parse(localStorage.getItem(PKEY) || 'null');
      if (p) return { ...base, ...p, sections: { ...base.sections, ...(p.sections || {}) }, now: { ...base.now, ...(p.now || {}) } };
    } catch {}
    return base;
  })();
  const savePrefs = () => { try { localStorage.setItem(PKEY, JSON.stringify(prefs)); } catch {} };
  function applyPrefs() {
    document.body.classList.toggle('light', prefs.theme === 'light');
    document.body.classList.toggle('names', !!prefs.names);
    document.body.classList.toggle('player-left', prefs.side === 'left');
    document.body.classList.toggle('combo', !!prefs.combo);
    document.body.classList.toggle('dock-top', prefs.dock === 'top');
    updateCompact();
    document.documentElement.style.setProperty('--fs', String(prefs.text || 1));
    for (const [k] of NOW_OPTS) document.body.classList.toggle('hide-' + k, !prefs.now[k]);
    $('meta[name=theme-color]').content = prefs.theme === 'light' ? '#f3f4f8' : '#0f1117';
    buildNav();
  }

  // ---------------- talking to the player ----------------
  let toastTimer, lastToast = '', lastToastAt = 0;
  function toast(msg, bad) {
    if (!msg) return;
    // the same message in the answer and in the player's live messages is shown once
    if (msg === lastToast && Date.now() - lastToastAt < 1800) return;
    lastToast = msg; lastToastAt = Date.now();
    const t = $('#toast');
    t.textContent = msg; t.classList.toggle('bad', !!bad); t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }
  async function q(name, params = {}, quiet = false) {
    try {
      const r = await fetch(`/api/q/${name}?k=${encodeURIComponent(K)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params) });
      if (r.status === 403) { keyGone(); return { ok: false }; }
      const j = await r.json();
      if (!quiet) { if (j.msg) toast(j.msg, j.ok === false); else if (j.ok === false && j.error) toast(j.error, true); }
      return j;
    } catch {
      if (!quiet) toast('Not connected to BK Video Player', true);
      return { ok: false };
    }
  }
  const cmd = (name, arg) => q('cmd', { name, arg }, true);
  function keyGone() { $('#gone').hidden = false; try { es && es.close(); } catch {} }

  // ---------------- live state ----------------
  let st = {}, stAt = 0, es = null, connected = false;
  const seen = { qv: -1, pv: -1 };
  function setConn(ok) {
    connected = ok;
    $('#conn').classList.toggle('off', !ok);
    $('#conn').title = ok ? 'Connected' : 'Not connected';
    $('#banner').hidden = ok;
  }
  function connect() {
    if (!window.EventSource) { poll(); setInterval(poll, 1000); return; }
    es = new EventSource(`/api/events?k=${encodeURIComponent(K)}`);
    es.addEventListener('state', (e) => { try { onState(JSON.parse(e.data)); } catch {} setConn(true); });
    // the player's messages ("Black screen: on", "Added 3 videos…"), also for what is done on the PC
    es.addEventListener('toast', (e) => { try { toast(JSON.parse(e.data).msg); } catch {} });
    es.onopen = () => setConn(true);
    es.onerror = () => {
      setConn(false);
      if (es.readyState === 2) {               // closed for good (e.g. the player restarted): check the key, try again
        fetch(`/api/status?k=${encodeURIComponent(K)}`).then((r) => { if (r.status === 403) keyGone(); else setTimeout(connect, 2000); }, () => setTimeout(connect, 3000));
      }
    };
  }
  async function poll() {   // old browsers without live updates
    try { const r = await fetch(`/api/status?k=${encodeURIComponent(K)}`); if (r.status === 403) return keyGone(); onState(await r.json()); setConn(true); } catch { setConn(false); }
  }
  function onState(s) {
    const prev = st;
    st = s || {}; stAt = performance.now();
    renderNow();
    renderTimer();
    if (queueShown() && st.qv !== seen.qv) loadQueue();
    else if (queueShown()) markCurrent();
    if (view === 'screen' && ['playOn', 'black', 'auto', 'trans', 'out', 'fadeLen'].some((k) => st[k] !== prev[k])) renderScreen();
    if (view === 'playlists' && st.pv !== seen.pv) loadPlaylists();
  }
  const livePos = () => {
    if (!st.duration) return st.position || 0;
    const p = (st.position || 0) + (st.playing ? ((performance.now() - stAt) / 1000) * (st.speed || 1) : 0);
    return Math.min(p, st.duration);
  };
  const setRange = (el, frac) => { el.value = String(Math.round(frac * 1000)); el.style.setProperty('--p', (frac * 100).toFixed(2) + '%'); };
  // "Play on": the window, or full screen on one of the PC's screens
  let screensSig = '';
  function fillPlayOn() {
    const list = st.screens || [];
    const sig = JSON.stringify(list);
    if (sig !== screensSig) {
      screensSig = sig;
      const html = `<option value="window">Window</option>` + list.map((d) => `<option value="s${d.n}">Screen ${d.n} · ${esc(d.label)}${d.primary ? ' (main)' : ''}</option>`).join('');
      for (const sel of [$('#playOn'), $('#scrOn')]) sel.innerHTML = html;
    }
    for (const sel of [$('#playOn'), $('#scrOn')]) if (document.activeElement !== sel) sel.value = st.playOn || 'window';
  }

  // ---------------- now playing ----------------
  let dragSeek = false, dragVol = false, lastFit = '';
  function renderNow() {
    renderNowParts();
    // a longer title can change the player's height: check it still fits its box
    const fit = `${st.title || ''}|${st.next || ''}|${(st.preview && st.preview.name) || ''}`;
    if (fit !== lastFit) { lastFit = fit; if (wide()) updateCompact(); }
  }
  function renderNowParts() {
    $('#title').textContent = st.title || (connected ? 'Nothing playing' : 'Connecting…');
    $('#sub').textContent = st.folder || (st.queue ? `${videos(st.queue)} in the queue` : (st.title === undefined ? '' : 'The queue is empty'));
    $('#pp').innerHTML = ic(st.playing ? 'pause' : 'play');
    const on = { loopAll: st.loop === 'all', loopOne: st.loop === 'one', shuffle: !!st.shuffle, removePlayed: !!st.removePlayed, clearEnd: !!st.clearEnd };
    for (const b of $$('[data-t]')) b.classList.toggle('on', !!on[b.dataset.t]);
    if (!dragVol) { $('#vol').value = st.volume ?? 80; $('#vol').style.setProperty('--p', (st.muted ? 0 : st.volume ?? 80) + '%'); $('#volNum').textContent = st.muted ? 'off' : (st.volume ?? '') + ''; }
    $('#mute').innerHTML = ic(st.muted || st.volume === 0 ? 'mute' : 'vol');
    if (st.speed && $('#speed').options.length) $('#speed').value = String(st.speed);
    $('#next').textContent = st.next ? `Next: ${st.next}` : '';
    // Studio strip
    const pv = st.preview;
    $('#pvName').innerHTML = pv ? `<span class="pv-tag">PREVIEW${pv.where === 'next' ? ' · NEXT' : pv.where === 'library' ? ' · LIBRARY' : pv.where ? ' · ' + esc(pv.where) : ''}</span>${esc(pv.name)}` : '<span class="pv-tag">PREVIEW</span><span class="muted">nothing to take</span>';
    $('#stBlack').classList.toggle('on', !!st.black);
    $('#stPic').classList.toggle('on', !!st.pic);
    $('#stAuto').classList.toggle('on', !!st.auto);
    $('#stTrans').textContent = st.transition === 'fade' ? `FADE ${st.fadeDur || 1}s` : 'CUT';
    $('#stTrans').classList.toggle('on', st.transition === 'fade');
    fillPlayOn();
    document.title = st.title ? `${st.playing ? '▶' : '❚❚'} ${st.title} — BK Video Player` : 'BK Video Player — remote';
    tick();
  }
  function tick() {
    const d = st.duration || 0, p = livePos();
    if (!dragSeek) { setRange($('#seek'), st.live ? 1 : d ? p / d : 0); $('#cur').textContent = st.live ? '' : fmt(p); }
    $('#seek').disabled = !d || !!st.live;
    $('#left').innerHTML = st.live ? '<span class="live-tag">LIVE</span>' : d ? '−' + fmt(d - p) : '';   // a live stream has no length
    if (st.sleep && typeof st.sleep === 'number') {
      const left = Math.max(0, st.sleep - (performance.now() - stAt) / 1000);
      $('#tLeft').textContent = 'Stops in ' + fmt(left);
    }
  }
  setInterval(tick, 250);
  $$('[data-p]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.a;
    cmd(b.dataset.p, a === undefined ? undefined : isFinite(+a) ? Number(a) : a);
    if (b.dataset.p === 'playpause') { st.playing = !st.playing; st.position = livePos(); stAt = performance.now(); renderNow(); }
  }));
  $('#pp').innerHTML = ic('play');
  $('[data-p="prev"]').innerHTML = ic('prev'); $('[data-p="next"]').innerHTML = ic('next');
  $('[data-p="jump"][data-a="-10"]').innerHTML = ic('back10');
  $('[data-p="jump"][data-a="10"]').innerHTML = ic('fwd10');
  $('[data-p="preview"][data-a="prev"]').innerHTML = ic('chevL');
  $('[data-p="preview"][data-a="next"]').innerHTML = ic('chevR');
  $$('[data-ico]').forEach((b) => b.insertAdjacentHTML('afterbegin', ic(b.dataset.ico)));   // icon buttons (names only with "Show button names")
  $$('[data-t]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.t;
    if (t === 'loopAll') q('set', { what: 'loop', value: st.loop === 'all' ? 'off' : 'all' });
    else if (t === 'loopOne') q('set', { what: 'loop', value: st.loop === 'one' ? 'off' : 'one' });
    else q('set', { what: t, value: !st[t] });
  }));
  // FTB / PIC: held for a moment so a stray tap never changes the show; coming back is one tap (as in the player).
  // Fading to black and to the default picture replace each other.
  function holdFade(id, key, command, hint) {
    const b = $(id); let timer = null;
    const go = () => { timer = null; b.classList.remove('holding'); const on = !st[key]; st.black = false; st.pic = false; st[key] = on; renderNow(); cmd(command); };
    const end = (letGo) => { if (!timer) return; clearTimeout(timer); timer = null; b.classList.remove('holding'); if (letGo) toast(hint); };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (st[key]) { go(); return; }
      b.classList.add('holding'); timer = setTimeout(go, 800);
    });
    b.addEventListener('pointerup', () => end(true));
    b.addEventListener('pointerleave', () => end(false));
    b.addEventListener('pointercancel', () => end(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());     // (a long press on a phone)
  }
  holdFade('#stBlack', 'black', 'black', 'Fade to black: hold FTB for a moment');
  holdFade('#stPic', 'pic', 'picture', 'Fade to the default picture: hold PIC for a moment');

  $('#stAuto').addEventListener('click', () => { st.auto = !st.auto; renderNow(); cmd('auto'); });
  $('#stTrans').addEventListener('click', () => cmd(st.transition === 'fade' ? 'cut' : 'fadeon'));
  for (const id of ['#playOn', '#scrOn']) $(id).addEventListener('change', (e) => q('set', { what: 'playOn', value: e.target.value }));
  const seek = $('#seek');
  seek.addEventListener('input', () => { dragSeek = true; const f = seek.value / 1000; seek.style.setProperty('--p', f * 100 + '%'); $('#cur').textContent = fmt(f * (st.duration || 0)); });
  seek.addEventListener('change', () => {
    const s = (seek.value / 1000) * (st.duration || 0);
    dragSeek = false;
    if (st.duration && !st.live) { cmd('seek', s); st.position = s; stAt = performance.now(); }
  });
  const vol = $('#vol');
  const sendVol = debounce((v) => { cmd('volume', v); setTimeout(() => { dragVol = false; }, 400); }, 120);
  vol.addEventListener('input', () => { dragVol = true; vol.style.setProperty('--p', vol.value + '%'); $('#volNum').textContent = vol.value; sendVol(+vol.value); });
  $('#mute').addEventListener('click', () => cmd('mute'));
  $('#speed').addEventListener('change', (e) => q('set', { what: 'speed', value: e.target.value }));

  // ---------------- navigation ----------------
  let view = 'now';
  const wide = () => matchMedia('(min-width: 740px)').matches;
  const enabled = () => SECTIONS.filter(([id]) => id === 'now' || prefs.sections[id]);
  const comboNow = () => view === 'now' && !wide() && !!prefs.combo;     // portrait Now screen with the queue on it
  const queueShown = () => view === 'queue' || comboNow();
  // compact player: with the queue on the same screen, or a short landscape screen (phone held sideways);
  // the top bar / menu bar heights let the docked player sit exactly between them
  function updateCompact() {
    const b = document.body.classList, top = $('.top'), nav = $('#bottom');
    if (top) document.documentElement.style.setProperty('--toph', top.offsetHeight + 'px');
    if (nav && nav.offsetHeight) document.documentElement.style.setProperty('--navh', nav.offsetHeight + 'px');
    if (wide()) {
      // tablet / sideways: the player box is as tall as the screen; the smaller player only when the normal one doesn't fit
      const now = $('.view.now'), over = () => now.scrollHeight > now.clientHeight + 1;
      b.remove('compact-player', 'tight');
      if (over()) b.add('compact-player');
      if (over()) b.add('tight');
    } else {
      b.toggle('compact-player', !!prefs.combo);
      b.toggle('tight', comboNow());
    }
  }
  addEventListener('resize', updateCompact);

  // a scroll bar that always shows beside a list that scrolls inside its box (tablet / sideways);
  // drag it, or tap above / below it for a page up / down
  function addScrollbar(list) {
    const bar = document.createElement('div'); bar.className = 'vbar'; bar.hidden = true;
    const thumb = document.createElement('div'); thumb.className = 'vthumb'; bar.appendChild(thumb);
    list.after(bar);
    const update = () => {
      const sh = list.scrollHeight, ch = list.clientHeight;
      if (!wide() || !list.offsetParent || sh <= ch + 1) { bar.hidden = true; return; }
      bar.hidden = false;
      bar.style.top = list.offsetTop + 'px'; bar.style.height = ch + 'px';
      const th = Math.max(36, (ch * ch) / sh);
      thumb.style.height = th + 'px';
      thumb.style.transform = `translateY(${(list.scrollTop / (sh - ch)) * (ch - th)}px)`;
    };
    list.addEventListener('scroll', update, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(update).observe(list);
    new MutationObserver(update).observe(list, { childList: true });
    addEventListener('resize', update);
    thumb.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      try { thumb.setPointerCapture(e.pointerId); } catch {}
      thumb.classList.add('drag');
      const y0 = e.clientY, s0 = list.scrollTop, k = (list.scrollHeight - list.clientHeight) / Math.max(1, list.clientHeight - thumb.offsetHeight);
      const move = (ev) => { list.scrollTop = s0 + (ev.clientY - y0) * k; };
      const up = () => { thumb.classList.remove('drag'); thumb.removeEventListener('pointermove', move); thumb.removeEventListener('pointerup', up); thumb.removeEventListener('pointercancel', up); };
      thumb.addEventListener('pointermove', move); thumb.addEventListener('pointerup', up); thumb.addEventListener('pointercancel', up);
    });
    bar.addEventListener('pointerdown', (e) => {
      if (e.target !== bar) return;
      const r = thumb.getBoundingClientRect();
      list.scrollBy({ top: (e.clientY < r.top ? -1 : 1) * list.clientHeight * 0.9, behavior: 'smooth' });
    });
  }
  $$('.panes .view > .list').forEach(addScrollbar);
  function buildNav() {
    const en = enabled();
    $('#tabs').innerHTML = en.filter((s) => s[0] !== 'now').map(([id, l, i]) => `<button data-go="${id}" title="${l}" aria-label="${l}">${ic(i)}<span>${l}</span></button>`).join('');
    const main = en.length > 5 ? en.slice(0, 4) : en, rest = en.length > 5 ? en.slice(4) : [];
    $('#bottom').innerHTML = main.map(([id, l, i]) => `<button data-go="${id}" title="${l}" aria-label="${l}">${ic(i)}<span>${l === 'Now playing' ? 'Now' : l}</span></button>`).join('') +
      (rest.length ? `<button data-go="more" title="More" aria-label="More">${ic('grid')}<span>More</span></button>` : '');
    $('#moreGrid').innerHTML = rest.map(([id, l, i]) => `<button data-go="${id}" class="tile">${ic(i)}<span>${l}</span></button>`).join('') +
      `<button class="tile" data-cust>${ic('gear')}<span>Customize</span></button>`;
    if (!en.some((s) => s[0] === view) && view !== 'more') view = 'now';
    show(view);
  }
  function show(v) {
    if (wide() && (v === 'now' || v === 'more')) v = enabled().find((s) => s[0] !== 'now')?.[0] || 'now';
    view = v;
    document.body.classList.toggle('on-now', v === 'now');
    $$('.view').forEach((el) => el.classList.toggle('active', el.dataset.view === v));
    const inMore = !wide() && !$('#bottom').querySelector(`[data-go="${v}"]`) && v !== 'now';
    $$('[data-go]').forEach((b) => b.classList.toggle('on', b.dataset.go === v || (inMore && b.dataset.go === 'more')));
    if (!wide()) window.scrollTo({ top: 0 });
    updateCompact();
    if (queueShown()) loadQueue();
    if (v === 'library') libRender();
    if (v === 'playlists') loadPlaylists();
    if (v === 'screen') loadScreen();
    if (v === 'timer') loadTimer();
  }
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (g) { show(g.dataset.go); return; }
    if (e.target.closest('[data-cust]')) openCustomize();
  });
  matchMedia('(min-width: 740px)').addEventListener?.('change', () => show(view));

  // ---------------- action sheet ----------------
  let sheetActions = [];
  function sheet(title, actions, sub) {
    $('#sheetTitle').innerHTML = esc(title) + (sub ? `<div class="sheet-sub">${esc(sub)}</div>` : '');
    sheetActions = actions.filter(Boolean);
    $('#sheetBody').innerHTML = sheetActions.map((a, i) => a.html ? a.html : `<button class="sheet-btn${a.danger ? ' danger' : ''}" data-i="${i}">${a.icon ? ic(a.icon) : ''}<span>${esc(a.label)}</span></button>`).join('');
    $('#sheet').hidden = false;
  }
  const closeSheet = () => { $('#sheet').hidden = true; };
  $('#sheet').addEventListener('click', (e) => {
    if (e.target === $('#sheet') || e.target.closest('[data-close]')) return closeSheet();
    const b = e.target.closest('[data-i]'); if (!b) return;
    const a = sheetActions[+b.dataset.i];
    if (a && a.run) { if (!a.keep) closeSheet(); a.run(); }
  });
  function confirmSheet(title, label, run, danger) {
    sheet(title, [{ label, icon: danger ? 'trash' : 'load', danger, run }]);
  }
  function videoActions(t, where) {
    const path = t.path, inQ = where === 'queue';
    const base = [
      { label: 'Play now', icon: 'play', run: () => inQ ? q('playAt', { id: t.id }, true) : q('add', { paths: [path], how: 'play' }) },
      { label: 'Show in the preview (TAKE plays it)', icon: 'eye', run: () => inQ ? q('previewAt', { id: t.id }) : q('previewPath', { path }) },
      { label: 'Play next', icon: 'playNext', run: () => inQ ? q('nextAt', { id: t.id }) : q('add', { paths: [path], how: 'next' }) },
      !inQ && { label: 'Add to the queue', icon: 'plus', run: () => q('add', { paths: [path], how: 'add' }) },
    ];
    const queueOnly = inQ ? [
      { label: 'Move up', icon: 'up', run: () => q('moveAt', { id: t.id, to: 'up' }, true) },
      { label: 'Move down', icon: 'down', run: () => q('moveAt', { id: t.id, to: 'down' }, true) },
      { label: 'Move to the top', icon: 'top', run: () => q('moveAt', { id: t.id, to: 'top' }, true) },
      { label: 'Move to the bottom', icon: 'bottom', run: () => q('moveAt', { id: t.id, to: 'bottom' }, true) },
    ] : [];
    const tail = [
      !t.live && !String(path).startsWith('ytdl:') && { label: t.fav ? 'Remove from favourites' : 'Add to favourites', icon: t.fav ? 'heartFill' : 'heart', run: async () => { await q('fav', { path }); t.fav = !t.fav; if (view === 'library') libRender(); } },
      inQ && { label: 'Remove from the queue', icon: 'trash', danger: true, run: () => q('removeAt', { id: t.id }) },
    ];
    sheet(t.name, [...base, ...queueOnly, ...tail], t.sub);
  }
  function videoRow(t, i, cur) {
    const right = t.live ? '<span class="live-tag">LIVE</span>' : t.dur ? fmt(t.dur) : t.pic ? 'picture' : '';
    return `<div class="row${cur ? ' cur' : ''}" data-i="${i}"${t.id ? ` data-id="${t.id}"` : ''}>
      <span class="num">${cur && st.playing ? ic('vol') : (t.num ?? i + 1)}</span>
      <div class="t"><div class="name">${esc(t.name)}</div><div class="sub">${esc(t.sub)}${t.extra ? ' · ' + esc(t.extra) : ''}</div></div>
      ${t.fav ? `<span class="dur" style="color:#ff5c9a">${ic('heartFill')}</span>` : ''}<span class="dur">${right}</span>
      <button class="dots" aria-label="More">${ic('more')}</button></div>`;
  }

  // ---------------- queue ----------------
  let queue = { items: [] }, qShow = 300;
  async function loadQueue() {
    const r = await q('queue', {}, true);
    if (!r.ok) return;
    queue = r; seen.qv = r.version;
    renderQueue();
  }
  function renderQueue() {
    const items = queue.items || [];
    $('#qCount').textContent = videos(items.length);
    const cur = items.findIndex((t) => t.id === st.currentId);
    const n = Math.min(items.length, Math.max(qShow, cur + 40));
    $('#qList').innerHTML = items.length ? items.slice(0, n).map((t, i) => videoRow(t, i, i === cur)).join('') : '<div class="empty">The queue is empty.<br>Add videos from the Library or YouTube.</div>';
    $('#qMore').hidden = n >= items.length;
    $('#qMore').textContent = `Show more (${items.length - n} left)`;
  }
  function markCurrent() {
    const rows = $$('#qList .row');
    for (const r of rows) {
      const cur = +r.dataset.id === st.currentId;
      if (cur !== r.classList.contains('cur')) { r.classList.toggle('cur', cur); r.querySelector('.num').innerHTML = cur && st.playing ? ic('vol') : String(+r.dataset.i + 1); }
    }
  }
  $('#qList').addEventListener('click', (e) => {
    const row = e.target.closest('.row'); if (!row) return;
    const t = queue.items[+row.dataset.i]; if (t) videoActions(t, 'queue');
  });
  $('#qMore').addEventListener('click', () => { qShow += 300; renderQueue(); });
  $('#qFind').addEventListener('click', () => { const r = $('#qList .row.cur'); if (r) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); else toast('Nothing is playing'); });
  $('#qClear').addEventListener('click', () => confirmSheet('Clear the queue? (a video that is playing stays)', 'Clear the queue', () => q('clearQueue'), true));

  // ---------------- library ----------------
  const lib = { mode: 'folders', root: null, key: '', q: '', items: [] };
  const libList = $('#libList');
  async function libRender() {
    $('#libX').hidden = !lib.q;
    $$('#libSeg button').forEach((b) => b.classList.toggle('on', !lib.q && b.dataset.c === lib.mode));
    $('#libCrumbs').innerHTML = ''; $('#libActions').innerHTML = '';
    if (lib.q) {
      const r = await q('search', { q: lib.q, limit: 300 }, true);
      if (!r.ok) return;
      lib.items = r.items;
      $('#libActions').innerHTML = r.items.length ? `<span class="muted" style="align-self:center">${r.total} found${r.total > r.items.length ? ` (first ${r.items.length} shown)` : ''}</span><button class="btn small" data-la="add">Add these ${r.items.length}</button>` : '';
      libList.innerHTML = r.items.length ? r.items.map((t, i) => videoRow({ ...t, num: '' }, i)).join('') : '<div class="empty">Nothing found.</div>';
      return;
    }
    if (lib.mode === 'folders') {
      if (!lib.root) {
        const r = await q('folders', {}, true);
        if (!r.ok) return;
        libList.innerHTML = r.items.length ? r.items.map((f) => `<div class="row${f.enabled ? '' : ' off'}" data-root="${esc(f.root)}"><span class="ico">${ic('folder')}</span>
          <div class="t"><div class="name">${esc(f.name)}</div><div class="sub">${f.missing ? 'not available' : f.scanning ? 'reading…' : `${f.count} items`}${f.enabled ? '' : ' · not in search'}</div></div>
          <button class="dots" data-fmenu aria-label="More">${ic('more')}</button></div>`).join('') : '<div class="empty">No library folders yet. Add them in BK Video Player.</div>';
        return;
      }
      const r = await q('browse', { root: lib.root, key: lib.key }, true);
      if (!r.ok) { lib.root = null; return libRender(); }
      $('#libCrumbs').innerHTML = `<button data-crumb="">All folders</button>` + r.crumbs.map((c, i) => `<span>›</span><button data-crumb="${i}">${esc(c)}</button>`).join('');
      $('#libActions').innerHTML = `<button class="btn small" data-fa="add">${ic('plus')}Add this folder</button><button class="btn small" data-fa="next">Play folder next</button><button class="btn small" data-fa="play">Play folder now</button>`;
      lib.items = r.videos;
      libList.innerHTML = r.subs.map((s) => `<div class="row" data-key="${esc(s.key)}"><span class="ico">${ic('folder')}</span><div class="t"><div class="name">${esc(s.name)}</div><div class="sub">${s.count} items</div></div><button class="dots" data-fmenu aria-label="More">${ic('more')}</button></div>`).join('') +
        r.videos.map((t, i) => videoRow({ ...t, num: '' }, i)).join('') || '<div class="empty">This folder is empty.</div>';
      lib.crumbKeys = r.crumbs.map((c, i) => r.key.split('/').slice(0, i).join('/'));
      return;
    }
    const r = await q('coll', { which: lib.mode }, true);
    if (!r.ok) return;
    lib.items = r.items;
    $('#libActions').innerHTML = r.items.length ? `<button class="btn small" data-la="add">Add all ${r.items.length}</button>` : '';
    libList.innerHTML = r.items.length ? r.items.map((t, i) => videoRow({ ...t, num: '' }, i)).join('') : `<div class="empty">${{ fav: 'No favourites yet.', recent: 'Nothing played yet.', most: 'No play counts yet.', live: 'No YouTube live channels yet — add them on the computer: Settings › YouTube.' }[lib.mode]}</div>`;
  }
  const libSearch = debounce(() => { lib.q = $('#libQ').value.trim(); libRender(); }, 300);
  $('#libQ').addEventListener('input', libSearch);
  $('#libQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#libQ').blur(); } });
  $('#libX').innerHTML = ic('x');
  $('#libX').addEventListener('click', () => { $('#libQ').value = ''; lib.q = ''; libRender(); });
  $('#libSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; $('#libQ').value = ''; lib.q = ''; lib.mode = b.dataset.c; if (lib.mode === 'folders') { lib.root = null; lib.key = ''; } libRender(); });
  function folderMenu(root, key, name) {
    sheet(name, [
      { label: 'Open', icon: 'folder', run: () => { lib.root = root; lib.key = key; libRender(); } },
      { label: 'Add this folder to the queue', icon: 'plus', run: () => q('addFolder', { root, key, how: 'add' }) },
      { label: 'Play this folder next', icon: 'playNext', run: () => q('addFolder', { root, key, how: 'next' }) },
      { label: 'Play this folder now', icon: 'play', run: () => q('addFolder', { root, key, how: 'play' }) },
    ], 'Includes the folders inside it');
  }
  libList.addEventListener('click', (e) => {
    const row = e.target.closest('.row'); if (!row) return;
    const menu = !!e.target.closest('[data-fmenu]');
    if (row.dataset.root !== undefined) {
      const name = row.querySelector('.name').textContent;
      if (menu) return folderMenu(row.dataset.root, '', name);
      lib.root = row.dataset.root; lib.key = ''; return libRender();
    }
    if (row.dataset.key !== undefined) {
      const name = row.querySelector('.name').textContent;
      if (menu) return folderMenu(lib.root, row.dataset.key, name);
      lib.key = row.dataset.key; return libRender();
    }
    const t = lib.items[+row.dataset.i]; if (t) videoActions(t, 'library');
  });
  $('#libCrumbs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-crumb]'); if (!b) return;
    if (b.dataset.crumb === '') { lib.root = null; lib.key = ''; } else lib.key = lib.crumbKeys[+b.dataset.crumb] || '';
    libRender();
  });
  $('#libActions').addEventListener('click', (e) => {
    const la = e.target.closest('[data-la]'), fa = e.target.closest('[data-fa]');
    if (la) q('add', { paths: lib.items.map((t) => t.path), how: 'add' });
    if (fa) q('addFolder', { root: lib.root, key: lib.key, how: fa.dataset.fa });
  });

  // ---------------- playlists ----------------
  let pls = [];
  async function loadPlaylists() {
    const r = await q('playlists', {}, true);
    if (!r.ok) return;
    pls = r.items || []; seen.pv = st.pv;
    $('#plList').innerHTML = pls.length ? pls.map((p, i) => `<div class="row" data-i="${i}"><span class="ico">${ic('save')}</span>
      <div class="t"><div class="name">${esc(p.name)}</div><div class="sub">${p.count} item${p.count === 1 ? '' : 's'}</div></div>
      <button class="rbtn" data-pl="append">Append</button><button class="rbtn" data-pl="load">Load</button></div>`).join('') : '<div class="empty">No saved playlists yet.<br>Save the queue above to make one.</div>';
  }
  $('#plList').addEventListener('click', (e) => {
    const row = e.target.closest('.row'); if (!row) return;
    const p = pls[+row.dataset.i]; if (!p) return;
    const b = e.target.closest('[data-pl]');
    const load = () => confirmSheet(`Replace the queue with “${p.name}”?`, `Load “${p.name}”`, () => q('playlistLoad', { name: p.name, replace: true }));
    if (b && b.dataset.pl === 'append') return q('playlistLoad', { name: p.name, replace: false });
    if (b && b.dataset.pl === 'load') return load();
    sheet(p.name, [
      { label: 'Append to the queue', icon: 'append', run: () => q('playlistLoad', { name: p.name, replace: false }) },
      { label: 'Load (replace the queue)', icon: 'load', run: load },
    ], `${p.count} items`);
  });
  const savePl = async () => {
    const name = $('#plName').value.trim();
    if (!name) return toast('Type a name for the playlist', true);
    const r = await q('playlistSave', { name });
    if (r.ok) { $('#plName').value = ''; loadPlaylists(); }
  };
  $('#plSave').addEventListener('click', savePl);
  $('#plName').addEventListener('keydown', (e) => { if (e.key === 'Enter') savePl(); });

  // ---------------- YouTube ----------------
  const segValue = (id) => $(`#${id} .on`)?.dataset.v;
  for (const id of ['ytMode', 'ytWhere']) $('#' + id).addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; $$(`#${id} button`).forEach((x) => x.classList.toggle('on', x === b)); });
  $('#ytAdd').addEventListener('click', async () => {
    const text = $('#ytText').value.trim();
    if (!text) return toast('Paste a YouTube link first', true);
    const b = $('#ytAdd'); b.disabled = true; b.textContent = 'Reading the links…';
    const r = await q('youtube', { text, mode: segValue('ytMode'), where: segValue('ytWhere') });
    b.disabled = false; b.textContent = 'Add to the queue';
    if (r.ok) $('#ytText').value = '';
  });

  // ---------------- video screen ----------------
  let options = null;
  const fill = (sel, list, val) => { sel.innerHTML = list.map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join(''); if (val !== undefined) sel.value = String(val); };
  async function loadOptions() {
    if (options) return options;
    const r = await q('options', {}, true);
    if (!r.ok) return null;
    options = r;
    fill($('#speed'), r.speeds, st.speed);
    fill($('#scrTrans'), r.transitions, st.trans); fill($('#scrFade'), r.fadeLens, st.fadeLen);
    fill($('#tSleep'), r.sleeps.filter((o) => o.value !== 'end'), '0');
    renderNow();
    return r;
  }
  async function loadScreen() {
    await loadOptions();
    const r = await q('devices', {}, true);
    if (r.ok) { fill($('#scrOut'), r.list.map((d) => ({ value: d.id, label: d.label })), r.out); }
    renderScreen();
  }
  function renderScreen() {
    fillPlayOn();
    $('#scrBlack').checked = !!st.black;
    $('#scrAuto').checked = !!st.auto;
    if (options) { $('#scrTrans').value = st.trans || 'cut'; $('#scrFade').value = String(st.fadeLen); }
  }
  $('#scrBlack').addEventListener('change', (e) => q('set', { what: 'black', value: e.target.checked }));
  $('#scrAuto').addEventListener('change', (e) => q('set', { what: 'auto', value: e.target.checked }));
  $('#scrTrans').addEventListener('change', (e) => q('set', { what: 'trans', value: e.target.value }));
  $('#scrFade').addEventListener('change', (e) => q('set', { what: 'fadeLen', value: e.target.value }));
  $('#scrOut').addEventListener('change', (e) => q('setDevice', { id: e.target.value }).then(loadScreen));

  // ---------------- sleep timer ----------------
  async function loadTimer() { await loadOptions(); renderTimer(); }
  function renderTimer() {
    const s = st.sleep;
    if (!s) $('#tLeft').textContent = 'Off';
    else if (s === 'end') $('#tLeft').textContent = 'After this video';
    $('#tEnd').classList.toggle('on', s === 'end');
    if (!s && $('#tSleep').options.length) $('#tSleep').value = '0';
  }
  $('#tSleep').addEventListener('change', (e) => q('set', { what: 'sleep', value: e.target.value }));
  $('#tEnd').addEventListener('click', () => q('set', { what: 'sleep', value: st.sleep === 'end' ? '0' : 'end' }));
  $('#tOff').addEventListener('click', () => q('set', { what: 'sleep', value: '0' }));

  // ---------------- Customize ----------------
  function openCustomize() {
    const box = $('#custBox');
    const check = (group, key, label) => `<label><input type="checkbox" data-g="${group}" data-k="${key}"${prefs[group][key] ? ' checked' : ''}>${esc(label)}</label>`;
    box.innerHTML = `<h3>Customize this remote</h3>
      <div class="note">Choose what this phone / tablet shows. Saved on this device only.</div>
      <div class="cust-row" style="margin-top:10px"><button class="btn" data-preset="full">Everything</button><button class="btn" data-preset="simple">Simple</button></div>
      <h4>Sections</h4><div class="cust-grid">${SECTIONS.slice(1).map(([id, l]) => check('sections', id, l)).join('')}</div>
      <h4>Now playing</h4><div class="cust-grid">${NOW_OPTS.map(([k, l]) => check('now', k, l)).join('')}</div>
      <h4>Layout</h4>
      <div class="note">Phone held upright</div>
      <div class="cust-row"><div class="seg" style="flex:1;margin-top:0" data-pref="combo"><button data-v="1"${prefs.combo ? ' class="on"' : ''}>Player + queue</button><button data-v="0"${!prefs.combo ? ' class="on"' : ''}>Player only</button></div></div>
      ${prefs.combo ? `<div class="cust-row" style="margin-top:8px"><div class="seg" style="flex:1;margin-top:0" data-pref="dock"><button data-v="bottom"${prefs.dock !== 'top' ? ' class="on"' : ''}>Player at bottom</button><button data-v="top"${prefs.dock === 'top' ? ' class="on"' : ''}>Player on top</button></div></div>` : ''}
      <div class="note" style="margin-top:8px">Phone sideways / tablet</div>
      <div class="cust-row"><div class="seg" style="flex:1;margin-top:0" data-pref="side"><button data-v="right"${prefs.side !== 'left' ? ' class="on"' : ''}>Player on right</button><button data-v="left"${prefs.side === 'left' ? ' class="on"' : ''}>Player on left</button></div></div>
      <h4>Look</h4>
      <div class="cust-row"><div class="seg" style="flex:1;margin-top:0" data-pref="theme"><button data-v="dark"${prefs.theme !== 'light' ? ' class="on"' : ''}>Dark</button><button data-v="light"${prefs.theme === 'light' ? ' class="on"' : ''}>Light</button></div></div>
      <div class="cust-row" style="margin-top:8px"><div class="seg" style="flex:1;margin-top:0" data-pref="names"><button data-v="0"${!prefs.names ? ' class="on"' : ''}>Icons only</button><button data-v="1"${prefs.names ? ' class="on"' : ''}>Show button names</button></div></div>
      <div class="cust-row" style="margin-top:8px"><div class="seg" style="flex:1;margin-top:0" data-pref="text">${[[1, 'Normal text'], [1.15, 'Large'], [1.3, 'Extra large']].map(([v, l]) => `<button data-v="${v}"${+prefs.text === v ? ' class="on"' : ''}>${l}</button>`).join('')}</div></div>
      ${st.version ? `<div class="note" style="margin-top:14px">BK Video Player ${esc(st.version)}</div>` : ''}
      <button class="sheet-cancel" data-close>Done</button>`;
    $('#cust').hidden = false;
  }
  $('#cust').addEventListener('click', (e) => {
    if (e.target === $('#cust') || e.target.closest('[data-close]')) { $('#cust').hidden = true; return; }
    const p = e.target.closest('[data-preset]');
    if (p) {
      const f = FULL();
      const look = Object.fromEntries(LOOK.map((k) => [k, prefs[k]]));
      prefs = p.dataset.preset === 'full' ? { ...f, ...look } : { ...f, ...SIMPLE, ...look };
      savePrefs(); applyPrefs(); openCustomize(); return;
    }
    const seg = e.target.closest('[data-pref] [data-v]');
    if (seg) {
      const k = seg.closest('[data-pref]').dataset.pref;
      prefs[k] = k === 'text' ? +seg.dataset.v : (k === 'names' || k === 'combo') ? seg.dataset.v === '1' : seg.dataset.v;
      savePrefs(); applyPrefs(); openCustomize();
    }
  });
  $('#cust').addEventListener('change', (e) => {
    const c = e.target.closest('input[data-g]'); if (!c) return;
    prefs[c.dataset.g][c.dataset.k] = c.checked;
    savePrefs(); applyPrefs();
  });
  $('#custBtn').innerHTML = ic('gear');
  $('#custBtn').addEventListener('click', openCustomize);

  // ---------------- start ----------------
  applyPrefs();
  setConn(false);
  connect();
  loadOptions();
})();
