# API architecture

## Architecture setup

How the project is set up from an empty folder, and how it is run and checked day to day.
These steps are for a person. An agent writes the files and **does not run** the commands —
see [AGENTS.md](../../AGENTS.md).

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
| Tokens and passwords | PyJWT, `argon2-cffi`. The API issues and validates its own tokens |
| Live updates | SSE with `fastapi.sse`, fed by PostgreSQL `LISTEN/NOTIFY`, only when a requirement needs them |
| Tests | `pytest`, `httpx` |

Another library may be added when the stack does not cover a need. Add it to the table
above with the reason, in the same change that introduces it.

## Style: a modular monolith, split by module and domain, and layered

One deployable application. Inside it, the code is split by **module** — a bounded area of
the business (`auth`, `procurement`, `billing`) that owns one PostgreSQL schema. A module holds
one or more **domains** — the parts its endpoints expose (`purchase_orders`, `suppliers`). Each
domain is split into **layers**.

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
   surface, listed in `__all__`. Never import another module's `models`, or reach into its
   domains. Another module calls a domain's service through that surface, never its tables.
   Inside a module, a domain uses another domain only through that domain's `__init__.py`
3. Services raise the exceptions in `core/exceptions.py`. They are mapped to HTTP errors
   once, in `core/errors.py`, never in a service
4. The session comes from a dependency; a service commits once per use case
5. Shared needs — used by two or more modules — move to `core/`

## Modules
<!-- open: the one list for both sides, derived from the Module and Domain columns of the functional requirements — one row per module: its name in api/ (snake_case), which is also its folder and its PostgreSQL schema; its route group in web/ (the same name in kebab-case, such as (procurement), or "none"); its domains (snake_case in api/, the same names in kebab-case as folders in web/, unique across the web app); and what it is responsible for. auth is always there; its sign-in screens are in (auth) -->
_To be defined._

| Module in `api/` | Route group in `web/` | Domains | Responsible for |
|------------------|-----------------------|---------|-----------------|

## Folder structure

```
api/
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
│   │   ├── security.py          # tokens, password hashing, CurrentUser from the token's claims
│   │   ├── exceptions.py        # NotFoundError, ConflictError, PermissionDeniedError ...
│   │   ├── errors.py            # exception → HTTP error mapping
│   │   ├── audit.py             # the one writer of audit_events; the caller passes its module's AuditEvent
│   │   ├── events/              # only with live updates: publish(), the listener, GET /events
│   │   ├── pagination.py        # Page[T], PageParams
│   │   └── models.py            # Base with the naming convention; AuditBase: the audit columns; AuditEventBase
│   └── <module>/                # a real name: auth, procurement, billing
│       ├── __init__.py          # from .api import ROUTERS; the module's public surface (__all__)
│       ├── api.py               # ROUTERS = [<domain>_router, ...]
│       ├── models.py            # AuditEvent: this module's audit_events
│       └── <domain>/            # users, purchase_orders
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

Adding a module or a domain is described in [03-api-design.md](03-api-design.md).

## Configuration

- All configuration comes from environment variables through one `Settings` class in
  `core/config.py`. Nothing reads `os.environ` directly
- Secrets — such as the database URL — come only from the environment, never from code or a
  committed file. `.env` is gitignored; `.env.example` lists every variable with no values
- The token settings — the issuer, the audience, the private key and the public keys — are
  environment variables too, one set per environment

## Authentication

The API signs users in and issues both tokens. The Next.js app in `web/` keeps them in
`HttpOnly` cookies and is the API's only client: the browser never calls the API and never
sees a token.

```
browser ─(httpOnly cookies)─▶ web ─(Authorization: Bearer)─▶ API
                                                             ├─ issues, rotates and revokes tokens
                                                             └─ validates the access token on every request
```

| Token | Form | Lifetime | Stored by the API |
|-------|------|----------|-------------------|
| Access | JWT, RS256 | 15 minutes | No |
| Refresh | 256-bit random string, not a JWT | 7 days from sign-in | Only its SHA-256 hash, in `refresh_tokens` |

- Users, roles, passwords and refresh tokens belong to the `auth` module. Token and
  password functions are in `core/security.py`
- `sub` is the user id (it fills `created_by` and `updated_by`), `roles` says what they may
  do, and `sid` is the session: the refresh token's `family_id`
- **Rotation:** each refresh returns a new pair and marks the old refresh token used. The new
  one keeps the first one's expiry, so the user signs in again after 7 days
- **Reuse:** a refresh token used a second time revokes its whole family. One used less than
  10 seconds ago gets a new pair instead, so parallel requests do not sign the user out
- **Sign-out, a password change, a role change and deactivation** revoke the user's refresh
  tokens. An access token already issued works until it expires, at most 15 minutes
- The endpoints are in [03-api-design.md](03-api-design.md), the tables in
  [04-schema.md](04-schema.md), the rules in [05-security.md](05-security.md)
