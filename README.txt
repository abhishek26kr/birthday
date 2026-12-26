A LITTLE UNIVERSE — VERSION 8
==============================

A local, romantic black-and-white birthday surprise with:
- Seven replacement WebP photos supplied by you (transparent cutouts, high-quality optimized and trimmed to visible content)
- Preloaded song: "Teri Nazron Ka Dil Pe Hua Hai Asar"
- Smooth white particle flow and photo/text morphing
- A precise two-second pause after each completed formation
- Optional extra photo uploads (up to ten photos total)
- Optional replacement soundtrack
- Browser video recording with the soundtrack included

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
- Click "Record video" and keep the browser tab open until recording finishes.
- Chrome/Edge may save MP4 or WEBM depending on browser codec support.
- If it saves WEBM, use convert_to_mp4.py with FFmpeg installed to convert it.
- The bundled song is included in the recording.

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
