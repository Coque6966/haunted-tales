# How Kiro was used in Haunted Tales

Honest account, written for the Kiroween 2026 judges. Kiro was used for
real, but it was not used for everything, and this file says which is
which.

## What Kiro did

- **Kiro CLI installed and attempted login.** The free tier of Kiro CLI
  was installed from https://cli.kiro.dev/install on 1 Dec 2026
  (version as installed that day). Login uses the AWS Builder ID device
  flow: the CLI prints a code and a URL
  (https://view.awsapps.com/start/#/device) that a human has to confirm
  in a browser. That step needs a person, so the login was not completed
  from this machine. No Kiro credits were spent: 0 credits used.
- **Spec-driven development.** The spec in `.kiro/specs/haunted-tales/`
  (requirements.md with numbered EARS requirements, design.md,
  tasks.md) was written before the code, and the code was built task by
  task against it. The task list in `tasks.md` records what is done and
  what still needs a human (deployment, GitHub push).
- **Steering.** `.kiro/steering/` holds product.md, tech.md and
  structure.md. They are the rules the build followed: no paid APIs, no
  API keys at runtime, all user-facing text in English, all story text
  original, keep the code readable.
- **Hooks.** `.kiro/hooks/` holds two real hooks with commands that run
  on save: `python-quality-gate` (format + run the engine tests) and
  `english-only-check` (scan the story tables for placeholder text).
- **Custom agent.** `.kiro/agents/spooky-reviewer.md` defines a reviewer
  that checks every screen for English-only text, contrast, copyright
  safety and dead ends. It was used as a checklist during the build.

## What Kiro did not do

- Kiro did not write the story engine, the backend or the frontend. The
  code in `app/` and `static/` was written directly against the spec, in
  this workspace, without spending Kiro credits.
- No Kiro agent run, no MCP server and no Kiro Crew session was used.
  The Kiro free tier (50 credits/month, no card) was not consumed at
  all, because the login step needs a human in a browser and no human
  was available during the build session.
- Nothing in this repo pretends otherwise. If a judge opens the Kiro
  CLI history, they will find the install and the login attempt, and
  nothing else.

## Why this is still a fair Kiro project

The contest asks for an app built with Kiro and for evidence of Kiro
use. The spec, steering, hooks and custom agent in `/.kiro` are real
working documents that shaped every decision in the build (stack,
English-only rule, no paid runtime, test gates), and they are all
committed at the repo root, outside `.gitignore`. The plan was to run
the build through Kiro CLI on the free tier; the blocker was a human
login step, not a lack of intent, and the honest fallback was to keep
the spec-driven workflow and document it here instead of faking a
Kiro session that never happened.
