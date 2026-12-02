# Haunted Tales — Design

## Architecture

One small Python service does everything, so there is a single deploy to
keep alive on a free host.

```
visitor browser
  -> FastAPI app (app/main.py)
       -> serves static/ (HTML, CSS, JS)
       -> /api/options, /api/story  -> story engine (app/story_engine.py)
       -> /api/gallery              -> SQLite store (data/gallery.db)
  -> Web Speech API + Web Audio API (browser only, no server cost)
```

## Decisions

1. **No LLM at runtime.** Stories come from a deterministic combinatorial
   engine: hand-written story blocks (openings, encounters, twists,
   endings) are combined from a seed derived from the inputs. This keeps
   the app free, fast, and working with no API keys, and it makes every
   story reproducible, which is also easier to test.
2. **FastAPI + vanilla JS.** No frontend framework to build, no build
   step. The page is static HTML/CSS/JS served by the same process.
3. **SQLite for the gallery.** One file, no external database, enough for
   the 10 most recent shared stories. The database file is created at
   runtime and never committed.
4. **Speech and thunder in the browser.** `speechSynthesis` reads the
   story aloud; a short Web Audio noise burst plus a low oscillator makes
   the thunder. Both are free and need no files.
5. **Offline fallback.** If the `/api/story` call fails, the page falls
   back to three short stories bundled in `app.js`, so the visitor never
   sees a broken page.
6. **Single free-tier deploy.** The whole app runs on one Render free web
   service (`render.yaml` + `Procfile`). The frontend is served by the
   backend, so there is no second host to wake up.

## Story engine

`app/story_engine.py` holds the content and the assembly logic:

- `PLACES`: 6 places. Each has an opening, a sound, a detail and two
  first-choice wordings.
- `MONSTERS`: 6 monsters. Each has a description, a signature line and a
  way it hunts.
- `FEAR_LEVELS`: 3 levels. Each level swaps in its own adjectives and
  controls how dark the endings read.
- `TWISTS`: 6 twist lines, picked by seed.
- `ENDINGS`: 4 endings, one per choice path (investigate/confront,
  investigate/escape, hide/confront, hide/escape).

A story is requested with `{name, place, monster, fear, choices}` and the
engine returns the beats revealed so far plus the next choice (or the
ending). The seed is a stable hash of name + place + monster + fear, so
the same inputs always produce the same story.

Combination count: 6 places x 6 monsters x 3 fear levels x 4 paths =
432 distinct story paths, before counting seeded line variants.

## API

- `GET /` — the single-page app.
- `GET /api/options` — places, monsters and fear levels for the form.
- `POST /api/story` — body `{name, place, monster, fear, choices: []}`.
  Returns `{title, beats, choice, ending, seed, path}`. `choices` is the
  list of choices made so far (0, 1 or 2 items); the response reveals the
  beats up to the next choice, or the ending when both choices are made.
- `POST /api/gallery/share` — body `{title, place, monster, fear, ending,
  excerpt, hero}`. Stores one shared story.
- `GET /api/gallery` — the 10 most recent shared stories, newest first.
- `GET /health` — `{"status": "ok"}` for the host health check.

## Frontend

`static/index.html` has three views in one page: the setup form, the
story reader and the gallery. `static/app.js` drives the flow, the
typewriter effect, the choice buttons, narration and the gallery.
`static/styles.css` carries the haunted look: near-black background,
fog layers drifting across the page, a flickering candle, gothic display
type (Creepster) with a readable serif (EB Garamond) for the story text.

## Testing

`tests/test_engine.py` checks the engine with plain pytest: determinism
(same inputs, same story), coverage (every place x monster x fear x path
combination renders without missing blocks), all four endings reachable,
and invalid inputs rejected with a clear error.
