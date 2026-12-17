---
name: api-context
description: Use when starting or setting up a standalone FastAPI backend (API only, no web/ app), when someone asks to create, generate or scaffold an API's context files, AGENTS.md or CLAUDE.md, or asks for "the API context" — project overview, architecture, API design, schema, coding rules, security.
---

# API Context

## Overview

You are setting up the documents every later agent session will treat as the authority for this API. The fixed rules — stack, layered architecture, API design, schema conventions, coding rules, security, audit columns — are the same in every project and come from the templates **exactly as written**. Only the sections marked open belong to this project.

Never retype a template. The script copies them byte for byte; you only ever edit inside open sections.

## When to Use

- A new or existing repository that is a single FastAPI application needs its context
- Someone asks for `AGENTS.md`, `CLAUDE.md`, or the `context/` folder for an API
- In a monorepo with both `api/` and `web/`: the script refuses the monorepo root; run it inside `api/`

## What It Writes

```
AGENTS.md                         # workflow rules + which context to read
CLAUDE.md                         # @AGENTS.md
context/
  01-project-overview.md          # project, roles, main flow, scope, domains, business rules, non-functional
  02-architecture.md              # stack, layers, folder structure, configuration
  03-api-design.md                # resources, status codes, errors, lists, endpoints
  04-schema.md                    # naming, audit columns, platform tables, suggested tables
  05-coding-rules.md              # principles, Pythonic rules, Pydantic, errors, async
  06-security.md                  # OWASP API Top 10, JWT validation, secrets, logging
```

## Open Sections

An open section is a `<!-- open: ... -->` comment followed by `_To be defined._`:

```md
## Domains
<!-- open: one line per domain — its name (plural, snake_case) and what it is responsible for -->
_To be defined._
```

The comment is the prompt. Everything outside open sections is fixed — never edit it, even when it looks wrong for this project; ask the developer about it instead.

## Step 1 — Check the Root

Run from the API's root (the folder holding, or about to hold, `pyproject.toml` and `app/`). `<skill>` is the folder this `SKILL.md` is in.

```bash
node <skill>/scripts/scaffold.mjs check
```

If it reports a monorepo root, run it again inside `api/` (`--root api`) and use that root for every later step.

## Step 2 — Choose the Mode

The default is **interview mode**: you ask probing questions and write the project overview, the architecture decisions and a first draft of the schema from the answers.

Use **template mode** — fixed rules written, open sections left blank — only when the developer asks for blank templates. Do not offer it.

## Step 3 — Decide About Existing Files

From the `check` output, list every file with `"exists": true`. If there are none, go to Step 4. Otherwise ask once:

> N files already exist: <list>. **Skip all of them**, or **decide file by file**?

File by file, for each one offer: **keep**, **overwrite**, or **show differences**. To show differences:

```bash
git diff --no-index -- <template path from check> <target>
```

then ask keep or overwrite. Never overwrite a file the developer did not name.

## Step 4 — Copy

```bash
node <skill>/scripts/scaffold.mjs write --overwrite <target> --overwrite <target>
```

Pass one `--overwrite` per file the developer chose to overwrite, none otherwise. Existing files not named are skipped by the script.

## Step 5 — Interview (interview mode only)

Skip this step in template mode.

Read [interview.md](interview.md) now, and follow it. It fills, from one conversation:

| File | Sections |
|------|----------|
| `context/01-project-overview.md` | every open section |
| `context/02-architecture.md` | Architecture setup, Project-specific decisions |
| `context/04-schema.md` | Suggested tables |

- **Open with one general question** about the whole project. Do not start from a list of narrow questions
- **Then probe, with no question limit,** until every checklist item in `interview.md` is satisfied. Stop early only for items the developer explicitly leaves open
- **One question per message**, with a progress line above it
- If the developer gave a brief, read it all first instead of the opening question, and probe only its gaps
- Checklist items for a file skipped in Step 3 are not asked
- Write the files only after the developer confirms the playback

**Write.** For each open section in the files you wrote or overwrote in Step 4 — never in a skipped file:

- Replace `_To be defined._` with the content; keep the `<!-- open: ... -->` comment above it
- Use only what the developer said, confirmed in a playback, or the brief states. Do not invent features, entities, endpoints or roles to fill a gap
- What you cannot answer stays `_To be defined._`, and is listed as still open in the report
- Suggested tables in `context/04-schema.md` follow that file's fixed conventions and carry its audit columns
- Endpoints in `context/03-api-design.md` follow that file's resource rules and name the roles from the overview

## Step 6 — Stop

Do not lint, build, test, install, or commit. The `AGENTS.md` you just wrote forbids it until the developer says so, and that applies to you now.

## Step 7 — Report

```
## API context

Mode: interview (1 opening + 21 probing questions)

Written:     AGENTS.md, CLAUDE.md, context/ (5 of 6)
Overwritten: context/05-coding-rules.md
Skipped:     context/01-project-overview.md — kept, already filled

Still open (4):
  context/04-schema.md — Suggested tables: no entities given for billing
  context/06-security.md — Project-specific security
  ...
```

List every `_To be defined._` that remains: `grep -rn "_To be defined._" AGENTS.md context`.

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Writing a context file by hand instead of running the script | The fixed rules drift. Always `scaffold.mjs write` |
| Running it at a monorepo root | Run it inside `api/`; the context belongs to the API |
| Editing fixed text to suit this project | Fixed text is the same everywhere. Ask the developer |
| Filling an open section with a plausible guess | Probe until it is clear, or leave `_To be defined._` |
| Asking several questions in one message | One question per message; probe the answer before the next |
| Accepting "manage", "etc." or "admins" as an answer | Probe it — see the table in `interview.md` |
| Writing a file before the developer confirms the playback | Play back, correct, then write |
| Asking about entities from a blank page | Propose entities from the answers so far, then ask what is wrong |
| Stopping because "that's enough questions" | No limit. Stop only when the checklist is satisfied or the developer leaves an item open |
| Opening with a narrow question, or several | One general question first; probe from its gaps |
| Filling open sections in a file the developer kept | Only fill files written or overwritten in this run |
| Removing the `<!-- open: ... -->` comment after filling | Keep it; it marks where project content belongs |
| Running lint, tests or a commit afterwards | Step 6: stop and report |
