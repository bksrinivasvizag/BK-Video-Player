# BK Video Player (Windows + macOS)

## Download BK Video Player 1.2.6

| Computer | Download |
|---|---|
| **Windows** (installer, updates itself) | [BK-Video-Player-Setup-1.2.6.exe](https://github.com/bksrinivasvizag/BK-Video-Player-Releases/releases/download/v1.2.6/BK-Video-Player-Setup-1.2.6.exe) |
| **Windows** (portable, no install) | [BK-Video-Player-Portable-1.2.6.exe](https://github.com/bksrinivasvizag/BK-Video-Player-Releases/releases/download/v1.2.6/BK-Video-Player-Portable-1.2.6.exe) |
| **Mac with Apple chip** (M1 and newer) | [BK-Video-Player-1.2.6-arm64.dmg](https://github.com/bksrinivasvizag/BK-Video-Player-Releases/releases/download/v1.2.6/BK-Video-Player-1.2.6-arm64.dmg) |

The newest version is always on the [Releases page](https://github.com/bksrinivasvizag/BK-Video-Player-Releases/releases/latest). This repository holds the source code, under the MIT license.

Built the same way as the Audio Player: an Electron app with the same folders, search, queue,
playlists, themes, settings, installer and GitHub build.

## Run it
1. Install Node.js 20 or newer from https://nodejs.org
2. Open a terminal in this folder and run:
   ```
   npm install
   npm start
   ```

## Build an installer
> **First time only:** double-click `setup-github-build.bat` in this folder. It moves `build.yml` into `.github\workflows`, where GitHub looks for it.

- **On GitHub (easiest, from GitHub Desktop):** set the version in `package.json`, write `release-notes.md`,
  commit and push, then push a tag like `v1.2.3`. GitHub builds the Windows installer + portable .exe and a
  Mac .dmg for Apple Silicon (M1 and newer) and publishes them on the **public** downloads page
  [BK-Video-Player-Releases](https://github.com/bksrinivasvizag/BK-Video-Player-Releases/releases)
  (the code here is open source, MIT license). Installed copies find new versions there and update themselves (`updater.js`).
  Needs the repository secret `RELEASES_TOKEN` (see `.github/workflows/build.yml`).
  **Actions → Build BK Video Player → Run workflow** makes a test build (kept 1 day) unless "Publish" is ticked.
- Windows (on a PC): `npm run dist:win` → installer and portable .exe in `dist/`.
- macOS (on a Mac): `npm run dist:mac` → .dmg in `dist/`.

## Layouts (top bar → Layout, or Ctrl/⌘ + 1 / 2 / 3)
- **B · Studio (default):** Preview (green) and Program (red) monitors side by side with **TAKE**, **CUT / FADE**, **AUTO** and **BLACK** between them.
  TAKE puts the preview on the screen. AUTO off = each item waits for TAKE. In Studio, pictures stay on the screen until Next / TAKE.
- **A · Standard:** preview above the queue with the start point, Play now and From the start.
- **C · Simple:** picture tiles on the left and a big preview with a “Start from here” slider.
- Themes (Midnight, Studio, Serene, Serene Dark) work with every layout. Studio theme + Studio layout is the default.

## How it works
- **Left box:** video folders at the top (tick to include in search, click to browse one folder),
  videos and pictures with thumbnails below, search at the bottom. Filter with **All / Videos / Pictures**.
- **Right box, top: Preview.** Shows the next item in the queue. **Drag the head under the preview** and
  that video will start from that point when its turn comes (the queue shows “from 1:24”).
  Pausing the preview also sets the start point. **From the start** resets it, **Play now** shows it on
  the screen at once. The 👁 button on any queue row or library item shows that item in the preview.
  Under the preview: **play / pause**, the time, **Listen** (🎧), the **preview volume** and the **preview sound card**
  (for example headphones) — the audience never hears the preview.
- **Right box, middle:** the queue. **Bottom:** player controls with a small live picture of the screen.
- **Selecting several items** (queue and library): click one, **Ctrl/⌘-click** to add or remove one, **Shift-click**
  for a range, **Ctrl/⌘ + A** for all. Then drag them, or use the bar that appears under the list —
  queue: Play next / Top / Bottom / Remove (Delete key); library: Add to queue (Enter) / Play next. Right-click for more.
- **Stop after** (player controls, K): plays the current video and stops — press Play (or TAKE) for the next one.
  Same as AUTO off in the Studio layout.
- **Remove played** (player controls, J): each video leaves the queue as soon as it has finished playing — the
  queue only ever shows what is still to come. (Not with Loop one; skipping a video with Next keeps it; a video that
  can't play stays.) In Studio, where pictures stay on the screen until Next / TAKE, a picture leaves the queue when
  you move on from it with TAKE, Next or Play now (Prev keeps it).
- **Clear at end** (player controls, Shift + K): clears the queue list when the last video has finished.
- **Bottom row:** **Sound output** and **Play on: Window / Screen 1 / Screen 2** (more screens appear by themselves).
  - **Window:** a normal window you can move and resize; double-click it for full screen. In full screen (or
    maximised) move the mouse to see **Exit full screen** and **Close** at the bottom; Esc also works, in the video
    window or in the app.
  - **Screen 1 / Screen 2:** full screen on that screen, always on top, no cursor, clicks do nothing.
    **Esc** moves it back into a window. If the screen is unplugged the video keeps playing in a window,
    and goes back to the screen when it is plugged in again.
  - **Black button (B):** blacks out the picture, the sound keeps playing.
- **Performance:** background converting and thumbnails run at low priority (the playing video always comes first);
  the Studio **Program monitor** can show still pictures instead of a second copy of the video (Settings → Display;
  automatic for 4K, and always while the app is minimised); the screen never sleeps while the video screen is open.
- **Seamless:** loads the next item in advance, so looping and going to the next item happen with no black gap.
- **Cut / Fade:** how the picture changes on TAKE, Next and AUTO — Cut is instant, Fade crossfades picture and sound (½, 1, 2 or 3 seconds, set in Settings).
- **Pictures:** JPG, PNG, WebP, GIF, BMP, AVIF, TIFF (shown from a copy made by FFmpeg). Each one shows for the time set in Settings
  (or per picture in the preview). In Studio, pictures stay on the screen until you press Next / TAKE.
  - **Size:** Fit to screen · Fill screen (edges cut) · Stretch · Original size (real pixels, centred) · Original size, shrink if too big.
    Set the default in Settings → Pictures, or per picture in the preview (**Size**), by right-click, or with Shift + S.
  - **Behind pictures:** black, white, or a blurred copy of the picture (good for portrait photos).
  - The **picture shown after a video ends** (Settings → Video screen → “A picture of my choice”) has the same size and background choices.
- **Every video format:** MP4, MOV, M4V, WebM, MKV and OGV play directly. AVI, WMV, FLV, MPG/MPEG, VOB, TS/MTS/M2TS,
  3GP, DivX/XviD, MXF, DV, RM and files with sound the player can't decode (e.g. AC3) are converted automatically
  by the built-in converter (FFmpeg), as soon as they are added to the queue. Converted copies are kept in the
  app's data folder and removed after 30 days unused (Settings → Video formats → Clear).
- **YouTube (queue → YouTube button, Ctrl/⌘ + Y, or just paste / drag a link into the app):**
  - **Many videos at once:** paste or drag links one after another (or many in one go) — they build up a list showing
    each video's picture and title, or "Playlist · 12 videos". Choose **Stream** or **Download** for each row, or
    **Set all**; remove rows with ✕; add them at **the end of the queue** or **after the current video**, then press
    **Add N videos to the queue** (Ctrl/⌘ + Enter). Cancel keeps the list for next time.
  - **Stream:** plays with YouTube's own player during the event. Needs internet the whole time; the sound uses the
    computer's default speakers; start points are whole seconds. Videos whose owner blocks playing outside YouTube
    can't stream — right-click them and choose **Download instead**.
  - **Download:** saves the video (720p / 1080p / best, MP4) to *Videos\BK Video Player\YouTube* (change it in Settings),
    then it plays like any file with every feature and no internet. Playlists download as many items. The downloader
    (yt-dlp) is fetched from its official GitHub page the first time and kept up to date; Settings → YouTube → Update.
    Only download your own videos, or videos you have permission to download.
- **Settings:** what shows between videos (black / last picture / your logo), picture size (fit / fill / stretch),
  mouse on the screen (locked / pass-through), keep the video window on top, themes, show/hide, shortcuts and more.
- **Remembers** folders, queue (with start points), positions in long videos, theme, outputs, screen and layout.

## Keyboard
Every option has a shortcut — press **F1** (or **?**) in the app to see them all. The most used:
Space play/pause · T TAKE · Q cut/fade · hold B fade to black (FTB) · hold I default picture (PIC) · 0 or W window · 1–9 Screen 1–9 · Esc video into a window ·
P play the preview · Shift + ← / → move the start point · R start from the beginning · X stop · D fade out ·
G seamless · A auto · L loop · S shuffle · [ ] speed · Z sleep timer · O next sound output · Ctrl/⌘ + 1/2/3 layout ·
Ctrl/⌘ + T theme · Ctrl/⌘ + Shift + P picture size · Ctrl/⌘ + Shift + G behind pictures · Ctrl/⌘ + Y YouTube · Ctrl/⌘ + , settings · Ctrl/⌘ + Alt + Space / T / B / W work even when the app is in the background.
