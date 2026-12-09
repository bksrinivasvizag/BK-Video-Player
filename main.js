// BK Video Player — Electron main process (Windows + macOS)
const { app, BrowserWindow, ipcMain, dialog, shell, session, globalShortcut, screen, Menu, powerSaveBlocker, protocol } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { pathToFileURL } = require('url');
const { Media, PIC_COPY_EXT, getFfmpegPath } = require('./media');
const { YouTube, liveLinkOf, LIVE_PAGE_RE } = require('./youtube');
const updater = require('./updater');

const VIDEO_EXT = new Set(['.mp4', '.m4v', '.mov', '.qt', '.webm', '.mkv', '.ogv', '.ogm', '.avi', '.divx', '.xvid', '.wmv', '.asf',
  '.flv', '.f4v', '.mpg', '.mpeg', '.mpe', '.m2v', '.vob', '.ts', '.mts', '.m2ts', '.3gp', '.3g2', '.mxf', '.dv', '.rm', '.rmvb']);
const PIC_EXT = new Set(['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.gif', '.bmp', '.avif', '.tif', '.tiff']);
// TIFF pictures are shown from bkpic://local/<secret>?p=<path>, which answers with a PNG copy made by FFmpeg.
// The secret (random, kept in the settings) means only the app's own pages can ask for a picture —
// not the YouTube player page or anything it loads.
protocol.registerSchemesAsPrivileged([{ scheme: 'bkpic', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
function picToken() {
  if (!/^[0-9a-f]{32}$/.test(config.picToken || '')) { config.picToken = require('crypto').randomBytes(16).toString('hex'); saveConfigSoon(); }
  return config.picToken;
}
const picUrl = (p) => PIC_COPY_EXT.has(path.extname(p).toLowerCase()) ? `bkpic://local/${picToken()}?p=` + encodeURIComponent(p) : pathToFileURL(p).href;
const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'];

const isMac = process.platform === 'darwin';
const userDir = app.getPath('userData');
const configFile = path.join(userDir, 'config.json');
const playlistDir = path.join(userDir, 'playlists');

let win = null;          // control window (library, queue, preview, controls)
let outWin = null;       // the video itself (a window, or full screen on Screen 1 / 2 / …)
let outReady = false;
let outQueue = [];
let quitting = false;
let config = {};
let saveTimer = null;
let media = null;
let yt = null;
let ytLiveTimer = null;

// ---------- config persistence ----------
function loadConfig() {
  try { config = JSON.parse(fs.readFileSync(configFile, 'utf8')); } catch { config = {}; }
}
function writeConfigNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try {
    fs.mkdirSync(userDir, { recursive: true });
    fs.writeFileSync(configFile + '.tmp', JSON.stringify(config, null, 2));
    fs.renameSync(configFile + '.tmp', configFile);
  } catch (e) { console.error('config save failed', e); }
}
function saveConfigSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeConfigNow, 400);
}
const send = (ch, data) => { if (win && !win.isDestroyed()) win.webContents.send(ch, data); };

// ---------- videos ----------
function makeTrack(p, root) {
  const ext = path.extname(p);
  const r = root || path.dirname(p);
  const rel = path.relative(r, path.dirname(p));
  return {
    path: p,
    url: picUrl(p),
    name: path.basename(p, ext),
    ext: ext.slice(1).toUpperCase(),
    root: r,
    rootName: path.basename(r) || r,
    rel: rel === '.' ? '' : rel,
    kind: isPic(p) ? 'image' : 'video',
  };
}
// a YouTube live channel (its live page, …/channel/UC…/live or …/@name/live) as a list item (a playlist entry):
// the window turns it into what the channel streams live when it is played (liveCh: the channel's live page)
function channelLabel(url) { const m = /youtube\.com\/(?:channel\/|c\/|user\/)?([^/?#]+)\/live/i.exec(String(url || '')); return m ? decodeURIComponent(m[1]) : 'YouTube live'; }
function channelTrack(url, name) {
  const link = liveLinkOf(url);
  return { path: link, url: link, liveCh: link, name: name || channelLabel(link), ext: 'LIVE', root: 'YouTube', rootName: 'YouTube', rel: 'live channel', kind: 'channel' };
}
const isLivePage = (p) => LIVE_PAGE_RE.test(String(p || ''));
const isVideo = (p) => VIDEO_EXT.has(path.extname(p).toLowerCase());
// a TIFF needs FFmpeg to be shown: without it, it isn't offered at all
const isPic = (p) => { const e = path.extname(p).toLowerCase(); return PIC_EXT.has(e) && (!PIC_COPY_EXT.has(e) || !!getFfmpegPath()); };
// pictures can be switched off in Settings (files added by hand are always accepted)
const inLibrary = (p) => isVideo(p) || (config.pictures !== false && isPic(p));
const isMedia = (p) => isVideo(p) || isPic(p);

async function scanFolder(root) {
  const out = [];
  async function walk(dir, depth) {
    if (depth > 25) return;
    let entries;
    try { entries = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name.startsWith('.') || e.name.startsWith('$')) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full, depth + 1);
      else if (e.isFile() && inLibrary(e.name)) out.push(makeTrack(full, root));
    }
  }
  await walk(root, 0);
  const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  out.sort((a, b) => coll.compare(a.rel, b.rel) || coll.compare(a.name, b.name));
  return out;
}

// ---------- control window ----------
function onScreen(b) {
  return screen.getAllDisplays().some(d => {
    const a = d.workArea;
    return b.x < a.x + a.width - 50 && b.x + b.width > a.x + 50 && b.y < a.y + a.height - 50 && b.y + b.height > a.y;
  });
}
function createWindow() {
  quitting = false;
  const b = config.bounds || {};
  let bounds = { width: b.width || 1280, height: b.height || 820, x: b.x, y: b.y };
  if (bounds.x !== undefined && !onScreen(bounds)) { delete bounds.x; delete bounds.y; }

  win = new BrowserWindow({
    ...bounds,
    minWidth: 360,
    minHeight: 300,
    title: 'BK Video Player',
    icon: path.join(__dirname, 'renderer', 'icon.png'),
    backgroundColor: '#0f1117',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  if (b.maximized) win.maximize();

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  // Settings opens as its own movable window
  win.webContents.setWindowOpenHandler(({ frameName }) => {
    if (frameName !== 'vpSettings') return { action: 'deny' };
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        parent: win, title: 'Settings — BK Video Player', minWidth: 360, minHeight: 300,
        autoHideMenuBar: true, backgroundColor: '#171a23', icon: path.join(__dirname, 'renderer', 'icon.png'),
        minimizable: false, fullscreenable: false,
        webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
      },
    };
  });
  win.webContents.on('did-create-window', (child) => {
    child.setMenu(null);
    child.webContents.setZoomFactor(win.webContents.getZoomFactor());
  });
  win.webContents.on('did-finish-load', () => {
    if (pendingOpen.length) { const f = pendingOpen; pendingOpen = []; setTimeout(() => openFiles(f), 800); }
  });

  const rememberBounds = () => {
    if (!win || win.isDestroyed()) return;
    config.bounds = { ...(win.isMaximized() || win.isFullScreen() ? config.bounds : win.getBounds()), maximized: win.isMaximized() };
    saveConfigSoon();
  };
  win.on('resize', rememberBounds);
  win.on('move', rememberBounds);
  win.on('maximize', rememberBounds);
  win.on('unmaximize', rememberBounds);
  win.on('close', () => { quitting = true; });
  win.on('closed', () => { win = null; if (outWin && !outWin.isDestroyed()) outWin.destroy(); });
}

// =====================================================================
//  VIDEO SCREEN — plays in a window, or full screen on Screen 1 / 2 / …
//  Full screen = always on top, no cursor, clicks do nothing (or pass through).
// =====================================================================
function displays() {
  const prim = screen.getPrimaryDisplay();
  const all = screen.getAllDisplays().slice().sort((a, b) =>
    (b.id === prim.id) - (a.id === prim.id) || a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y);
  return all.map((d, i) => ({
    id: d.id, n: i + 1, primary: d.id === prim.id,
    label: (d.label && d.label.trim()) || (d.internal ? 'Built-in display' : d.id === prim.id ? 'Main display' : `Display ${i + 1}`),
    width: Math.round(d.bounds.width * d.scaleFactor), height: Math.round(d.bounds.height * d.scaleFactor),
    bounds: d.bounds,
  }));
}
// playOn = { mode: 'window' } | { mode: 'screen', id, n }
let outStatus = { mode: 'window', visible: false };
let outPlacingUntil = 0;   // window moves before this time are the app's own (not saved as the user's window size)
let wanted = null;   // a screen that was unplugged — go back to it when it returns

function findDisplay(sel) {
  const list = displays();
  return list.find(d => d.id === sel.id) || (sel.n ? list.find(d => d.n === sel.n && d.n > 1) : null) || null;
}
function sendStatus() { send('out:status', outStatus); }

function createOutWin() {
  outReady = false;
  outWin = new BrowserWindow({
    width: 960, height: 540, minWidth: 240, minHeight: 135,
    show: false, frame: false, backgroundColor: '#000000', title: 'BK Video Player — Video',
    icon: path.join(__dirname, 'renderer', 'icon.png'),
    fullscreenable: true, enableLargerThanScreen: true, hasShadow: true,
    webPreferences: {
      preload: path.join(__dirname, 'output-preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required',
    },
  });
  outWin.setMenu(null);
  outWin.loadFile(path.join(__dirname, 'renderer', 'output.html'));
  outWin.webContents.on('did-finish-load', () => {
    outReady = true;
    outWin.webContents.send('cmd', { cmd: 'settings', ...outSettings() });
    outWin.webContents.send('cmd', { cmd: 'mode', mode: outStatus.mode });
    winState();
    const q = outQueue; outQueue = [];
    q.forEach(c => outWin.webContents.send('cmd', c));
  });
  outWin.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    closeOut();
  });
  const rememberOut = () => {
    if (Date.now() < outPlacingUntil) return;          // the app itself is moving it (leaving a screen), not the user
    if (!outWin || outWin.isDestroyed() || outStatus.mode !== 'window' || outWin.isFullScreen() || outWin.isSimpleFullScreen?.()) return;
    config.outBounds = outWin.getBounds(); saveConfigSoon();
  };
  outWin.on('resize', rememberOut);
  outWin.on('move', rememberOut);
  for (const ev of ['enter-full-screen', 'leave-full-screen', 'maximize', 'unmaximize']) outWin.on(ev, () => setTimeout(winState, 50));
  outWin.on('closed', () => { outWin = null; outReady = false; });
  applyPlayOn(false);
}
// full screen / maximised in window mode: the video window shows its own Exit and Close buttons,
// and Esc in either window brings it back (on a Mac the menu bar would cover a button at the top)
function isOutFull() {
  return !!outWin && !outWin.isDestroyed() && (outWin.isFullScreen() || (isMac && outWin.isSimpleFullScreen()));
}
function winState() {
  if (!outWin || outWin.isDestroyed()) return;
  const full = outStatus.mode === 'window' && isOutFull();
  const max = outStatus.mode === 'window' && !full && outWin.isMaximized();
  if (outReady) outWin.webContents.send('cmd', { cmd: 'winstate', full, max });
  if (outStatus.full !== full) { outStatus.full = full; sendStatus(); }
}
function exitOutFull() {
  if (!outWin || outWin.isDestroyed()) return;
  if (isMac && outWin.isSimpleFullScreen()) outWin.setSimpleFullScreen(false);
  if (outWin.isFullScreen()) outWin.setFullScreen(false);
  if (outWin.isMaximized()) outWin.unmaximize();
  setTimeout(winState, 50);
}
function ensureOut() { if (!outWin || outWin.isDestroyed()) createOutWin(); return outWin; }
function outCmd(c) {
  ensureOut();
  if (outReady) outWin.webContents.send('cmd', c); else outQueue.push(c);
}
function outSettings() {
  return {
    between: config.between || 'black', logo: config.logo || '', fit: config.fit || 'contain',
    mouseMode: config.mouseMode || 'lock',
    transition: config.transition === 'fade' ? 'fade' : 'cut', fadeDur: config.fadeDur || 1,
    ytBase: yt ? yt.base : '',
    imageFit: config.imageFit || 'contain', imageBg: config.imageBg || 'black',
    logoFit: config.logoFit || 'contain', logoBg: config.logoBg || 'black',
  };
}
// while the video screen is open the display must not sleep or start the screen saver
// (Chromium only does this by itself for a playing video with sound — not for pictures or a paused video)
let awakeId = -1;
function keepAwake(on) {
  if (on && awakeId < 0) awakeId = powerSaveBlocker.start('prevent-display-sleep');
  if (!on && awakeId >= 0) { try { powerSaveBlocker.stop(awakeId); } catch {} awakeId = -1; }
}
function showOut() {
  ensureOut();
  keepAwake(true);
  if (!outWin.isVisible()) {
    outWin.showInactive();          // never take the keyboard away from the control window
    if (outStatus.mode === 'screen') placeOnScreen();
  }
  outStatus.visible = true; sendStatus();
}
function hideOut() {
  if (outWin && !outWin.isDestroyed()) {
    if (isMac && outWin.isSimpleFullScreen()) outWin.setSimpleFullScreen(false);
    if (outWin.isFullScreen()) outWin.setFullScreen(false);
    outWin.hide();
  }
  keepAwake(false);
  outStatus.visible = false; sendStatus();
}
// ✕ on the video window: pause as well, so a hidden video doesn't keep playing with sound
function closeOut() {
  if (outWin && !outWin.isDestroyed() && outReady) outWin.webContents.send('cmd', { cmd: 'pause' });
  hideOut();
  send('out:event', { type: 'closed' });
}
function windowBounds() {
  let b = config.outBounds;
  if (b && onScreen(b)) return b;
  const d = win ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  const w = Math.min(960, Math.round(d.workArea.width * 0.6)), h = Math.round(w * 9 / 16);
  return { x: d.workArea.x + Math.round((d.workArea.width - w) / 2), y: d.workArea.y + Math.round((d.workArea.height - h) / 2), width: w, height: h };
}
function placeOnScreen() {
  const d = findDisplay(outStatus);
  if (!d || !outWin || outWin.isDestroyed()) return;
  const b = d.bounds;
  if (isMac) {
    if (outWin.isSimpleFullScreen()) {
      // already covering that screen: switching full screen off and on again hides / shows the menu bar
      // and Dock, which changes the screen's work area and sends another display change (an endless loop)
      const c = outWin.getBounds();
      if (c.x === b.x && c.y === b.y && c.width === b.width && c.height === b.height) return;
      outWin.setSimpleFullScreen(false);
    }
    outWin.setBounds(b);
    outWin.setSimpleFullScreen(true);     // covers the menu bar and Dock without opening a new Space
  } else {
    outWin.setBounds(b);
    setTimeout(() => { if (outWin && !outWin.isDestroyed() && outStatus.mode === 'screen') outWin.setBounds(b); }, 80);   // screens with different scaling
  }
}
function applyFlags() {
  if (!outWin || outWin.isDestroyed()) return;
  const screenMode = outStatus.mode === 'screen';
  const mm = config.mouseMode || 'lock';
  if (screenMode) {
    outWin.setAlwaysOnTop(true, 'screen-saver');
    if (isMac) outWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    outWin.setSkipTaskbar(true);
    outWin.setFocusable(false);                         // clicks never take focus from the control window
    outWin.setIgnoreMouseEvents(mm === 'pass');
    outWin.setResizable(false);
  } else {
    outWin.setIgnoreMouseEvents(false);
    outWin.setFocusable(true);
    outWin.setSkipTaskbar(false);
    outWin.setResizable(true);
    if (isMac) outWin.setVisibleOnAllWorkspaces(false);
    outWin.setAlwaysOnTop(!!config.keepOnTop, 'floating');
  }
}
function applyPlayOn(notify = true) {
  const want = config.playOn || { mode: 'window' };
  let d = want.mode === 'screen' ? findDisplay(want) : null;
  if (want.mode === 'screen' && !d) { wanted = want; }
  const coversApp = !!(d && win && !win.isDestroyed() && screen.getDisplayMatching(win.getBounds()).id === d.id);
  outStatus = d ? { mode: 'screen', id: d.id, n: d.n, label: d.label, visible: outStatus.visible, coversApp }
                : { mode: 'window', visible: outStatus.visible, missing: want.mode === 'screen' ? want.n : undefined };
  if (!outWin || outWin.isDestroyed()) { if (notify) sendStatus(); return; }
  if (outStatus.mode === 'screen') {
    applyFlags();
    if (outWin.isVisible()) placeOnScreen();
  } else {
    const wb = windowBounds();                 // read the saved size before anything below can change it
    outPlacingUntil = Date.now() + 1000;
    const wasFull = isMac && outWin.isSimpleFullScreen();
    if (wasFull) outWin.setSimpleFullScreen(false);
    if (outWin.isFullScreen()) outWin.setFullScreen(false);
    applyFlags();
    outWin.setBounds(wb);
    // macOS puts back the screen-sized frame a moment after simple full screen ends → set the window size again
    if (wasFull) for (const ms of [150, 450]) setTimeout(() => { if (outWin && !outWin.isDestroyed() && outStatus.mode === 'window') outWin.setBounds(wb); }, ms);
  }
  if (outReady) outWin.webContents.send('cmd', { cmd: 'mode', mode: outStatus.mode });
  outStatus.full = false;
  setTimeout(winState, 60);
  if (notify) sendStatus();
}
function setPlayOn(sel) {
  wanted = null;
  if (sel.mode === 'screen') {
    const d = findDisplay(sel);
    config.playOn = d ? { mode: 'screen', id: d.id, n: d.n } : { mode: 'window' };
  } else config.playOn = { mode: 'window' };
  saveConfigSoon();
  applyPlayOn();
  return outStatus;
}
// Only screens being added, removed, moved, resized or rescaled matter. The work area (menu bar, Dock,
// taskbar) is left out on purpose: the video going full screen changes it, and reacting to that would
// place the video again, change it again… (the Screen 2 freeze on macOS).
let displaysSig = '';
const displaysSignature = () => JSON.stringify(screen.getAllDisplays().map(d => [d.id, d.bounds, d.scaleFactor, d.rotation]));
let displaysTimer = null, displaysForce = false;
// force: a screen was added or removed — handle it even if the list looks the same again by now
// (a quick unplug / replug may have moved the video window)
function displaysChangedSoon(ms, force) {
  if (force) displaysForce = true;
  clearTimeout(displaysTimer);                 // one timer: a burst of events gives one update
  displaysTimer = setTimeout(() => { displaysTimer = null; onDisplaysChanged(); }, ms);
}
function onDisplaysChanged() {
  const sig = displaysSignature(), force = displaysForce;
  displaysForce = false;
  if (sig === displaysSig && !force) return;
  displaysSig = sig;
  const list = displays();
  // the screen we were showing on was unplugged → keep playing in a window
  if (outStatus.mode === 'screen' && !list.some(d => d.id === outStatus.id)) {
    wanted = config.playOn;
    applyPlayOn();
    send('out:event', { type: 'screenLost', n: wanted && wanted.n });
  } else if (wanted) {
    const d = findDisplay(wanted);
    if (d) { config.playOn = { mode: 'screen', id: d.id, n: d.n }; wanted = null; applyPlayOn(); send('out:event', { type: 'screenBack', n: d.n }); }
  } else if (outStatus.mode === 'screen' && outWin && outWin.isVisible()) placeOnScreen();
  send('displays:changed', list.map(({ bounds, ...d }) => d));
  sendStatus();
}

// ---------- global shortcuts (work while the app is in the background) ----------
const GLOBAL_KEYS = {
  'CommandOrControl+Alt+Space': 'toggle',
  'CommandOrControl+Alt+Right': 'next',
  'CommandOrControl+Alt+Left': 'prev',
  'CommandOrControl+Alt+Up': 'volUp',
  'CommandOrControl+Alt+Down': 'volDown',
  'CommandOrControl+Alt+B': 'black',
  'CommandOrControl+Alt+W': 'toWindow',
  'CommandOrControl+Alt+T': 'take',
};
// returns the keys another app already holds (register() gives false for those, e.g. BK Audio Player)
let shortcutsTaken = [];
function applyGlobalShortcuts(enabled) {
  globalShortcut.unregisterAll();
  shortcutsTaken = [];
  if (!enabled) return shortcutsTaken;
  for (const [acc, cmd] of Object.entries(GLOBAL_KEYS)) {
    let ok = false;
    try { ok = globalShortcut.register(acc, () => send('command', cmd)); } catch {}
    if (!ok) shortcutsTaken.push(acc);
  }
  return shortcutsTaken;
}

// ---------- IPC ----------
ipcMain.handle('config:get', () => config);
ipcMain.on('config:set', (_e, partial) => { Object.assign(config, partial); saveConfigSoon(); });

ipcMain.handle('folders:pick', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Add video folders', properties: ['openDirectory', 'multiSelections'] });
  return r.canceled ? [] : r.filePaths;
});
ipcMain.handle('library:scan', async (_e, root) => {
  try { if (!(await fsp.stat(root)).isDirectory()) return null; } catch { return null; }   // drive / folder not available
  return scanFolder(root);
});
ipcMain.handle('tracks:fromPaths', async (_e, paths) => {
  const out = [];
  for (const p of paths || []) {
    if (isLivePage(p)) { out.push(channelTrack(p)); continue; }     // a YouTube live channel
    try { if ((await fsp.stat(p)).isFile() && isMedia(p)) out.push(makeTrack(p)); } catch {}
  }
  return out;
});
// dropped items: folders become library folders, files go to the queue
ipcMain.handle('paths:classify', async (_e, paths) => {
  const folders = [], tracks = [];
  for (const p of paths || []) {
    try {
      const st = await fsp.stat(p);
      if (st.isDirectory()) folders.push(p);
      else if (st.isFile() && isMedia(p)) tracks.push(makeTrack(p));
    } catch {}
  }
  return { folders, tracks };
});
ipcMain.handle('shell:reveal', (_e, p) => shell.showItemInFolder(p));
ipcMain.handle('display:info', () => {
  const d = win ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  return { width: d.workAreaSize.width, height: d.workAreaSize.height, scale: d.scaleFactor };
});
ipcMain.handle('shell:openFolder', (_e, p) => shell.openPath(p));

// start with Windows / open at login (same registry name the installer uses)
const LOGIN_OPTS = process.platform === 'win32' ? { name: 'BK Video Player' } : {};
ipcMain.handle('login:get', () => app.getLoginItemSettings(LOGIN_OPTS).openAtLogin);
ipcMain.handle('login:set', (_e, on) => { app.setLoginItemSettings({ ...LOGIN_OPTS, openAtLogin: !!on }); return true; });

// new versions (updater.js): automatic checks can be switched off in Settings
const updateInfo = () => ({ ...updater.info(), on: config.autoUpdate !== false });
ipcMain.handle('update:get', () => updateInfo());
ipcMain.handle('update:set', (_e, on) => { config.autoUpdate = !!on; saveConfigSoon(); updater.schedule(!!on); return updateInfo(); });
ipcMain.handle('update:check', async () => { await updater.check(); return updateInfo(); });
ipcMain.handle('update:install', () => updater.install(() => { quitting = true; }));

// watch library folders so new / removed videos show up without a manual rescan
const watchers = new Map();
const watchTimers = new Map();
ipcMain.handle('library:watch', (_e, roots) => {
  roots = Array.isArray(roots) ? roots : [];
  for (const [r, w] of watchers) if (!roots.includes(r)) { try { w.close(); } catch {} watchers.delete(r); }
  for (const r of roots) {
    if (watchers.has(r)) continue;
    try {
      const w = fs.watch(r, { recursive: true }, (_type, file) => {
        const f = file ? String(file) : '';
        if (f && path.extname(f) && !inLibrary(f)) return;
        clearTimeout(watchTimers.get(r));
        watchTimers.set(r, setTimeout(() => { watchTimers.delete(r); send('library:changed', r); }, 2000));
      });
      w.on('error', () => { try { w.close(); } catch {} watchers.delete(r); });
      watchers.set(r, w);
    } catch { /* folder missing or not watchable (e.g. some network drives) */ }
  }
  return true;
});
ipcMain.handle('shortcuts:set', (_e, enabled) => applyGlobalShortcuts(enabled));
ipcMain.handle('shortcuts:taken', () => shortcutsTaken);

// playlists (stored as JSON in the app's data folder)
const safeName = (n) => String(n).replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 100) || 'Playlist';
ipcMain.handle('playlists:list', async () => {
  await fsp.mkdir(playlistDir, { recursive: true });
  const files = (await fsp.readdir(playlistDir)).filter(f => f.endsWith('.json'));
  const list = [];
  for (const f of files) {
    try {
      const d = JSON.parse(await fsp.readFile(path.join(playlistDir, f), 'utf8'));
      list.push({ name: d.name || f.slice(0, -5), count: (d.paths || []).length, saved: d.saved || 0 });
    } catch {}
  }
  return list.sort((a, b) => b.saved - a.saved);
});
ipcMain.handle('playlists:save', async (_e, name, paths, starts, durs, fits, names) => {
  await fsp.mkdir(playlistDir, { recursive: true });
  await fsp.writeFile(path.join(playlistDir, safeName(name) + '.json'), JSON.stringify({ name, saved: Date.now(), paths, starts, durs, fits, names: names || {} }, null, 2));
  return true;
});
ipcMain.handle('playlists:load', async (_e, name) => {
  const d = JSON.parse(await fsp.readFile(path.join(playlistDir, safeName(name) + '.json'), 'utf8'));
  const out = [];
  const names = d.names || {};
  for (const [k, p] of (d.paths || []).entries()) {
    if (isLivePage(p)) { out.push(channelTrack(p, names[p])); continue; }      // a YouTube live channel
    try {
      await fsp.access(p);
      const t = makeTrack(p);
      if (d.starts && d.starts[k]) t.startAt = d.starts[k];
      if (t.kind === 'image' && d.durs && d.durs[k] !== null && d.durs[k] !== undefined) t.imgDur = d.durs[k];   // picture's own "Show for"
      if (t.kind === 'image' && d.fits && d.fits[k]) t.imgFit = d.fits[k];                                       // and "Size"
      out.push(t);
    } catch {}
  }
  return { tracks: out, missing: (d.paths || []).length - out.length };
});
ipcMain.handle('playlists:delete', async (_e, name) => {
  await fsp.unlink(path.join(playlistDir, safeName(name) + '.json')).catch(() => {});
  return true;
});

// M3U import / export
ipcMain.handle('m3u:export', async (_e, paths, suggested) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Export playlist', defaultPath: safeName(suggested || 'Playlist') + '.m3u8',
    filters: [{ name: 'M3U Playlist', extensions: ['m3u8', 'm3u'] }],
  });
  if (r.canceled || !r.filePath) return false;
  await fsp.writeFile(r.filePath, '#EXTM3U\n' + paths.join('\n') + '\n', 'utf8');
  return true;
});
ipcMain.handle('m3u:import', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Import playlist', properties: ['openFile'],
    filters: [{ name: 'M3U Playlist', extensions: ['m3u8', 'm3u'] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const file = r.filePaths[0];
  const base = path.dirname(file);
  const lines = (await fsp.readFile(file, 'utf8')).split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  const out = [];
  for (let l of lines) {
    if (isLivePage(l)) { out.push(channelTrack(l)); continue; }     // a YouTube live channel
    if (l.startsWith('file://')) { try { l = require('url').fileURLToPath(l); } catch { continue; } }
    const p = path.isAbsolute(l) ? l : path.resolve(base, l);
    try { await fsp.access(p); if (isMedia(p)) out.push(makeTrack(p)); } catch {}
  }
  return { name: path.basename(file, path.extname(file)), tracks: out, missing: lines.length - out.length };
});

// ---- media: details, thumbnails, conversion ----
ipcMain.handle('media:info', (_e, p, urgent) => media.getInfo(p, urgent));
ipcMain.handle('media:prepare', (_e, p, opts) => media.prepare(p, opts || {}));
ipcMain.handle('media:caps', (_e, caps) => { Object.assign(media.caps, caps || {}); return { ffmpeg: media.available }; });
ipcMain.handle('media:cacheSize', () => media.cacheSize());
ipcMain.handle('media:clearCache', (_e, keepUrls) => media.clearCache(Array.isArray(keepUrls) ? keepUrls : []));

// ---- YouTube ----
const ytDefaultDir = () => path.join(app.getPath('videos'), 'BK Video Player', 'YouTube');
ipcMain.handle('yt:base', () => (yt ? yt.base : ''));
ipcMain.handle('yt:resolve', (_e, link) => yt.resolve(link));
// a channel's live page: what it streams live now ({ link, id, title, channel, live, upcoming } or { error })
ipcMain.handle('yt:liveNow', async (_e, url) => { try { return await yt.liveNow(url); } catch (e) { return { error: String(e && e.message || e) }; } });

// ---- Scheduler: videos at set times (scheduler.js decides when; the window plays them) — as in BK Audio Player ----
const { Scheduler } = require('./scheduler');
let scheduler = null;          // made when the app is ready (it needs the Videos folder)
function makeScheduler() {
  scheduler = new Scheduler({
    cfg: {
      get: (k, d) => (config[k] === undefined ? d : config[k]),
      set: (o) => { Object.assign(config, o); saveConfigSoon(); },
      saveNow: () => writeConfigNow(),
    },
    notify: (ev) => send('sched:event', ev),
    folder: path.join(app.getPath('videos'), 'BK Video Player', 'Scheduled'),
  });
}
const schedOk = (fn) => (scheduler ? fn() : { ok: false, error: 'The Scheduler is starting — try again in a moment' });
ipcMain.handle('sched:list', () => schedOk(() => scheduler.list()));
ipcMain.handle('sched:soon', () => (scheduler ? (scheduler.refreshSoon(), scheduler.soon) : []));
ipcMain.handle('sched:save', (_e, item) => schedOk(() => scheduler.upsert(item)));
ipcMain.handle('sched:delete', (_e, id) => schedOk(() => scheduler.remove(String(id))));
ipcMain.handle('sched:enable', (_e, id, on) => schedOk(() => scheduler.setEnabled(String(id), !!on)));
ipcMain.handle('sched:on', (_e, on) => schedOk(() => scheduler.setOn(!!on)));
ipcMain.handle('sched:runNow', (_e, id) => schedOk(() => scheduler.runNow(String(id))));
ipcMain.handle('sched:whereOf', (_e, paths) => (scheduler ? scheduler.whereOf(Array.isArray(paths) ? paths.map(String) : []) : []));
ipcMain.handle('sched:pickFiles', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Add videos and pictures to the schedule', properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Videos and pictures', extensions: [...VIDEO_EXT, ...PIC_EXT].map(e => e.slice(1)) }, { name: 'All files', extensions: ['*'] }] });
  return r.canceled ? [] : r.filePaths;
});
ipcMain.handle('sched:openFolder', async () => { if (!scheduler) return ''; const f = scheduler.folder; await fsp.mkdir(f, { recursive: true }).catch(() => {}); return shell.openPath(f); });
ipcMain.handle('yt:download', (_e, link, opts) => yt.download(link, { dir: (opts && opts.dir) || ytDefaultDir(), quality: opts && opts.quality }));
ipcMain.handle('yt:cancel', (_e, job) => yt.cancel(job));
ipcMain.handle('yt:defaultDir', () => ytDefaultDir());
ipcMain.handle('yt:pickDir', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Folder for YouTube downloads', properties: ['openDirectory', 'createDirectory'] });
  return r.canceled ? '' : r.filePaths[0];
});
ipcMain.handle('yt:status', async () => ({ installed: yt.installed, version: await yt.version().catch(() => '') }));
ipcMain.handle('yt:update', async () => { try { return await yt.update(); } catch (e) { return e.message; } });

// ---- remote control (Stream Deck / phone), as in BK Audio Player ----
const remote = require('./remote');
const REMOTE_PORT = 8766;     // BK Audio Player uses 8765: both apps can run on one PC
const remoteSend = (cmd, arg) => { if (win && !win.isDestroyed()) win.webContents.send('command', cmd, arg); };
// the phone / tablet page asks the player (queue, search, playlists, actions…): passed to the window, answer back
const remoteWaiting = new Map();
let remoteReqId = 0;
function remoteAsk(name, params) {
  return new Promise((resolve) => {
    if (!win || win.isDestroyed()) return resolve({ ok: false, error: 'BK Video Player is not open' });
    const id = ++remoteReqId;
    const timer = setTimeout(() => { remoteWaiting.delete(id); resolve({ ok: false, error: 'no answer from the player' }); }, name === 'youtube' ? 120000 : 15000);
    remoteWaiting.set(id, (r) => { clearTimeout(timer); resolve(r); });
    win.webContents.send('remote:req', id, name, params);
  });
}
ipcMain.on('remote:res', (_e, id, r) => { const done = remoteWaiting.get(id); if (done) { remoteWaiting.delete(id); done(r); } });
function remoteConfig() {
  const r = config.remote || {};
  if (!r.key) r.key = String(Math.floor(1000 + Math.random() * 9000));
  if (!r.port) r.port = REMOTE_PORT;
  config.remote = r; saveConfigSoon();
  return r;
}
ipcMain.handle('remote:get', () => ({ ...remoteConfig(), ...remote.status() }));
ipcMain.handle('remote:set', async (_e, opts = {}) => {
  const r = remoteConfig();
  if (opts.key !== undefined) {                 // a key the user typed: 4 to 20 letters or numbers (safe in a link)
    const k = String(opts.key).trim();
    if (!/^[A-Za-z0-9]{4,20}$/.test(k)) return { ...r, ...remote.status(), keyError: 'Use 4 to 20 letters or numbers (no spaces or other signs).' };
    r.key = k;
  }
  if (opts.newKey) r.key = String(Math.floor(1000 + Math.random() * 9000));
  if (opts.on !== undefined) r.on = !!opts.on;
  if (opts.lan !== undefined) r.lan = !!opts.lan;
  if (opts.port !== undefined && Number(opts.port) > 0) r.port = Number(opts.port);
  if (opts.net !== undefined) r.net = String(opts.net);   // the network picked for the phone link / QR code
  config.remote = r; saveConfigSoon();
  if (Object.keys(opts).length === 1 && opts.net !== undefined) return { ...r, ...remote.status() };   // only the network: no restart
  if (!r.on) { await remote.stop(); return { ...r, on: false }; }
  const st = await remote.start({ port: r.port, lan: !!r.lan, key: r.key }, remoteSend, remoteAsk);
  if (!st.on) { r.on = false; config.remote = r; saveConfigSoon(); }
  return { ...r, ...st };
});
ipcMain.on('remote:state', (_e, s) => remote.setState(s));
ipcMain.on('remote:toast', (_e, msg) => remote.toast(msg));   // the player's messages, also shown on the phones
// QR code (SVG) for the phone link in Settings, made here: nothing goes to the internet
ipcMain.handle('remote:qr', (_e, text) => require('qrcode').toString(String(text || '').slice(0, 400),
  { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } }));
ipcMain.handle('clipboard:write', (_e, text) => { require('electron').clipboard.writeText(String(text || '')); return true; });
// on at the last start → on again; stopped when the app quits
// (a timer: app.whenReady()'s own handler further down reads the settings first)
app.whenReady().then(() => setTimeout(() => {
  if (!config.remote || !config.remote.on) return;
  const r = remoteConfig();
  remote.start({ port: r.port, lan: !!r.lan, key: r.key }, remoteSend, remoteAsk).then((st) => { if (!st.on) console.error('remote control:', st.error); });
}, 0));
app.on('will-quit', () => { remote.stop(); });

// ---- video screen ----
ipcMain.on('out:cmd', (_e, c) => {
  if (!c) return;
  if (c.cmd === 'load' && c.autoplay !== false) showOut();
  if (c.cmd === 'play') showOut();
  outCmd(c);
});
ipcMain.handle('out:playOn', (_e, sel) => setPlayOn(sel || { mode: 'window' }));
ipcMain.handle('out:status', () => outStatus);
ipcMain.handle('out:show', () => { showOut(); return outStatus; });
ipcMain.handle('out:hide', () => { hideOut(); return outStatus; });
ipcMain.handle('out:exitFull', () => { exitOutFull(); return outStatus; });
ipcMain.handle('displays:list', () => displays().map(({ bounds, ...d }) => d));
ipcMain.handle('out:settings', (_e, s) => {
  for (const k of ['between', 'logo', 'fit', 'mouseMode', 'keepOnTop', 'transition', 'fadeDur', 'imageFit', 'imageBg', 'logoFit', 'logoBg']) if (s && k in s) config[k] = s[k];
  saveConfigSoon();
  applyFlags();
  if (outReady) outWin.webContents.send('cmd', { cmd: 'settings', ...outSettings() });
  return true;
});
ipcMain.handle('dialog:pickImage', async (_e, title) => {
  const r = await dialog.showOpenDialog(win, { title: typeof title === 'string' && title ? title.slice(0, 120) : 'Choose a picture to show between videos', properties: ['openFile'], filters: [{ name: 'Pictures', extensions: IMAGE_EXT }] });
  return r.canceled || !r.filePaths[0] ? '' : pathToFileURL(r.filePaths[0]).href;
});
// from the video screen
ipcMain.on('outwin:event', (_e, ev) => {
  if (ev && ev.type === 'ytLive') {
    clearInterval(ytLiveTimer); ytLiveTimer = null;
    if (ev.on) ytLiveTimer = setInterval(async () => {
      if (!outWin || outWin.isDestroyed() || !outWin.isVisible()) return;
      try { const img = await outWin.webContents.capturePage(); send('out:frame', img.resize({ width: 192 }).toDataURL()); } catch {}
    }, 1000);
    return;
  }
  send('out:event', ev);
});
ipcMain.on('outwin:frame', (_e, url) => send('out:frame', url));
ipcMain.on('outwin:key', (_e, k) => send('out:key', k));
ipcMain.on('outwin:ctl', (_e, action) => {
  if (!outWin || outStatus.mode !== 'window') return;
  if (action === 'close') closeOut();
  if (action === 'fullscreen') {
    if (isOutFull() || outWin.isMaximized()) exitOutFull();
    else {
      if (isMac) outWin.setSimpleFullScreen(true); else outWin.setFullScreen(true);
      outWin.focus();                       // so Esc works straight away in the video window
      setTimeout(winState, 50);
    }
  }
  if (action === 'exitFullscreen') exitOutFull();
});

// ---------- pages stay put ----------
// No window's page can be replaced by another one: a link or file dropped on a window, or a link in
// the YouTube player, would otherwise load in its place (and a website would get the app's bridge).
// No page opens windows of its own either; the control window allows Settings (createWindow).
app.on('web-contents-created', (_e, wc) => {
  wc.on('will-navigate', (e) => e.preventDefault());
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
});

// Permissions: the app's own pages may list and switch sound cards; nothing else is granted
// (no camera, microphone, location, notifications or opening other apps — not for YouTube either).
const OWN_PAGE_OK = new Set(['media', 'speaker-selection', 'clipboard-sanitized-write']);
const ANY_PAGE_OK = new Set(['fullscreen', 'mediaKeySystem']);   // YouTube's player may need protected media
const isOwnPage = (u) => /^file:/i.test(String(u || ''));
const permissionOk = (permission, url) => ANY_PAGE_OK.has(permission) || (OWN_PAGE_OK.has(permission) && isOwnPage(url));

// ---------- only one copy of the app; extra launches hand their files to it ----------
let pendingOpen = [];
const videoArgs = (argv) => argv.filter(a => a && !a.startsWith('-') && isMedia(a) && fs.existsSync(a));
function openFiles(paths) {
  const files = videoArgs(paths);
  if (!files.length) return;
  if (win && !win.isDestroyed() && !win.webContents.isLoading()) send('open-files', files.map(p => makeTrack(p)));
  else pendingOpen.push(...files);
}
if (!app.requestSingleInstanceLock()) {
  app.quit();
  return;
}
app.on('second-instance', (_e, argv) => {
  if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
  openFiles(argv.slice(1));
});
app.on('open-file', (e, p) => { e.preventDefault(); openFiles([p]); });   // macOS
pendingOpen = videoArgs(process.argv.slice(1));

// ---------- app lifecycle ----------
app.whenReady().then(async () => {
  loadConfig();
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);

  // allow the pages to see sound output device names and switch sound cards
  session.defaultSession.setPermissionCheckHandler((wc, permission, origin) => permissionOk(permission, origin || (wc && wc.getURL())));
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb, details) =>
    cb(permissionOk(permission, (details && details.requestingUrl) || (wc && wc.getURL()))));

  media = new Media(userDir, (ev) => send('media:progress', ev));
  protocol.handle('bkpic', async (req) => {
    let p = '', token = '';
    try { const u = new URL(req.url); p = u.searchParams.get('p') || ''; token = u.pathname.replace(/^\//, ''); } catch {}
    if (token !== picToken()) return new Response('', { status: 403 });                             // not one of our own pages
    const out = p && path.isAbsolute(p) ? await media.pictureCopy(p).catch(() => null) : null;   // only TIFF files are answered
    const buf = out ? await fsp.readFile(out).catch(() => null) : null;
    if (!buf) return new Response('', { status: 404 });
    // CORS (for the app's own file:// pages only) so the video screen can draw it into the small live picture
    const origin = req.headers.get('origin') || '';
    const headers = { 'content-type': 'image/png' };
    if (origin === 'null' || origin.startsWith('file://')) headers['access-control-allow-origin'] = origin;
    return new Response(buf, { headers });
  });
  yt = new YouTube(userDir, getFfmpegPath, (ev) => send('yt:progress', ev));
  await yt.startServer(path.join(__dirname, 'renderer', 'yt.html'));
  // keep the YouTube downloader up to date (YouTube changes often)
  setTimeout(() => { if (yt.installed) yt.update().catch(() => {}); }, 60000);
  makeScheduler();
  createWindow();
  // the Scheduler starts once the window can play what is due
  win.webContents.once('did-finish-load', () => setTimeout(() => scheduler.start(), 2500));
  applyGlobalShortcuts(config.globalShortcuts !== false);
  updater.start(() => send('update:state', updateInfo()), config.autoUpdate !== false);
  displaysSig = displaysSignature();
  screen.on('display-added', () => displaysChangedSoon(500, true));
  screen.on('display-removed', () => displaysChangedSoon(300, true));
  screen.on('display-metrics-changed', (_e, _d, changed) => {
    if (Array.isArray(changed) && changed.length && changed.every(m => m === 'workArea')) return;
    displaysChangedSoon(300);
  });

  app.on('activate', () => { if (!win) createWindow(); });
});

app.on('before-quit', () => { quitting = true; scheduler && scheduler.stop(); writeConfigNow(); media && media.killAll(); yt && yt.killAll(); });
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
