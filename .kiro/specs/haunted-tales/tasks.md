# Haunted Tales — Tasks

Spec: `.kiro/specs/haunted-tales/requirements.md` and `design.md`.
Check a task off only after its test or manual check passes.

- [x] 1. Project skeleton
  - [x] 1.1 Create repo layout: app/, static/, tests/, data/, .kiro/
  - [x] 1.2 Add MIT LICENSE, README.md, .gitignore (never ignore .kiro)
  - [x] 1.3 Add requirements.txt, Procfile and render.yaml for free deploy
- [x] 2. Story engine (app/story_engine.py)
  - [x] 2.1 Content tables: 6 places, 6 monsters, 3 fear levels, 6 twists
  - [x] 2.2 Deterministic assembly seeded by inputs (REQ-2)
  - [x] 2.3 Two choices per story, four endings by path (REQ-6, REQ-7, REQ-8)
  - [x] 2.4 Fear level changes the tone of the text (REQ-4)
  - [x] 2.5 Input validation with clear errors for bad place/monster/fear
- [x] 3. Backend (app/main.py)
  - [x] 3.1 FastAPI app serving static files and the API
  - [x] 3.2 GET /api/options, POST /api/story (REQ-1, REQ-3)
  - [x] 3.3 SQLite gallery: POST /api/gallery/share, GET /api/gallery
        (REQ-11, REQ-12, REQ-13)
  - [x] 3.4 GET /health for the host health check
- [x] 4. Frontend (static/)
  - [x] 4.1 Setup form: name, place, monster, fear level (REQ-1, REQ-14)
  - [x] 4.2 Story reader with typewriter effect and choice buttons
        (REQ-6, REQ-7)
  - [x] 4.3 Read-aloud controls with Web Speech API, stop button (REQ-9)
  - [x] 4.4 Thunder sound effect with Web Audio API (REQ-10)
  - [x] 4.5 Haunted design: fog, flickering candle, gothic type (Costume
        Contest: the look is the feature)
  - [x] 4.6 Gallery view + share button (REQ-11, REQ-12)
  - [x] 4.7 Offline fallback stories when the API is unreachable (REQ-15)
  - [x] 4.8 Mobile layout check (REQ-14)
- [x] 5. Tests and local verification
  - [x] 5.1 tests/test_engine.py: determinism, full combination coverage,
        four endings, invalid inputs
  - [x] 5.2 Run pytest, fix failures
  - [x] 5.3 Run the server locally and exercise the full flow with curl:
        options -> story -> choice 1 -> choice 2 -> share -> gallery
- [ ] 6. Deployment and delivery (needs account access)
  - [ ] 6.1 Push to public GitHub repo (needs GitHub login)
  - [ ] 6.2 Deploy to Render free tier (needs Render account)
  - [ ] 6.3 Smoke-test the public URL in a fresh browser session
  - [ ] 6.4 Record the public URL here for the Devpost form
