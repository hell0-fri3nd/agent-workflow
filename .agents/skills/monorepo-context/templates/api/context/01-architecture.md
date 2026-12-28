# API architecture

## Architecture setup

How the project is set up from an empty folder, and how it is run and checked day to day.
These steps are for a person. An agent writes the files and **does not run** the commands —
see [AGENTS.md](../../AGENTS.md).

<!-- open: numbered steps with the exact commands — package manager and Python version, dependencies, the order to write core/, environment file, local database, migrations, running in development and production, the checks before a change is done -->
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

## Style: a modular monolith, domain driven and layered

One deployable application. Inside it, the code is split by **domain** — a bounded area of
the business (`auth`, `procurement`, `billing`). A domain holds one or more
**resources** — the things its endpoints expose (`purchase_orders`, `suppliers`). Each
resource is split into **layers**.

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
| Service | `services.py` | Service classes: business rules, use cases and queries for this resource; owns the transaction | HTTP types (`Request`, `HTTPException`) |
| Dependencies | `dependencies.py` | Dependency classes for `Depends`: the service, permission checks, filters, the current resource by id | Business rules |
| Model | `models.py` | SQLAlchemy models for this resource | Logic beyond the mapping |

Rules:

1. A layer calls only the layer below it. A router never touches the session or a model
2. **A resource is used from outside only through its package `__init__.py`** — its public
   surface, listed in `__all__`. Never import another resource's `models`, or reach into its
   files. Another domain calls the resource's service, never its tables
3. Services raise the exceptions in `core/exceptions.py`. They are mapped to HTTP errors
   once, in `core/errors.py`, never in a service
4. The session comes from a dependency; a service commits once per use case
5. Shared needs — used by two or more domains — move to `core/`

## Folder structure

```
api/
├── context/                     # these context documents
├── pyproject.toml
├── poetry.lock
├── alembic.ini
├── alembic/
│   ├── env.py                   # imports every resource's models, include_schemas=True
│   └── versions/
├── app/
│   ├── main.py                  # create_app(): mounts every domain's ROUTERS under /api/v1
│   ├── core/
│   │   ├── config.py            # Settings (pydantic-settings), read once
│   │   ├── database.py          # engine, get_session, SessionDep
│   │   ├── security.py          # tokens, password hashing, CurrentUser from the token's claims
│   │   ├── exceptions.py        # NotFoundError, ConflictError, PermissionDeniedError ...
│   │   ├── errors.py            # exception → HTTP error mapping
│   │   ├── audit.py             # the one writer of audit_events
│   │   ├── events/              # only with live updates: publish(), the listener, GET /events
│   │   ├── pagination.py        # Page[T], PageParams
│   │   └── models.py            # Base with the naming convention; AuditBase: the audit columns; AuditEvent
│   └── <domain>/                # a real name: auth, procurement, billing
│       ├── __init__.py          # from .api import ROUTERS
│       ├── api.py               # ROUTERS = [<resource>_router, ...]
│       └── <resource>/          # users, purchase_orders
│           ├── __init__.py      # public surface: router, services, schemas, dependencies (__all__)
│           ├── router.py        # endpoints
│           ├── schemas.py       # Pydantic classes
│           ├── services.py      # service classes
│           ├── dependencies.py  # dependency classes
│           └── models.py        # SQLAlchemy models
└── tests/
    ├── unit/<domain>/<resource>/
    └── integration/<domain>/<resource>/
```

A domain sits directly in `app/`, named after the business area its resources belong to. There
is no `domains/` folder, and `core` is never a domain name.

Naming: domains and resources are `snake_case` folders, resources plural. A resource's router declares
its own path in kebab-case — `APIRouter(prefix="/purchase-orders", tags=["purchase-orders"])`
— and `main.py` mounts it under `/api/v1`.

Adding a domain or a resource is described in [03-api-design.md](03-api-design.md).

## When a file outgrows one responsibility

A layer file starts as one module. It becomes a **package with one module per
responsibility** as soon as any of these is true:

1. It holds **more than one class** — two service classes, two dependency classes
2. Its functions or methods serve **more than one responsibility** — submitting an order
   and approving it are two, even inside one class
3. It passes **100 lines** — about 1,000 tokens, so an agent can read one responsibility
   whole and cheaply. Aim well under it; 100 is the maximum, not the target

One responsibility is one business rule or use-case group a person would name on its own:
`submission`, `approval`, `cancellation`, `receiving`. Not a technical grouping like `helpers` or `utils`.

```
purchase_orders/
├── __init__.py
├── router.py
├── schemas.py
├── models.py
├── dependencies.py
└── services/
    ├── __init__.py          # from .submission import SubmissionService; from .approval import ApprovalService; __all__
    ├── submission.py        # SubmissionService: draft, submit, withdraw
    └── approval.py          # ApprovalService: approve, reject
```

Rules:

- One responsibility per module, named after it in `snake_case`: `services/submission.py`,
  `services/approval.py`. One class per module, named after it: `SubmissionService`, `ApprovalService`
- The package `__init__.py` re-exports every public class and lists it in `__all__`, so
  callers keep importing `from .services import ApprovalService` — splitting never changes an import
- Modules in one package do not import each other's internals. Shared logic between them
  moves to a `_shared.py` module in that package, or to `core/` when another resource needs it
- The same rule applies to `schemas.py` → `schemas/`, `dependencies.py` → `dependencies/`,
  `router.py` → `routers/` and `models.py` → `models/`
- When the responsibilities are really separate resources — own endpoints, own tables —
  make a new resource instead of a package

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

- Users, roles, passwords and refresh tokens belong to the `auth` domain. Token and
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
