"""Tests for the story engine: determinism, coverage, endings, errors."""

import pytest

from app.story_engine import (
    ENDINGS,
    FEAR_LEVELS,
    MONSTERS,
    PLACES,
    build_story,
    options,
    story_paths_count,
)


def test_same_inputs_same_story():
    first = build_story("Coque", "mansion", "clown", 2, [])
    second = build_story("Coque", "mansion", "clown", 2, [])
    assert first == second


def test_different_monster_different_story():
    ghost = build_story("Coque", "mansion", "ghost", 2, [])
    clown = build_story("Coque", "mansion", "clown", 2, [])
    assert ghost["beats"] != clown["beats"]
    assert ghost["title"] != clown["title"]


def test_every_combination_renders():
    for place in PLACES:
        for monster in MONSTERS:
            for fear in FEAR_LEVELS:
                for first in ("investigate", "hide"):
                    for second in ("confront", "escape"):
                        story = build_story("Mia", place, monster, fear, [first, second])
                        assert story["ending"] is not None
                        assert len(story["beats"]) == 8
                        assert story["choice"] is None
                        assert "Mia" in " ".join(story["beats"])


def test_all_four_endings_reachable():
    endings = set()
    for first in ("investigate", "hide"):
        for second in ("confront", "escape"):
            story = build_story("Mia", "forest", "witch", 2, [first, second])
            endings.add(story["ending"])
    assert endings == {value["title"] for value in ENDINGS.values()}


def test_first_call_offers_a_choice():
    story = build_story("Mia", "school", "doll", 1, [])
    assert story["choice"] is not None
    assert len(story["choice"]["options"]) == 2
    assert story["ending"] is None


def test_second_call_offers_the_last_choice():
    story = build_story("Mia", "school", "doll", 1, ["hide"])
    assert story["choice"] is not None
    assert len(story["beats"]) == 6


def test_fear_level_changes_the_text():
    mild = build_story("Mia", "cabin", "shadow", 1, [])
    nightmare = build_story("Mia", "cabin", "shadow", 3, [])
    assert mild["beats"] != nightmare["beats"]


def test_unknown_place_rejected():
    with pytest.raises(ValueError):
        build_story("Mia", "beach", "ghost", 2, [])


def test_unknown_monster_rejected():
    with pytest.raises(ValueError):
        build_story("Mia", "mansion", "zombie", 2, [])


def test_bad_fear_level_rejected():
    with pytest.raises(ValueError):
        build_story("Mia", "mansion", "ghost", 5, [])


def test_bad_choice_rejected():
    with pytest.raises(ValueError):
        build_story("Mia", "mansion", "ghost", 2, ["fly"])


def test_too_many_choices_rejected():
    with pytest.raises(ValueError):
        build_story("Mia", "mansion", "ghost", 2, ["hide", "escape", "hide"])


def test_options_shape():
    data = options()
    assert len(data["places"]) == 6
    assert len(data["monsters"]) == 6
    assert len(data["fear_levels"]) == 3


def test_path_count():
    assert story_paths_count() == 6 * 6 * 3 * 4


def test_empty_name_rejected():
    # No default hero, ever: an empty, blank or missing name must
    # raise instead of silently becoming somebody else's name.
    for bad_name in ("", "   ", None):
        with pytest.raises(ValueError):
            build_story(bad_name, "mansion", "ghost", 2, [])


def test_no_default_hero_name_in_story():
    story = build_story("Coque", "mansion", "ghost", 2, ["investigate", "confront"])
    text = " ".join(story["beats"])
    assert "Coque" in text
    assert "Alex" not in text


def test_name_is_stripped():
    story = build_story("  Coque  ", "mansion", "ghost", 2, [])
    assert "Coque" in " ".join(story["beats"])
    assert "  Coque  " not in " ".join(story["beats"])
