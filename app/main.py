"""Haunted Tales backend: serves the page, the story API and the gallery.

No accounts, no keys, no paid services. The gallery is one SQLite file
created on first run.
"""

import sqlite3
import time
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

from app.story_engine import ENDINGS, MONSTERS, PLACES, build_story, options

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "gallery.db"

app = FastAPI(title="Haunted Tales", version="1.0.0")

# Gallery share rate limit: at most 5 shares per IP per hour. The gallery
# is public and unauthenticated by design (no accounts), so this simple
# in-memory limit is the spam brake; it resets on restart.
SHARE_LIMIT = 5
SHARE_WINDOW_SECONDS = 3600
_share_hits: dict[str, list[float]] = {}


def _client_ip(request: Request) -> str:
    # Render (the deploy target) appends the real client IP to
    # X-Forwarded-For, so the LAST entry is the one the proxy saw.
    # Taking the first entry would let anyone bypass the share limit
    # by sending a fake X-Forwarded-For header of their own.
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


def _check_share_rate_limit(request: Request) -> None:
    now = time.time()
    ip = _client_ip(request)
    hits = [t for t in _share_hits.get(ip, []) if now - t < SHARE_WINDOW_SECONDS]
    if len(hits) >= SHARE_LIMIT:
        raise HTTPException(
            status_code=429,
            detail="Too many shared stories from this address. Try again later.",
        )
    hits.append(now)
    _share_hits[ip] = hits


def _strip_name_value(value):
    """Strip a hero name; a blank (or whitespace-only) name becomes "",
    which the min_length=1 check then rejects with a 422.
    No default name is ever substituted: only a name the visitor
    actually typed may be saved or shared."""
    if isinstance(value, str):
        return value.strip()
    return value


class StoryRequest(BaseModel):
    # Required, no default: a missing or empty name is a 422, never
    # silently replaced by a factory-default hero.
    name: str = Field(min_length=1, max_length=40)
    place: str
    monster: str
    fear: int = Field(default=2, ge=1, le=3)
    choices: list[str] = []

    @field_validator("name", mode="before")
    @classmethod
    def _strip_name(cls, value):
        return _strip_name_value(value)


class ShareRequest(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    place: str = Field(max_length=40)
    monster: str = Field(max_length=40)
    fear: int = Field(default=1, ge=1, le=3)
    ending: str = Field(min_length=1, max_length=80)
    excerpt: str = Field(min_length=1, max_length=400)
    # Required, no default: a story may only be shared under the name
    # its reader actually typed. Missing/empty/blank -> 422.
    hero: str = Field(min_length=1, max_length=40)

    @field_validator("hero", mode="before")
    @classmethod
    def _strip_hero(cls, value):
        return _strip_name_value(value)


def get_db():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """CREATE TABLE IF NOT EXISTS shared_stories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            place TEXT NOT NULL,
            monster TEXT NOT NULL,
            fear INTEGER NOT NULL,
            ending TEXT NOT NULL,
            excerpt TEXT NOT NULL,
            hero TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )"""
    )
    return conn


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/options")
def get_options():
    return options()


@app.post("/api/story")
def get_story(body: StoryRequest):
    # Defense in depth: Pydantic already rejects a missing/blank name
    # with a 422, but never let an unnamed hero reach the engine.
    if not body.name.strip():
        raise HTTPException(status_code=422, detail="a hero name is required")
    try:
        return build_story(body.name, body.place, body.monster, body.fear, body.choices)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/gallery/share", status_code=201)
def share_story(body: ShareRequest, request: Request):
    # Defense in depth: Pydantic already rejects a missing/blank hero
    # with a 422. Check before the rate limit so a bad request does
    # not burn the visitor's share quota.
    if not body.hero.strip():
        raise HTTPException(status_code=422, detail="a hero name is required")
    if body.place not in PLACES:
        raise HTTPException(status_code=400, detail="unknown place: %s" % body.place)
    if body.monster not in MONSTERS:
        raise HTTPException(status_code=400, detail="unknown monster: %s" % body.monster)
    valid_endings = {value["title"] for value in ENDINGS.values()}
    if body.ending not in valid_endings:
        raise HTTPException(status_code=400, detail="unknown ending")
    _check_share_rate_limit(request)
    conn = get_db()
    try:
        cur = conn.execute(
            "INSERT INTO shared_stories (title, place, monster, fear, ending, excerpt, hero)"
            " VALUES (?, ?, ?, ?, ?, ?, ?)",
            (body.title, body.place, body.monster, body.fear,
             body.ending, body.excerpt, body.hero),
        )
        conn.commit()
        return {"id": cur.lastrowid, "shared": True}
    finally:
        conn.close()


@app.get("/api/gallery")
def get_gallery():
    conn = get_db()
    try:
        rows = conn.execute(
            "SELECT id, title, place, monster, fear, ending, excerpt, hero, created_at"
            " FROM shared_stories ORDER BY id DESC LIMIT 10"
        ).fetchall()
        return {"stories": [dict(row) for row in rows]}
    finally:
        conn.close()


app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")


@app.get("/")
def index():
    return FileResponse(BASE_DIR / "static" / "index.html")
