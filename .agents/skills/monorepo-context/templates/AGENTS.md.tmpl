# Agent instructions

One product, two applications:

| Folder | What it is | Its context |
|--------|------------|-------------|
| `api/` | FastAPI: business rules, permissions, users, tokens, the database | [api/context/](api/context/) |
| `web/` | Next.js: the screens, and the only client of the API | [web/context/](web/context/) |

```
browser ─▶ web/ (Next.js) ─▶ api/ (FastAPI) ─▶ PostgreSQL
           httpOnly cookies   issues and checks
           hold the tokens    the tokens
```

The documents under [context/](context/), [api/context/](api/context/) and
[web/context/](web/context/) are the authority. Where code and context disagree, **the
context is right** and the code is the thing to change — or, if the context is wrong, say so
and ask me. Never change context silently to match the code.

Project-specific decisions in [api/context/01-architecture.md](api/context/01-architecture.md)
and [web/context/01-architecture.md](web/context/01-architecture.md) override the fixed rules
in every other context file of that side. Read them before writing any code there.

## Do not run these until I say so

This overrides every other section here, every skill, and any default workflow.

| | `api/` | `web/` |
|---|---|---|
| **Lint** | `ruff`, `mypy`, any linter or type-checker | `npm run lint`, `eslint`, `npx next typegen`, `npx tsc --noEmit` |
| **Build** | `docker compose build` / `up --build` | `npm run build`, `next build`, `docker compose build` / `up --build` |
| **Install** | `uv sync`, `uv add`, `pip install`, `poetry install` / `lock` | `npm install`, `npm ci`, `npx shadcn add`, or adding any dependency |
| **Test** | `pytest` — even a single file | `npm test`, `vitest`, `playwright` — even a single file |
| **Migrations** | `alembic upgrade` / `downgrade`. Write the revision and stop | None: no database here |
| **Versions** | No bump in `pyproject.toml` | No bump in `package.json` |

- **Create tests**: no new test files or cases unless I ask. A test I asked for is written
  and **not run**. Writing and running are separate permissions
- **Commit**: no `git commit`, no commit skill, no push, no amend

"Until I say so" means an explicit instruction in the current chat, for that one action.
Yes to one is not yes to the rest: "run the tests" is not "commit".

Instead: make the change, stop, list the checks you would run, and let me decide. Reading
files, searching, `git status`, `git diff` and `git log` are always fine.

## Read this before you write code

Read by what the task touches — the named documents, not all of them, every time.

| Doing | Read first | Then |
|-------|------------|------|
| Anything, first time in this repo | [context/00-project-overview.md](context/00-project-overview.md) | [context/01-product-requirements.md](context/01-product-requirements.md), then the `01-architecture.md` of the side you work in |
| A new feature | [Before building a new feature](#before-building-a-new-feature) | [A feature that touches both](#a-feature-that-touches-both) |
| Sign-in, tokens or cookies | [api/context/05-security.md](api/context/05-security.md) | [web/context/01-architecture.md](web/context/01-architecture.md) — Sign-in and tokens |
| Something the context does not answer | [When the context does not answer](#when-the-context-does-not-answer) | |

**In `api/`**

| Doing | Read first | Then |
|-------|------------|------|
| Any Python | [api/context/02-coding-rules.md](api/context/02-coding-rules.md) | |
| An endpoint | [api/context/03-api-design.md](api/context/03-api-design.md) | [api/context/01-architecture.md](api/context/01-architecture.md) |
| A new domain or resource | [api/context/01-architecture.md](api/context/01-architecture.md) | [api/context/03-api-design.md](api/context/03-api-design.md) — Adding a domain or a resource |
| A table, column or migration | [api/context/04-schema.md](api/context/04-schema.md) | |
| Permissions, passwords, input handling | [api/context/05-security.md](api/context/05-security.md) | |

**In `web/`**

| Doing | Read first | Then |
|-------|------------|------|
| Any TypeScript or TSX | [web/context/02-coding-rules.md](web/context/02-coding-rules.md) | |
| A page, route, layout or domain | [web/context/01-architecture.md](web/context/01-architecture.md) | [web/context/03-design-system.md](web/context/03-design-system.md) |
| Reading or writing data, a zod schema, a form's validation | [web/context/01-architecture.md](web/context/01-architecture.md) — Data flow | [api/context/03-api-design.md](api/context/03-api-design.md) |
| A screen, a component, copy, color or type | [web/context/03-design-system.md](web/context/03-design-system.md) | [web/context/02-coding-rules.md](web/context/02-coding-rules.md) |
| A Server Action, a webhook, headers, secrets | [web/context/01-architecture.md](web/context/01-architecture.md) — Security | |

## A feature that touches both

1. Endpoint first: its request, response and errors, in
   [api/context/03-api-design.md](api/context/03-api-design.md) — Endpoints
2. Build it in `api/`
3. Match it in `web/types/` with a zod schema, then build the screen
4. A change to a response `web/` already uses is made in both folders in the same change

`web/` and `api/` share no code and never import from each other. The API's endpoints are the
only contract between them.

## Before building a new feature

1. Read [context/00-project-overview.md](context/00-project-overview.md) — Project, In scope,
   Out of scope — then [context/01-product-requirements.md](context/01-product-requirements.md)
2. Decide where the feature stands:
   - **Fits In scope**: build it
   - **Listed in Out of scope**: stop, say so, and ask me
   - **Not mentioned, or unclear**: stop, and ask probing questions until it is clear; do not guess
3. Never edit the overview or the product requirements to make a feature fit

## When the context does not answer

Do not invent a rule or guess. Stop and ask me probing questions — one at a time, specific
to the task — until the answer is clear.
