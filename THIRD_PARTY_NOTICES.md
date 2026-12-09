# Third-party notices

BK Video Player is released under the MIT License (see [LICENSE](LICENSE)). It builds on the open-source components below. Each keeps its own license, and the MIT License of this project does not replace them.

- **Electron** (MIT), https://www.electronjs.org. It includes Chromium; Electron's own LICENSE and LICENSES.chromium.html list the licenses of Chromium and its dependencies.
- **electron-updater** (MIT), https://github.com/electron-userland/electron-builder. Used for automatic updates.
- **qrcode** (MIT), https://github.com/soldair/node-qrcode. Used to draw the QR code for the phone remote.
- **electron-builder** (MIT), https://www.electron.build. Build tool only.
- **ffmpeg-static** and **FFmpeg**, https://github.com/eugeneware/ffmpeg-static and https://ffmpeg.org. The app installs FFmpeg binaries through the ffmpeg-static package. FFmpeg is licensed under the LGPL or GPL depending on how it is built; see https://ffmpeg.org/legal.html and the license files of the ffmpeg-static package. FFmpeg source code is available from https://ffmpeg.org/download.html.
- **yt-dlp** (Unlicense): not included in this repository or in the builds. It is downloaded at run time from its official GitHub releases, https://github.com/yt-dlp/yt-dlp.