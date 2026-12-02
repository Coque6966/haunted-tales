"""API tests: an unnamed hero is rejected (422), never defaulted.

Only a name the visitor actually typed may summon a story or be
shared to the gallery. The share tests run against a throwaway
database so they never touch the real gallery file.
"""

import pytest
from fastapi.testclient import TestClient

import app.main as main_module
from app.main import app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(main_module, "DB_PATH", tmp_path / "gallery.db")
    return TestClient(app)


def _story_body(**overrides):
    body = {
        "name": "Coque",
        "place": "mansion",
        "monster": "ghost",
        "fear": 2,
        "choices": [],
    }
    body.update(overrides)
    return body


def test_story_empty_name_422(client):
    assert client.post("/api/story", json=_story_body(name="")).status_code == 422


def test_story_blank_name_422(client):
    assert client.post("/api/story", json=_story_body(name="   ")).status_code == 422


def test_story_missing_name_422(client):
    body = _story_body()
    del body["name"]
    assert client.post("/api/story", json=body).status_code == 422


def test_story_valid_name_200_and_no_alex(client):
    res = client.post("/api/story", json=_story_body())
    assert res.status_code == 200
    text = " ".join(res.json()["beats"])
    assert "Coque" in text
    assert "Alex" not in text


def _share_body(**overrides):
    body = {
        "title": "The Grinning Clown of the Abandoned Mansion",
        "place": "mansion",
        "monster": "ghost",
        "fear": 2,
        "ending": "The Hunter's End",
        "excerpt": "Tonight, Coque pushed open the rusted gate.",
        "hero": "Coque",
    }
    body.update(overrides)
    return body


def test_share_empty_hero_422(client):
    assert client.post("/api/gallery/share", json=_share_body(hero="")).status_code == 422


def test_share_blank_hero_422(client):
    assert client.post("/api/gallery/share", json=_share_body(hero="   ")).status_code == 422


def test_share_missing_hero_422(client):
    body = _share_body()
    del body["hero"]
    assert client.post("/api/gallery/share", json=body).status_code == 422


def test_share_valid_hero_201(client):
    res = client.post("/api/gallery/share", json=_share_body())
    assert res.status_code == 201
    assert res.json()["shared"] is True
