// BK Video Player — new versions
//
// New versions are published on the public repository BK-Video-Player-Releases (build.publish in package.json;
// the build writes it into the app as app-update.yml). Works the same way as BK Audio Player.
//   Windows, installed copy: electron-updater downloads a new version in the background and installs it
//     when the app closes, or at once with "Restart and update".
//   Windows portable copy and Mac: the app only says that a new version is out and opens its download page
//     (a portable .exe can't replace itself; macOS lets only apps signed with a paid Apple ID update themselves).
// Checks run 15 s after the start and then every 6 hours, unless switched off in Settings.

const { app, net, shell } = require('electron');

const OWNER = 'bksrinivasvizag', REPO = 'BK-Video-Player-Releases';
const PAGE = `https://github.com/${OWNER}/${REPO}/releases/latest`;
const FIRST_CHECK = 15 * 1000, EVERY = 6 * 60 * 60 * 1000;

const isPortable = () => !!process.env.PORTABLE_EXECUTABLE_DIR;
const canInstall = () => app.isPackaged && process.platform === 'win32' && !isPortable();

// status: idle | checking | none | downloading | ready | available | error
let state = { status: 'idle', version: null, percent: 0, error: null };
let send = () => {};
let timer = null;
const set = (s) => { state = { ...state, ...s }; send(info()); };
const info = () => ({ ...state, current: app.getVersion(), mode: canInstall() ? 'install' : 'download', supported: app.isPackaged });

// is version a newer than b? ("1.2.10" is newer than "1.2.9")
function newer(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}
function shortError(e) {
  const m = String((e && e.message) || e || '');
  if (/ENOTFOUND|EAI_AGAIN|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|ECONNREFUSED|ETIMEDOUT|ERR_CONNECTION/i.test(m)) return 'no internet connection';
  if (/\b404\b|no release|No published versions|Cannot find latest/i.test(m)) return 'no published version found';
  return m.split('\n')[0].slice(0, 160) || 'unknown problem';
}

// Windows installed copy: electron-updater (reads app-update.yml written by the build)
let updater = null;
function nsisUpdater() {
  if (updater) return updater;
  updater = require('electron-updater').autoUpdater;
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.logger = null;
  updater.on('checking-for-update', () => set({ status: 'checking', error: null }));
  updater.on('update-not-available', () => set({ status: 'none' }));
  updater.on('update-available', (i) => set({ status: 'downloading', version: i.version, percent: 0 }));
  updater.on('download-progress', (p) => set({ status: 'downloading', percent: Math.round(p.percent || 0) }));
  updater.on('update-downloaded', (i) => set({ status: 'ready', version: i.version, percent: 100 }));
  updater.on('error', (e) => { if (state.status !== 'ready') set({ status: 'error', error: shortError(e) }); });
  return updater;
}

// portable copy and Mac: …/releases/latest redirects to …/releases/tag/vX.Y.Z (no API, no rate limit).
// net.request reports the redirect (net.fetch follows it but doesn't say where to).
function latestVersion(page = PAGE) {
  return new Promise((resolve, reject) => {
    const req = net.request({ url: page, method: 'HEAD', redirect: 'manual' });
    let timer = null;
    const done = (fn, v) => { clearTimeout(timer); try { req.abort(); } catch {} fn(v); };
    timer = setTimeout(() => done(reject, new Error('ETIMEDOUT')), 20000);
    req.on('redirect', (_status, _method, url) => {
      const m = /\/releases\/tag\/v?(\d+\.\d+\.\d+)/.exec(url || '');
      if (m) done(resolve, m[1]); else done(reject, new Error('no release'));
    });
    req.on('response', () => done(reject, new Error('no release')));   // no redirect: nothing published (404)
    req.on('error', (e) => done(reject, e));
    req.end();
  });
}

let checking = null;
function check() {
  if (!app.isPackaged) return Promise.resolve(info());
  if (state.status === 'ready' || state.status === 'downloading') return Promise.resolve(info());
  if (checking) return checking;
  checking = (async () => {
    try {
      if (canInstall()) await nsisUpdater().checkForUpdates();
      else {
        set({ status: 'checking', error: null });
        const v = await latestVersion();
        set(newer(v, app.getVersion()) ? { status: 'available', version: v } : { status: 'none', version: v });
      }
    } catch (e) {
      if (state.status !== 'ready') set({ status: 'error', error: shortError(e) });
    } finally { checking = null; }
    return info();
  })();
  return checking;
}

function schedule(on) {
  clearTimeout(timer); clearInterval(timer); timer = null;
  if (!on || !app.isPackaged) return;
  timer = setTimeout(() => { check(); timer = setInterval(check, EVERY); }, FIRST_CHECK);
}

// sender(info) passes every change on to the window; on = automatic checks wanted
function start(sender, on) { send = sender || send; schedule(on); }

// "Restart and update" (downloaded, Windows installed copy) or "Download" (opens the release page).
// beforeInstall lets the app mark itself as quitting first (the video window otherwise refuses to close).
function install(beforeInstall) {
  if (state.status === 'ready' && canInstall() && updater) {
    if (beforeInstall) beforeInstall();
    setImmediate(() => updater.quitAndInstall(true, true));   // quiet install, then start the new version
    return true;
  }
  shell.openExternal(PAGE);
  return false;
}

module.exports = { start, schedule, check, install, info, newer, latestVersion, PAGE };
