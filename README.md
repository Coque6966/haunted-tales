# Haunted Tales

**Horror stories that read themselves.** Pick a name, a haunted place, a
monster and a fear level, and get a personalised, branching horror story
with choices that change the ending, read-aloud narration, thunder, and a
community gallery. Free, no account, no payment, no AI service at runtime.

Built for the **Kiroween 2026** hackathon (Costume Contest) with
[Kiro](https://kiro.dev). See `KIRO_USAGE.md` for an honest account of how
Kiro was used in this project.

## Try it

The live app: *(deploy URL goes here once the free host is connected)*

Local run:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Then open http://127.0.0.1:8000

## How it works

Stories come from a deterministic combinatorial engine in
`app/story_engine.py`: hand-written story blocks (openings, encounters,
twists, endings) combined from a seed made of your inputs. 6 places x
6 monsters x 3 fear levels x 4 choice paths = **432 distinct story
paths**, with seeded line variants on top. The same inputs always give
the same story.

- Narration uses the browser's built-in Web Speech API (free).
- Thunder is synthesised in the browser with the Web Audio API. No audio
  files, nothing copyrighted.
- The gallery is one SQLite file (`data/gallery.db`, created at runtime).

## API

- `GET /api/options` — places, monsters and fear levels
- `POST /api/story` — `{name, place, monster, fear, choices: []}` returns
  the beats revealed so far, plus the next choice or the ending
- `POST /api/gallery/share` — share a finished story
- `GET /api/gallery` — the 10 most recent shared stories
- `GET /health` — health check

## Tests

```bash
python -m pytest tests/ -q
```

## Deploy (free, no credit card)

The app is one Python service. On Render (free tier), connect this repo
and Render reads `render.yaml`:

- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

## Project layout

See `.kiro/steering/structure.md`. The Kiro spec lives in
`.kiro/specs/haunted-tales/` (requirements, design, tasks), steering in
`.kiro/steering/`, hooks in `.kiro/hooks/`, and the custom
`spooky-reviewer` agent in `.kiro/agents/`.

## License

MIT — see `LICENSE`. All story text is original to this project.
