# Structure

```
haunted-tales/
  .kiro/                 Kiro spec, steering, hooks, agents (never gitignored)
    specs/haunted-tales/ requirements.md, design.md, tasks.md
    steering/            product.md, tech.md, structure.md
    hooks/               automation that runs on save / on task done
    agents/              custom agents (spooky-reviewer)
  app/
    main.py              FastAPI app: static files, API, gallery storage
    story_engine.py      deterministic story assembly, all story content
  static/
    index.html           single-page app
    styles.css           haunted look: fog, candle, gothic type
    app.js               form, reader, narration, thunder, gallery, fallback
  tests/
    test_engine.py       engine tests (pytest)
  data/                  runtime SQLite file (gitignored, created on first run)
  README.md              how to run it locally and deploy it free
  LICENSE                MIT
  requirements.txt
  Procfile               web: uvicorn app.main:app ...
  render.yaml            Render free web service definition
```

Rules: keep story content in `story_engine.py` and nowhere else. Keep the
frontend free of story text except the three short fallback stories in
`app.js`. Never commit `data/*.db`.
