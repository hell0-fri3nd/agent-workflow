# API architecture

## Architecture setup

How the project is set up from an empty folder, and how it is run and checked day to day.
These steps are for a person. An agent writes the files and **does not run** the commands —
see [AGENTS.md](../AGENTS.md).

<!-- open: numbered steps with the exact commands — Python version and Poetry, dependencies, the order to write core/, the modular monolith (one package per module and one per domain from Modules, each module's `__init__.py` and `api.py`, mounted in `main.py`), environment file, local database, migrations, running in development and production, the checks before a change is done -->
_To be defined._

## Project-specific decisions
<!-- open: decisions that differ from or add to the sections below — the ORM if not SQLAlchemy, background jobs, caching, file storage, external clients -->
_To be defined._

## Stack

| Concern | Choice |
|---------|--------|
| Language | Python 3.12+ |
| Packages | Poetry, with a committed `poetry.lock` and `package-mode = false` |
| Framework | FastAPI |
| Database | PostgreSQL, newest stable major, through `asyncpg` |
| Tables and queries | SQLAlchemy 2.0 (`Mapped` models, `select`, `AsyncSession`); SQLModel only when chosen under Project-specific decisions |
| Migrations | Alembic |
| Validation and settings | Pydantic v2, `pydantic-settings` |
| Tokens | PyJWT — validation only; the API never issues a token |
| Tests | `pytest`, `httpx` |

Another library may be added when the stack does not cover a need. Add it to the table
above with the reason, in the same change that introduces it.

## Style: a modular monolith, split by module and domain, layered

One deployable application. Inside it, the code is split by **module** — a bounded area of
the business (`inventory`, `procurement`, `billing`) that owns its own tables, in its own
PostgreSQL schema. A module holds one or more **domains** — the smaller parts with their own
endpoints (`purchase_orders`, `suppliers`). Each domain is split into **layers**.

```
HTTP ─▶ router ─▶ service ─▶ model (SQLAlchemy) ─▶ PostgreSQL
          │          │
       schemas    business rules
          │
     dependencies
```

| Layer | File | Does | Never |
|-------|------|------|-------|
| Router | `router.py` | Declares endpoints, takes schemas and dependencies, calls one service method, returns a schema | Business logic, queries, session use |
| Schemas | `schemas.py` | Pydantic classes for every request and response | Database access |
| Service | `services.py` | Service classes: business rules, use cases and queries for this domain; owns the transaction | HTTP types (`Request`, `HTTPException`) |
| Dependencies | `dependencies.py` | Dependency classes for `Depends`: the service, permission checks, filters, the current record by id | Business rules |
| Model | `models.py` | SQLAlchemy models for this domain | Logic beyond the mapping |

Rules:

1. A layer calls only the layer below it. A router never touches the session or a model
2. **A module is used from outside only through its package `__init__.py`** — its public
   surface, listed in `__all__`, re-exporting what its domains offer: services, schemas, `ROUTERS`.
   Another module never imports a domain's files or `models`, and calls the service, never the
   tables. Inside one module, a domain uses another domain only through that domain's `__init__.py`
3. **A module owns its tables.** Only its own code writes them; a foreign key may cross modules —
   see [05-schema.md](05-schema.md)
4. Services raise the exceptions in `core/exceptions.py`. They are mapped to HTTP errors
   once, in `core/errors.py`, never in a service
5. The session comes from a dependency; a service commits once per use case
6. Shared needs — used by two or more modules — move to `core/`

## Modules
<!-- open: one row per module, derived from the Module and Domain columns of the functional requirements — its name (snake_case), which is also its folder in app/ and its PostgreSQL schema, its domains (plural, snake_case), and what it is responsible for -->
_To be defined._

| Module | Domains | Responsible for |
|--------|---------|-----------------|

## Folder structure

```
/
├── AGENTS.md                    # agent workflow rules and where to read
├── CLAUDE.md                    # @AGENTS.md
├── context/                     # these context documents
├── pyproject.toml
├── poetry.lock
├── alembic.ini
├── alembic/
│   ├── env.py                   # imports every domain's models, include_schemas=True
│   └── versions/
├── app/
│   ├── main.py                  # create_app(): mounts every module's ROUTERS under /api/v1
│   ├── core/
│   │   ├── config.py            # Settings (pydantic-settings), read once
│   │   ├── database.py          # engine, get_session, SessionDep
│   │   ├── security.py          # JWT validation, CurrentUser from the token's claims
│   │   ├── exceptions.py        # NotFoundError, ConflictError, PermissionDeniedError ...
│   │   ├── errors.py            # exception → HTTP error mapping
│   │   ├── audit.py             # the one writer of audit_events; the caller passes its module's AuditEvent
│   │   ├── pagination.py        # Page[T], PageParams
│   │   └── models.py            # Base with the naming convention; AuditBase: the audit columns; AuditEventBase
│   └── <module>/                # a real name: inventory, procurement, billing
│       ├── __init__.py          # from .api import ROUTERS; the module's public surface (__all__)
│       ├── api.py               # ROUTERS = [<domain>_router, ...]
│       ├── models.py            # AuditEvent: this module's audit_events
│       └── <domain>/            # purchase_orders, suppliers
│           ├── __init__.py      # public surface: router, services, schemas, dependencies (__all__)
│           ├── router.py        # endpoints
│           ├── schemas.py       # Pydantic classes
│           ├── services.py      # service classes
│           ├── dependencies.py  # dependency classes
│           └── models.py        # SQLAlchemy models
└── tests/
    ├── unit/<module>/<domain>/
    └── integration/<module>/<domain>/
```

A module sits directly in `app/`, named after the business area its domains belong to. There
is no `modules/` or `domains/` folder, and `core` is never a module name.

Naming: modules and domains are `snake_case` folders, domains plural. A domain's router declares
its own path in kebab-case — `APIRouter(prefix="/purchase-orders", tags=["purchase-orders"])`
— and `main.py` mounts it under `/api/v1`.

Adding a module or a domain is described in [04-api-design.md](04-api-design.md).

## Configuration

- All configuration comes from environment variables through one `Settings` class in
  `core/config.py`. Nothing reads `os.environ` directly
- Secrets — such as the database URL — come only from the environment, never from code or a
  committed file. `.env` is gitignored; `.env.example` lists every variable with no values
- The token settings — the BFF's issuer, the API's audience, and the URL of the BFF's public
  keys — are environment variables too, one set per environment

## Authentication

The API does not sign anyone in and does not own tokens. A **BFF** (backend for frontend)
does:

```
client ─▶ BFF ─▶ API
          │       └─ validates the access token on every request
          └─ signs the user in, issues and refreshes the tokens
```

| Token | Lifetime | Issued by | Reaches the API |
|-------|----------|-----------|-----------------|
| Access (JWT) | 15 minutes | BFF | Yes — `Authorization: Bearer <token>`, sent by the BFF |
| Refresh | 7 days | BFF | Never |

- The API only **validates** the access token — see [06-security.md](06-security.md). It
  holds no signing key, no passwords and no refresh tokens, and has no sign-in, refresh or
  sign-out endpoint
- Who the user is comes from the token: `sub` is the user id (it fills `created_by` and
  `updated_by`), and the `roles` claim says what they may do. The API keeps no `users`
  table by default
- A project that differs — the API issues its own tokens, or keeps its own user data —
  records it under Project-specific decisions above
