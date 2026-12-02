# Tech

- Backend: Python 3.11+, FastAPI, Uvicorn. Standard library only besides
  FastAPI (sqlite3 for the gallery).
- Frontend: plain HTML, CSS and JavaScript. No framework, no build step.
  Fonts come from Google Fonts (Creepster for display, EB Garamond for
  story text).
- Browser APIs only for voice and sound: Web Speech API for narration,
  Web Audio API for thunder. No audio files, no paid services.
- Storage: one SQLite file created at runtime (data/gallery.db). Never
  commit the database file.
- Rules:
  - No paid API, no API key, no credit card anywhere in runtime.
  - All user-facing text in English.
  - All story text original to this project. No copyrighted characters,
    lyrics or copied passages.
  - Keep the code readable as if a human wrote it: small functions, plain
    names, no clever tricks.
  - Run the tests before calling a change done.
