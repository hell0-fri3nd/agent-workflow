# Derive the remaining context

The sources are `context/00-project-overview.md` and `context/01-product-requirements.md`, as
written on disk. Read both in full, then fill the open sections of `02` to `06` from them, in
this order: `05` comes before `04`, because endpoints follow from the tables. Ask no new
questions here.

## What comes from where

| File — section | Derive from |
|----------------|-------------|
| `02-architecture.md` — Architecture setup | The setup defaults below, changed by Constraints and decisions |
| `02-architecture.md` — Project-specific decisions | Integrations and background work, Constraints and decisions, Non-functional requirements. A table: concern, decision, reason |
| `03-coding-rules.md` | Nothing. It has no open section; leave it as copied |
| `05-schema.md` — Suggested tables | Data, Business rules, Domains. Follow that file's naming, normalization and index rules; audit columns and `audit_events` are implied, not listed |
| `04-api-design.md` — Endpoints | Functional requirements, Users and roles, and the tables just written. Follow that file's resource rules |
| `06-security.md` — Project-specific security | Users and roles, who may see a row (Data), retention, regulated data, integrations |

## Rules

1. **Every line traces to a source.** End each decision, table purpose, endpoint and security
   rule with what it comes from: `(FR-3)`, `(Business rules)`, `(Data)`. A setup default is
   marked `(default)`. A line with no source is not written
2. **Every functional requirement is covered.** Each FR has at least one endpoint, or a
   background job under Project-specific decisions. List any FR with neither in the report
3. **Every role that calls an endpoint exists** in Users and roles
4. **A gap stays open.** When the sources do not settle a section, leave `_To be defined._`
   and report which requirement is missing. When a section needs nothing beyond the fixed
   rules, write "None beyond the fixed rules above."
5. **Do not change `00` or `01`** to make a derivation work. A contradiction between them goes
   in the report

## Setup defaults

Use these for whatever Constraints and decisions does not settle:

- `uv` with Python 3.12 and a committed `uv.lock`
- PostgreSQL in Docker Compose
- `.env` copied from `.env.example`
- `uv run alembic init -t async alembic`, then `alembic revision --autogenerate` and
  `alembic upgrade head`, run by a person
- `uv run fastapi dev app/main.py` in development, `uv run fastapi run app/main.py` in production
- `ruff format`, `ruff check` and `pytest` before a change is done
- SQLAlchemy 2.0 as the ORM, as the fixed rules are written

The BFF's issuer, the API's audience and the public-keys URL have no default. If they are not
in the sources, name the settings and list their values as still open in the report.

## When the developer chose SQLModel

Only when Constraints and decisions says SQLModel. Leave the fixed text as it is, and write
this under Project-specific decisions, which overrides it:

- The ORM is SQLModel. Wherever a context file says SQLAlchemy model, read SQLModel table
- Tables set `table=True` and declare columns with `Field`; `AuditBase` is a `SQLModel` class
  without `table=True`, and `audit_events` inherits `SQLModel` directly
- The session is `AsyncSession` from `sqlmodel.ext.asyncio.session`, queried with SQLModel's
  `select` and `session.exec(...)` instead of `session.scalars(...)`; nullable columns are
  wrapped in `col(...)` for `.is_(None)`
- `alembic/env.py` sets `target_metadata = SQLModel.metadata` instead of `Base.metadata`
