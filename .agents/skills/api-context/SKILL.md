---
name: api-context
description: Use when starting or setting up a standalone FastAPI backend (API only, no web/ app), when someone asks to create, generate or scaffold an API's context files, AGENTS.md or CLAUDE.md, or asks for "the API context" — project overview, product requirements, architecture, API design, schema, coding rules, security.
---

# API Context

## Overview

You are setting up the documents every later agent session will treat as the authority for this API. The fixed rules — stack, layered architecture, API design, schema conventions, coding rules, security, audit columns — are the same in every project and come from the templates **exactly as written**. Only the sections marked open belong to this project.

Never retype a template. The script copies them byte for byte; you only ever edit inside open sections.

## When to Use

- A new or existing repository that is a single FastAPI application needs its context
- Someone asks for `AGENTS.md`, `CLAUDE.md`, or the `context/` folder for an API
- Not for a monorepo with both `api/` and `web/`: use `monorepo-context`. The script refuses a monorepo root; run it inside `api/` only when the developer wants the API's context alone

## What It Writes

```
AGENTS.md                         # workflow rules + which context to read
CLAUDE.md                         # @AGENTS.md
context/
  00-project-overview.md          # project, roles, main flow
  01-product-requirements.md      # scope, functional and non-functional requirements, business rules, data, sign-in, integrations, constraints
  02-architecture.md              # stack, layers, modules, folder structure, configuration
  03-coding-rules.md              # principles, Pythonic rules, Pydantic, errors, async
  04-api-design.md                # resources, status codes, errors, lists, endpoints
  05-schema.md                    # naming, normalization, indexes, transactions, audit columns, audit_events, suggested tables
  06-security.md                  # OWASP API Top 10, JWT validation, secrets, logging
```

## Open Sections

An open section is a `<!-- open: ... -->` comment followed by `_To be defined._`:

```md
## Main flow
<!-- open: the most important flow, as numbered steps — who acts, what the system does, and what happens when a step is rejected, cancelled, late or fails -->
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

The default is **interview mode**: you ask probing questions until the project overview and the product requirements are satisfied, write those two, then derive the open sections of `02` to `06` from them.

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
| `context/00-project-overview.md` | every open section |
| `context/01-product-requirements.md` | every open section |

- **Open with one general question** about the whole project. Do not start from a list of narrow questions
- **Then probe, with no question limit,** until every checklist item in `interview.md` is satisfied. Stop early only for items the developer explicitly leaves open
- **Ask only about these two files.** The rest is derived in Step 6, not asked
- **One question per message**, with a progress line above it
- If the developer gave a brief, read it all first instead of the opening question, and probe only its gaps
- Checklist items for a file skipped in Step 3 are not asked
- Write the two files only after the developer confirms the playback

**Write.** These rules hold here and in Step 6. For each open section in the files you wrote or overwrote in Step 4 — never in a skipped file:

- Replace `_To be defined._` with the content; keep the `<!-- open: ... -->` comment above it
- Where an empty table follows `_To be defined._`, fill that table instead of adding a new one
- In `00` and `01`, use only what the developer said, confirmed in a playback, or the brief states. In `02` to `06`, use only what follows from `00` and `01`, or a default listed in `derive.md`. Never invent features, entities or roles to fill a gap
- What you cannot answer stays `_To be defined._`, and is listed as still open in the report

## Step 6 — Derive the Rest (interview mode only)

Once `00` and `01` are written, or if the developer kept them, read [derive.md](derive.md) and follow it. It fills, with no further questions:

| File | Sections |
|------|----------|
| `context/02-architecture.md` | Modules, Architecture setup, Project-specific decisions |
| `context/04-api-design.md` | Endpoints |
| `context/05-schema.md` | Suggested tables |
| `context/06-security.md` | Project-specific security |

`context/03-coding-rules.md` has no open section and stays as copied.

**Check the budget.** Each file in `context/` has a standard budget of **3,000 tokens**, fixed text included, because later sessions load these files whole. `context/05-schema.md` has 4,500, because its fixed rules alone take about 3,400. After writing, run:

```bash
node <skill>/scripts/scaffold.mjs budget
```

It estimates tokens as characters / 4. For each file with `"over": true`:

1. Shorten the open sections: one line per bullet or table row, no fact stated twice, no background story
2. Run it again. If it is still over, keep every requirement and rule, and tell the developer in the report which file is over and by how much

## Step 7 — Stop

Do not lint, build, test, install, or commit. The `AGENTS.md` you just wrote forbids it until the developer says so, and that applies to you now.

## Step 8 — Report

```
## API context

Mode: interview (1 opening + 17 probing questions)

Written:     AGENTS.md, CLAUDE.md, context/ (6 of 7)
Overwritten: none
Skipped:     context/06-security.md — kept, already filled

Budget:      all within budget (largest: context/05-schema.md, ~3,400 of 4,500)

Derived from 00 and 01 — please review:
  context/02-architecture.md — 3 modules, 4 decisions, setup steps (defaults: Poetry, SQLAlchemy)
  context/04-api-design.md — 14 endpoints, covering FR-1 to FR-11
  context/05-schema.md — 6 tables
Not covered: FR-12 — no endpoint or job follows from it

Still open (2):
  context/05-schema.md — Suggested tables: Data names no entities for billing
  context/02-architecture.md — BFF issuer, audience and public-keys URL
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
| Asking the developer about endpoints, tables or setup commands | Derive them in Step 6 from the overview and requirements |
| Deriving a line that traces to no requirement | Every derived line names its source; otherwise leave it out |
| Dropping a requirement to fit the token budget | Shorten the wording. If still over, report it |
| Stopping because "that's enough questions" | No limit. Stop only when the checklist is satisfied or the developer leaves an item open |
| Opening with a narrow question, or several | One general question first; probe from its gaps |
| Filling open sections in a file the developer kept | Only fill files written or overwritten in this run |
| Removing the `<!-- open: ... -->` comment after filling | Keep it; it marks where project content belongs |
| Running lint, tests or a commit afterwards | Step 7: stop and report |
