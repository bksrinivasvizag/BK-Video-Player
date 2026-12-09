## What's new in 1.2.6

- **Scheduler.** Play videos, pictures, playlists, YouTube links or a live channel at set times: once, every day or on chosen days, with an optional end time. What was playing fades out, the scheduled items play, then the video carries on where it was (or the next one plays, or it stops). The clock button above the queue opens it; anything due in the next hour shows above the queue under *Coming up*.
- **Phone, tablet and Stream Deck control.** Settings → Remote control: scan the QR code with a phone on the same Wi-Fi to control the player from its browser (play, next, TAKE, AUTO, CUT/FADE, FTB, PIC, volume, queue). Stream Deck and other tools can use simple links.
- **FTB (fade to black) and PIC (fade to the default picture)** in the Studio layout, set apart from TAKE. Hold the button for a moment (or hold B / I) so a stray click never changes the show; one press comes back. The sound fades too (can be switched off). Choose the default picture and the fade length in Settings → Video screen; with no picture chosen, PIC uses the Logo picture.
- **Fade time under CUT / FADE:** 300 ms to 3 s.
- **Drag any video onto the preview** — from the queue, the library or Windows Explorer — to preview it; TAKE plays it. A queue item taken this way moves up next to the played ones, so the ones it skipped still play.
- **YouTube Live channels.** Settings → YouTube: add a channel's live page; the library's *YouTube live* lists them and plays whatever the channel streams live now, and follows it to its next broadcast.
- **Settings** sections fold open and closed.
- The same file is never added to the queue twice (Play next / Play now move the one already there).
- The preview can't use the program's sound card, so the audience never hears the preview.
- The TAKE column sits in the middle of the monitors at any window size.
- Fixed: the place in a video was lost in some cases (removing the playing video, fading out, the sleep timer); the highlight jumped rows when rows above it changed; safer handling of dropped links and the YouTube player.

If you have 1.2.3 or newer installed on Windows, this update comes by itself.

### New in 1.2.5

- *Remove played* now also works for pictures in the Studio layout. There a picture stays on the screen until you press TAKE or Next, so it leaves the queue when you move on from it with TAKE, Next or Play now. *Prev* keeps it, and in the other layouts pictures work as before: they leave when their time is up.


### New in 1.2.4

- Fixed: with *Remove played* on, a video that can't play (a damaged file, or a YouTube video whose owner doesn't allow playing outside YouTube) is now skipped but stays in the queue, so you can still right-click it and choose *Download instead*. Before, it was removed as if it had been played.
- Fixed: with *Remove played* on, a video that ends while the sleep timer is fading out now leaves the queue like any other finished video

### New in 1.2.3

- **Automatic updates.** On Windows (installed copy), new versions download by themselves and are installed when you close the app, or at once with *Update to …* in the top bar. On a Mac and with the portable .exe, the app tells you when a new version is out and opens the download page. You can switch this off in Settings → Updates.
- Downloads come from this public page, so anyone can get them

### Also new since 1.2.0

- Fixed (Mac): Play on → Screen 2 no longer freezes the app or makes it crash, and the app quits normally while playing on a screen
- Fixed: closing the video window (✕) now pauses the video instead of letting it keep playing unseen
- Fixed: "Remember where I stopped" keeps your place after Stop, after switching to another video and after restarting the app; Play carries on from there
- Fixed: the Z key now goes Off → 15 → 30 → 60 min → After this video
- Fixed: YouTube streams play on the first press of Play after moving the time while paused
- Fixed: after playing on a screen, the video window goes back to its own size in window mode
- TIFF pictures (.tif, .tiff) are now shown
- Playlists keep each picture's own "Show for" time and "Size"
- Shuffle plays every item once before any repeats
- If another app (for example BK Audio Player) already uses one of the global shortcut keys, the app now says which
- Lighter: much less CPU while playing, and less memory with long queues
- Mac: only Macs with an Apple chip (M1 and newer) are supported from now on; on an Intel Mac, keep using 1.2.0
