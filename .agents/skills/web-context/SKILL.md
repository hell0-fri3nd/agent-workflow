---
name: web-context
description: Use when starting or setting up a Next.js frontend (a full-stack Next.js monolith with Prisma, or a web app only; no separate api/ backend in the same folder), when someone asks to create or scaffold a web app's context files, AGENTS.md or CLAUDE.md, or asks for "the web context" — project overview, product requirements, architecture, coding rules, design system, schema, security.
---

# Web Context

## Overview

You are setting up the documents every later agent session will treat as the authority for this web app. The fixed rules — stack, folders, data flow, security, coding rules, the design system's laws, states and accessibility — are the same in every project and come from the templates **exactly as written**. Only the sections marked open belong to this project: what it is, how it is set up, and how it looks.

Never retype a template. The script copies them byte for byte; you only ever edit inside open sections.

## When to Use

- A new or existing repository that is a single Next.js application needs its context
- Someone asks for `AGENTS.md`, `CLAUDE.md`, or the `context/` folder for a web app
- Not for a monorepo with both `api/` and `web/`: use `monorepo-context`. The script refuses a monorepo root; run it inside `web/` only when the developer wants the web app's context alone

## What It Writes

```
AGENTS.md                         # workflow rules + which context to read
CLAUDE.md                         # @AGENTS.md
context/
  00-project-overview.md          # project, roles, main flow
  01-product-requirements.md      # scope, functional and non-functional requirements, business rules, data, sign-in, integrations, constraints
  02-architecture.md              # setup, decisions, stack, modules, folders, data flow, configuration
  03-coding-rules.md              # functions, naming, TypeScript, state, effects, the Next.js way, server code, components, no comments
  04-design-system.md             # screens, principles, UX laws, decision rules, accessibility, color, type, space, states, copy
  05-schema.md                    # PostgreSQL naming, modules as schemas, normalization, indexes, Prisma, audit_events, suggested tables
  06-security.md                  # OWASP Top 10:2025, sessions, Server Actions, headers, secrets
```

## Open Sections

An open section is a `<!-- open: ... -->` comment followed by `_To be defined._`:

```md
## Main flow
<!-- open: the most important flow, as numbered steps — who acts, what they do, what the system does, what they see next, and what happens when a step is rejected, cancelled, late or fails -->
_To be defined._
```

The comment is the prompt. Everything outside open sections is fixed — never edit it, even when it looks wrong for this project; ask the developer about it instead.

## Step 1 — Check the Root

Run from the app's root (the folder holding, or about to hold, `package.json` and `app/`). `<skill>` is the folder this `SKILL.md` is in.

```bash
node <skill>/scripts/scaffold.mjs check
```

If it reports a monorepo root, run it again inside `web/` (`--root web`) and use that root for every later step.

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
| `context/04-design-system.md` | Themes, Project tokens, Fonts and type roles, Shape and look, Project art — only what the developer says about the look |

- **Open with one general question** about the whole project. Do not start from a list of narrow questions
- **Then probe, with no question limit,** until every checklist item in `interview.md` is satisfied. Stop early only for items the developer explicitly leaves open
- **Ask only about these two files and the look.** The rest is derived in Step 6, not asked. The look comes from the project's `docs/ui-ux/` folder if it exists, otherwise from the standard admin layout; check for the folder before the first question
- **One question per message**, with a progress line above it
- If the developer gave a brief, read it all first instead of the opening question, and probe only its gaps
- Checklist items for a file skipped in Step 3 are not asked
- Write the files only after the developer confirms the playback

**Write.** These rules hold here and in Step 6. For each open section in the files you wrote or overwrote in Step 4 — never in a skipped file:

- Replace `_To be defined._` with the content; keep the `<!-- open: ... -->` comment above it
- Where an empty table follows `_To be defined._`, fill that table instead of adding a new one
- In `00`, `01` and the look sections of `04`, use only what the developer said, confirmed in a playback, or the brief states. Elsewhere in `02` to `06`, use only what follows from `00` and `01`, from `docs/ui-ux/`, or a default listed in `derive.md`. Never invent features, screens, roles, colors or fonts to fill a gap
- What you cannot answer stays `_To be defined._`, and is listed as still open in the report
- What the developer says about the look goes straight into `04`'s Themes, Project tokens, Fonts and type roles, Shape and look and Project art. In `04`, colors are tokens and their meaning; the values go in `app/globals.css`

## Step 6 — Derive the Rest (interview mode only)

Once `00` and `01` are written, or if the developer kept them, read [derive.md](derive.md) and follow it. It fills, with no further questions:

| File | Sections |
|------|----------|
| `context/02-architecture.md` | Modules, Architecture Setup, Project-Specific Decisions |
| `context/04-design-system.md` | Screens; Themes, Project tokens, Fonts and type roles, Shape and look and Project art when the interview left them open; App layout, Component inventory, Project UI/UX Rules |
| `context/05-schema.md` | Suggested Tables |
| `context/06-security.md` | Project-Specific Security |

`context/03-coding-rules.md` has no open section and stays as copied.

**Check the budget.** Each file in `context/` has a standard budget of **3,000 tokens**, fixed text included, because later sessions load these files whole. `context/04-design-system.md` has 4,000 and `context/05-schema.md` has 5,000, because their fixed rules alone take about 3,000 and 4,000. After writing, run:

```bash
node <skill>/scripts/scaffold.mjs budget
```

It estimates tokens as characters / 4. For each file with `"over": true`:

1. Shorten the open sections: one line per bullet or table row, no fact stated twice, no background story
2. Run it again. If it is still over, keep every requirement and rule, and tell the developer in the report which file is over and by how much

## Step 7 — Stop

Do not lint, type-check, build, install, test, or commit. The `AGENTS.md` you just wrote forbids it until the developer says so, and that applies to you now.

## Step 8 — Report

```
## Web context

Mode: interview (1 opening + 18 probing questions)

Written:     AGENTS.md, CLAUDE.md, context/ (6 of 7)
Overwritten: none
Skipped:     context/03-coding-rules.md — kept

Budget:      all within budget (largest: context/04-design-system.md, ~3,500 of 4,000)

Derived from 00 and 01 — please review:
  context/02-architecture.md — 5 decisions, setup steps (defaults: Node LTS, npm, PostgreSQL with Prisma)
  context/04-design-system.md — from docs/ui-ux/ (3 files): themes, 4 tokens, fonts, layout (defaults: type-role classes, docs/components.md)
  context/05-schema.md — 5 tables
  context/06-security.md — 3 rules
Not covered: FR-9 — no screen in Screens does it

Still open (1):
  context/01-product-requirements.md — Constraints and decisions: hosting not chosen
```

List every `_To be defined._` that remains: `grep -rn "_To be defined._" AGENTS.md context`.

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Writing a context file by hand instead of running the script | The fixed rules drift. Always `scaffold.mjs write` |
| Running it at a monorepo root | Run it inside `web/`; the context belongs to the web app |
| Editing fixed text to suit this project | Fixed text is the same everywhere. Ask the developer |
| Filling an open section with a plausible guess | Probe until it is clear, or leave `_To be defined._` |
| Putting a module in the URL, or making a route group per domain | A module is a route group `(<module>)/` in `(portal)/`; a domain is a plain folder inside it, and only the domain is in the URL: `/purchase-orders`. Besides `(auth)`, `(protected)`, `(portal)` and one group per module, ask before adding another group |
| Picking colors or fonts for the developer | Use what they said, then `docs/ui-ux/` if it exists, then the standard admin layout |
| Not checking for `docs/ui-ux/` | Check before the first question. If it exists, read every file in it |
| Asking several questions in one message | One question per message; probe the answer before the next |
| Accepting "clean", "modern" or "like Stripe" as a look | Probe it — see the table in `interview.md` |
| Writing a file before the developer confirms the playback | Play back, correct, then write |
| Asking the developer about folders, setup commands or type classes | Derive them in Step 6 from the overview, the requirements and the defaults |
| Deriving a color or font from the requirements | The look comes only from the developer, `docs/ui-ux/`, or the standard admin layout |
| Deriving a line that traces to no requirement | Every derived line names its source; otherwise leave it out |
| Dropping a requirement to fit the token budget | Shorten the wording. If still over, report it |
| Stopping because "that's enough questions" | No limit. Stop only when the checklist is satisfied or the developer leaves an item open |
| Filling open sections in a file the developer kept | Only fill files written or overwritten in this run |
| Removing the `<!-- open: ... -->` comment after filling | Keep it; it marks where project content belongs |
| Running lint, `tsc`, build or a commit afterwards | Step 7: stop and report |
