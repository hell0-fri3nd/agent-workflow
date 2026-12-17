# Interview

One open question first, then probing questions until every item on the checklist below is
satisfied. **There is no question limit.** The interview ends only when the checklist is
complete, or when the developer explicitly leaves an item open.

## 1. The opening question

Ask this once, as your first message (skip it if a brief was given — read the brief instead):

> Tell me about the project, in your own words, as much as you can: what problem it solves
> and for whom, who will use it and what they do, the main things it keeps track of, what
> happens step by step in the most important flow, and anything already decided about how
> it is built or where it runs. Long and messy is fine — I'll ask about the gaps.

## 2. The loop

After every answer:

1. **Map** the answer onto the checklist. An item is **satisfied** only when you could write
   it down without guessing — concrete names, roles, states, numbers. A mention is not enough
2. **Pick the biggest gap** — the first unsatisfied item in checklist order, unless the last
   answer opened a thread worth pulling now
3. **Ask one probing question** about it. One question per message
4. **Show progress** on one line above the question:
   `Overview 6/9 · Architecture 2/13 · Schema 1/7`

Repeat until every item is satisfied or left open by the developer. Then go to Playback.

Ask about the same item again — as many times as it takes — while the answer stays vague.
Change the angle each time (an example, a number, an edge case, options to choose from);
never repeat the same question word for word.

An item is **left open** only when the developer says so ("don't know yet", "skip", "leave
it open"). Then it stays `_To be defined._`, and you move on. Your own sense that
you have asked enough is not a reason to stop.

## 3. How to probe

| The answer... | Probe with |
|---------------|------------|
| Uses a vague verb — "manage", "handle", "process", "track" | "What exactly does a user do when they manage X? Walk me through one time." |
| Has no example | "Give me one real case, start to finish." |
| Says "users" or "admins" without detail | "Who is that person in real life, and what may they do that others may not?" |
| Ends in "etc." or "and so on" | "Name the rest, or tell me the list is complete." |
| Has no number where one matters | "Roughly how many — per day, in total, at peak?" |
| Describes only the happy path | "What happens when it is rejected, cancelled, late, or duplicated?" |
| Sounds like everything is in scope | "If the first release could only ship three of these, which three?" |
| Is "I'm not sure" | Offer two or three concrete options with their trade-off and ask which fits |
| Contradicts an earlier answer | Quote both and ask which is right |

For the schema, propose instead of asking from a blank page: "From what you described I
see these entities: … What is missing, and what is not really a thing of its own?"

## 4. The checklist

### Project overview → `context/01-project-overview.md`

| # | Satisfied when you know |
|---|-------------------------|
| O1 | The project's name, the problem, and who has it |
| O2 | Every role: who they are in real life, and what they may do that others may not |
| O3 | The most important flow, step by step |
| O4 | What the first release delivers |
| O5 | What is out of scope |
| O6 | The domains, each with what it is responsible for |
| O7 | The business rules: limits, approvals, states and who moves them |
| O8 | Load and data: users, peak requests, records per year — rough numbers |
| O9 | Response-time or uptime targets, and how long data must be kept |

### Architecture → `context/02-architecture.md` (Architecture setup, Project-specific decisions)

The stack and layers are fixed — never ask about them, except the ORM (A7).

| # | Satisfied when you know |
|---|-------------------------|
| A1 | Work outside a request — scheduled jobs, email, imports, reports — or that there is none |
| A2 | Every outside system it calls, what for, and what happens when it is down — or that there is none |
| A3 | File storage — what, how large, who may see it — or that there is none |
| A4 | Caching or live updates needed — or that neither is |
| A5 | Where it runs, and how many instances |
| A6 | Decisions or constraints already fixed by the developer or their organisation |
| A7 | The ORM: SQLModel (the default) or SQLAlchemy |

Architecture setup — what a person runs to go from an empty folder to a running, checked API:

| # | Satisfied when you know |
|---|-------------------------|
| A8 | The package manager and Python version, and whether the lock file is committed |
| A9 | How PostgreSQL runs locally — Docker, a local install, a shared server — and how the app connects |
| A10 | How the environment is supplied — `.env` locally, and where secrets come from elsewhere |
| A11 | How migrations are created and applied, by whom, and when — locally, in CI, on deploy |
| A12 | How the app is run in development and in production, and the checks before a change is done — formatter, linter, type checker, tests |
| A13 | The BFF's issuer, the API's audience, and the URL of the BFF's public keys — per environment |

If A7 is SQLAlchemy, write under Project-specific decisions: tables are SQLAlchemy 2.0
models (`DeclarativeBase`, `Mapped[...]`, `mapped_column`) queried with `select` and an
`AsyncSession` from `sqlalchemy.ext.asyncio`; `alembic/env.py` sets
`target_metadata = Base.metadata`; and wherever a context file says SQLModel, read
SQLAlchemy.

When the developer is unsure, offer these as the default and ask them to confirm or change it:
`uv` with Python 3.12 and a committed `uv.lock`; PostgreSQL in Docker Compose; `.env` from
`.env.example`; `uv run alembic init -t async alembic`, then `alembic revision --autogenerate`
and `alembic upgrade head` run by a person; `uv run fastapi dev app/main.py` in development
and `uv run fastapi run app/main.py` in production; `ruff format`, `ruff check` and `pytest`.

### Schema → `context/04-schema.md` (Suggested tables)

| # | Satisfied when you know |
|---|-------------------------|
| S1 | The entities, confirmed by the developer |
| S2 | Every relationship: one-to-many or many-to-many, and whether the child can exist alone |
| S3 | The states of each entity with a lifecycle |
| S4 | What must be unique, and within what (system-wide, per owner, per year) |
| S5 | Who may see a given row — everyone, its owner, a team, an organisation |
| S6 | Money, quantities and dates that a rule depends on |
| S7 | What is kept for a legal period, and anything that must be hard-deleted |

## 5. Playback

When the checklist is done, play back all three in one message:

- **Overview** — project, roles table, main flow, in scope, out of scope, domains table,
  business rules, numbers
- **Architecture** — a table: concern, decision, reason; then the setup as numbered steps
  with the exact commands
- **Schema** — the draft table (table, purpose, key columns, relations), following the
  file's naming rules; audit columns are implied, not listed
- **Left open** — every item the developer chose to leave open

Ask: "Is this right, and is anything missing?" A correction is a new answer: map it, and
probe again if it opens a gap. Write the files only after the developer confirms.

Other open sections — Endpoints in `03-api-design.md`, Project-specific security in
`06-security.md` — are filled only where the answers already cover them. Otherwise list them
as still open in the report.
