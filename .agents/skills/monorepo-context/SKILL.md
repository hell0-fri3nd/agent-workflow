---
name: monorepo-context
description: Use when starting or setting up a monorepo with a FastAPI api/ and a Next.js web/ in one repository, when someone asks to create or scaffold its context files, AGENTS.md or CLAUDE.md, or asks for "the monorepo context" or "the full-stack context" — one interview, then root, api and web context files.
---

# Monorepo Context

## Overview

You are setting up the documents every later agent session will treat as the authority for one product with two applications: a FastAPI `api/` and a Next.js `web/`. One interview fills the overview and the requirements at the root. Everything else is split from those two into the side it belongs to.

The fixed rules come from templates **exactly as written**. Never retype one: the script writes them, and you only ever edit inside open sections.

## When to Use

- A new or existing repository that has, or will have, both `api/` and `web/`
- Not for a single application: use `api-context` for a FastAPI API alone, `web-context` for a Next.js app alone

## What It Writes

```
AGENTS.md                         # workflow rules for both sides + which context to read
CLAUDE.md                         # @AGENTS.md
context/
  00-project-overview.md          # project, roles, main flow
  01-product-requirements.md      # scope, requirements, rules, data, sign-in, integrations, constraints
api/
  context/
    01-architecture.md            # stack, layers, modules, folders, configuration, authentication
    02-coding-rules.md            # Python, Pydantic, errors, async
    03-api-design.md              # resources, errors, lists, sign-in endpoints, live updates, endpoints
    04-schema.md                  # PostgreSQL standards, audit_events, identity tables, suggested tables
    05-security.md                # OWASP API Top 10, tokens, passwords, secrets, logging
web/
  context/
    01-architecture.md            # stack, folders, data flow, cookies and refresh, live updates
    02-coding-rules.md            # TypeScript, state, effects, the Next.js way, no comments
    03-design-system.md           # tokens, type, layout, screens, states, accessibility, copy
    04-security.md                # OWASP Top 10, cookies, CSRF, headers, secrets
```

There is one `AGENTS.md` and one `CLAUDE.md`, at the root. `api/` and `web/` hold only their `context/`.

**Sign-in is fixed.** The API owns users and issues a 15-minute access token and a 7-day refresh token. The web app keeps both in `HttpOnly` cookies and refreshes them in `proxy.ts`. The browser never sees a token and never calls the API.

**Folders are fixed: a modular monolith.** A module is a business area with a real name, such as `procurement`; it owns one PostgreSQL schema. A domain is a part of a module, such as `purchase_orders`. In `api/` a module is `app/<module>/` and a domain is `app/<module>/<domain>/`, never under a `modules/` or `domains/` folder. In `web/app/` the route groups are `(auth)`, `(protected)`, `(portal)` inside it, and one `(<module>)` group per module inside `(portal)/`; each domain is a plain folder in its module's group, and is in the URL. Public pages sit directly in `app/`. Ask the developer before adding another route group.

**Live updates are SSE.** FastAPI streams, one Next.js route relays, and the screen reads again. They are built only for screens whose requirements need them.

## Open Sections

An open section is a `<!-- open: ... -->` comment followed by `_To be defined._`. The comment is the prompt. Everything outside open sections is fixed — never edit it, even when it looks wrong for this project; ask the developer about it instead.

## Step 1 — Check the Root

Run from the folder that holds, or will hold, `api/` and `web/`. `<skill>` is the folder this `SKILL.md` is in.

```bash
node <skill>/scripts/scaffold.mjs check
```

If it reports a single application, run it in the parent folder (`--root ..`), and use that root for every later step.

## Step 2 — Choose the Mode

The default is **interview mode**: ask until the overview and the requirements are satisfied, write those two, then derive the rest.

Use **template mode** — fixed rules written, open sections left blank — only when the developer asks for blank templates. Do not offer it.

## Step 3 — Decide About Existing Files

From the `check` output, list every file with `"exists": true`. If there are none, go to Step 4. Otherwise ask once:

> N files already exist: <list>. **Skip all of them**, or **decide file by file**?

File by file, for each one offer: **keep**, **overwrite**, or **show differences**. To show differences:

```bash
git diff --no-index -- <template path from check> <target>
```

Never overwrite a file the developer did not name.

## Step 4 — Write

```bash
node <skill>/scripts/scaffold.mjs write --overwrite <target> --overwrite <target>
```

Pass one `--overwrite` per file the developer chose to overwrite, none otherwise. Existing files not named are skipped by the script.

## Step 5 — Interview (interview mode only)

Read [interview.md](interview.md) now, and follow it. It fills every open section of `context/00-project-overview.md` and `context/01-product-requirements.md`, and, with what the developer says about the look, the Themes, Project tokens, Fonts and type roles, Shape and look and Project art sections of `web/context/03-design-system.md`. Nothing else.

- **Open with one general question**, then probe with **no question limit** until every checklist item is satisfied
- **One question per message**, with a progress line above it
- If the developer gave a brief, read it all first instead of the opening question, and probe only its gaps
- Write the files only after the developer confirms the playback

**Write.** These rules hold here and in Step 6. For each open section in the files you wrote or overwrote in Step 4 — never in a skipped file:

- Replace `_To be defined._` with the content; keep the `<!-- open: ... -->` comment above it
- Where an empty table follows, fill that table instead of adding a new one
- In the two root files, use only what the developer said, confirmed in a playback, or the brief states. In `api/` and `web/`, use only what follows from those two, from `docs/ui-ux/`, or a default listed in `derive.md`. Never invent a feature, entity, screen, role, color or font to fill a gap
- What you cannot answer stays `_To be defined._`, and is listed as still open in the report

## Step 6 — Derive Both Sides (interview mode only)

Read [derive.md](derive.md) and follow it, with no further questions:

| File | Sections |
|------|----------|
| `api/context/01-architecture.md` | Modules, Architecture setup, Project-specific decisions |
| `api/context/04-schema.md` | Suggested tables |
| `api/context/03-api-design.md` | Endpoints |
| `api/context/05-security.md` | Project-specific security |
| `web/context/01-architecture.md` | Architecture Setup, Project-Specific Decisions |
| `web/context/03-design-system.md` | Every open section the interview left open |
| `web/context/04-security.md` | Project-Specific Security |

Both `02-coding-rules.md` files have no open section and stay as written.

**Check the budget.** Each context file has 3,000 tokens, fixed text included, because later sessions load them whole. `web/context/01-architecture.md` and `web/context/03-design-system.md` have 4,000, and `api/context/04-schema.md` has 4,500.

```bash
node <skill>/scripts/scaffold.mjs budget
```

For each file with `"over": true`, shorten the open sections and run it again. If it is still over, keep every requirement and rule, and say so in the report.

## Step 7 — Stop and Report

Do not lint, build, test, install, or commit. The `AGENTS.md` you just wrote forbids it until the developer says so, and that applies to you now.

```
## Monorepo context

Mode: interview (1 opening + 22 probing questions)

Written:     root 4, api 5, web 4
Overwritten: none
Skipped:     none
Budget:      all within budget

Derived from the overview and requirements — please review:
  api/context/01-architecture.md — 4 modules, 3 decisions, setup steps (defaults: Poetry, SQLAlchemy)
  api/context/04-schema.md — 6 tables, next to the identity tables
  api/context/03-api-design.md — 14 endpoints, covering FR-1 to FR-11
  web/context/01-architecture.md — 2 decisions, setup steps (defaults: Node LTS, npm)
  web/context/03-design-system.md — 9 screens, standard admin layout (default)
  web/context/04-security.md — 2 rules
Not covered: FR-12 — no endpoint or screen follows from it

Still open (1):
  context/01-product-requirements.md — Constraints and decisions: hosting not chosen
```

List every `_To be defined._` that remains: `grep -rn "_To be defined._" AGENTS.md context api/context web/context`.

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Writing a context file by hand | The fixed rules drift. Always `scaffold.mjs write` |
| Interviewing for the API, then again for the web app | One interview. Both sides are derived from it |
| Adding an `AGENTS.md` or `CLAUDE.md` inside `api/` or `web/` | One of each, at the root, covers both sides |
| Copying the overview or requirements into `api/` or `web/` | They live once, in the root `context/` |
| Giving the web app a database, or the browser a token | Sign-in and data flow are fixed; see the two `01-architecture.md` files |
| Creating `app/modules/` or `app/domains/`, or a route group per domain | `api/app/<module>/<domain>/`, and `(portal)/(<module>)/<domain>/` in `web/` |
| Adding a screen with no endpoint behind it, or the reverse | Step 6 checks each requirement on both sides |
| Asking about endpoints, tables, folders or setup commands | Derive them |
| Deriving a line that traces to no requirement | Every derived line names its source; otherwise leave it out |
| Removing the `<!-- open: ... -->` comment after filling | Keep it; it marks where project content belongs |
