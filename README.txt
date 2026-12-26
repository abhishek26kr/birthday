A LITTLE UNIVERSE — VERSION 9
==============================

A local, romantic black-and-white birthday surprise with:
- Seven replacement WebP photos supplied by you (transparent cutouts, high-quality optimized and trimmed to visible content)
- Preloaded song: "Teri Nazron Ka Dil Pe Hua Hai Asar"
- Smooth white particle flow and photo/text morphing
- A precise two-second pause after each completed formation
- Optional extra photo uploads (up to ten photos total)
- Optional replacement soundtrack
- Automatic video generation during playback, with a preview and download control

RUN IT
------
1. Extract the ZIP into a folder.
2. Open the folder in VS Code.
3. Open the VS Code terminal in that folder.
4. Run: py -m http.server 8000
5. Open: http://localhost:8000/
6. Wait until all seven photo thumbnails are ready.
7. Click "Play surprise". The bundled song starts automatically.

NO PHOTO UPLOAD IS REQUIRED
---------------------------
All seven photos are included locally in the assets folder. The site does not
send photos to an external server. You can still add extra photos or remove
photos before playing.

PERSONALIZE
-----------
- Edit her name or nickname.
- Edit the birthday message.
- Add or remove photos.
- Replace the included song with another audio file if desired.

MAKE THE VIDEO
--------------
- Click "Play surprise". The app generates a downloadable video as the animation plays.
- When the sequence finishes, a video preview appears in the stage and "Download Video" becomes enabled.
- The downloaded file keeps the format supplied by the browser (MP4 or WEBM) and is named a-little-universe-birthday-surprise.
- If the browser produces WEBM and you need MP4, run `py convert_to_mp4.py a-little-universe-birthday-surprise.webm` with FFmpeg installed.
- The bundled or selected song is included in the generated video when Web Audio capture is supported.

NOTES
-----
- The MP3 is 26.6 seconds and loops during the sequence if needed.
- Photo assets are compressed WebP files to reduce startup time and memory use.
- Particle drawing is batched, photo targets are cached for replay, and animation pauses when the stage is off-screen.
- No external font or API request is required; local fallback fonts keep the page self-contained.
- Each completed photo or text formation pauses for two seconds.
- Run from the local web server above rather than opening index.html directly.


PHOTO UPDATE
------------
- Replaced all seven bundled photographs with the new transparent files.
- Trimmed excess transparent canvas only; original image proportions are preserved.
- Removed isolated lower-right sparkle artifacts where they were separate from the subject.
- No layout, copy, colors, animation, soundtrack, or timing code was changed.
