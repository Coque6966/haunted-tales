# Haunted Tales — Requirements

## Overview

Haunted Tales is a free web app for Halloween parties, families and teachers.
A visitor picks a name, a place, a monster and a fear level, and gets a
personalised, branching horror story that reads itself aloud. Finished
stories can be shared to a community gallery. No account, no payment, no
API keys at runtime.

## Glossary

- **Story**: a generated tale made of beats. Some beats end with a choice.
- **Beat**: one paragraph (or short group of paragraphs) shown at a time.
- **Choice**: a decision the reader makes that changes the next beats.
- **Path**: the sequence of choices a reader made, e.g. investigate + escape.
- **Gallery**: the list of the most recent stories shared by visitors.

## Requirements

### Story generation

- REQ-1: WHEN a visitor submits a name, a place, a monster and a fear level,
  THEN the system SHALL return a story title and the first beats of a story
  that uses the given name, place and monster.
- REQ-2: WHEN the same inputs are submitted twice, THEN the system SHALL
  return the same story text (deterministic generation, seeded by inputs).
- REQ-3: The system SHALL offer at least 6 places, 6 monsters and 3 fear
  levels, and the combination of place, monster, fear level and choices
  SHALL produce at least 400 distinct story paths.
- REQ-4: WHEN the fear level is 1, THEN the story SHALL read as spooky but
  not gory; WHEN the fear level is 3, THEN the story SHALL read as darker
  and more intense. Level 2 sits between the two.
- REQ-5: The story SHALL contain no copyrighted characters, song lyrics or
  text copied from other works. All text is original to this project.

### Branching

- REQ-6: Every story SHALL present exactly two choices before it ends.
- REQ-7: WHEN the reader picks a choice, THEN the next beats SHALL depend
  on that choice, and the ending SHALL depend on the full path of choices.
- REQ-8: The system SHALL offer at least 4 different endings across the
  choice paths.

### Narration and sound

- REQ-9: The reader SHALL be able to hear the story read aloud using the
  browser's built-in speech synthesis, with play and stop controls. No
  server-side audio and no paid service SHALL be required.
- REQ-10: The reader SHALL be able to trigger a thunder sound effect
  generated in the browser, without downloading any audio file.

### Gallery

- REQ-11: WHEN a reader finishes a story, THEN they SHALL be able to share
  it to the community gallery with its title, place, monster, fear level
  and ending.
- REQ-12: WHEN a visitor opens the gallery, THEN the system SHALL show the
  10 most recently shared stories, newest first.
- REQ-13: The gallery SHALL NOT require a login or store any personal data
  beyond the name the reader typed for the story.

### Experience and robustness

- REQ-14: The whole app SHALL work in a modern browser with no login and
  no payment, and SHALL be usable on a phone screen.
- REQ-15: WHEN the backend is unreachable, THEN the page SHALL still show
  a short built-in story instead of a blank screen or an error page.
- REQ-16: All user-facing text SHALL be in English.
- REQ-17: The app SHALL NOT depend on any paid API or API key at runtime.

### Repository and deployment

- REQ-18: The repository SHALL be public on GitHub, carry an MIT license,
  and include a `/.kiro` directory at the root that is NOT listed in
  `.gitignore`.
- REQ-19: The repository SHALL include instructions to run the app locally
  and to deploy it on a free host without a credit card.
- REQ-20: The app SHALL be reachable at a public URL that works without
  login.
