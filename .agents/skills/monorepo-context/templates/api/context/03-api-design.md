# API design

## Resources

| Rule | Example |
|------|---------|
| Every path starts with the version | `/api/v1/...` |
| Resources are plural nouns in kebab-case | `/api/v1/purchase-orders` |
| One resource by its id | `/api/v1/purchase-orders/{order_id}` |
| A child resource under its parent, one level deep at most | `/api/v1/purchase-orders/{order_id}/lines` |
| An action that is not CRUD is a sub-resource, named as a verb | `POST /api/v1/purchase-orders/{order_id}/approve` |
| No verbs in resource paths | not `/api/v1/getOrders` |
| JSON fields are `snake_case` | `created_at`, `order_id` |
| Ids are UUIDs | `"id": "0f8c..."` |
| Times are ISO 8601 in UTC | `"2026-01-31T09:30:00Z"` |

## Methods and status codes

| Method | Use | Success |
|--------|-----|---------|
| `GET` | Read one or a list | `200` |
| `POST` | Create, or perform an action | `201` with `Location`, or `200` for an action |
| `PATCH` | Partial update | `200` with the updated resource |
| `PUT` | Full replace — only where a resource is always sent whole | `200` |
| `DELETE` | Soft delete | `204` |

| Status | When |
|--------|------|
| `400` | The request is malformed |
| `401` | No token, or an invalid or expired token |
| `403` | Valid token, but not allowed |
| `404` | Not found — or not visible to this user. Never `403` for a record they may not know exists |
| `409` | Conflicts with the current state: a duplicate, or a stale version |
| `422` | Valid shape, invalid values (Pydantic validation) |
| `429` | Rate limit reached |
| `500` | Unexpected. The body never contains a stack trace or internal detail |

## Error shape

One shape for every error, everywhere:

```json
{
  "error": {
    "code": "purchase_order_not_found",
    "message": "Purchase order not found.",
    "details": [{ "field": "order_id", "issue": "does not exist" }],
    "request_id": "7d3c..."
  }
}
```

- `code` is stable, `snake_case`, and safe for a client to branch on
- `message` is safe to show a user
- `details` is optional; for `422`, one entry per invalid field
- `request_id` matches the `X-Request-ID` response header and the log entry

## Lists

Every list endpoint is paginated:

```
GET /api/v1/purchase-orders?page=1&size=20&sort=-created_at&status=open
```

```json
{ "items": [], "page": 1, "size": 20, "total": 0 }
```

- `size` defaults to 20 and is capped at 100
- `sort` names a field; a leading `-` means descending. Only whitelisted fields sort
- Filters are plain query parameters named after the field

## Non-negotiable features of every endpoint

1. Requires a valid JWT, except `GET /api/v1/health` and `POST` to `/auth/sign-in`,
   `/auth/refresh` and `/auth/sign-out`
2. Checks permission in the service before acting, not only in the router
3. Takes and returns Pydantic models — `response_model` is always declared, except on the event stream
4. Never returns a SQLAlchemy model or an internal id the client does not need, and never a
   token except from sign-in and refresh
5. Writes a row in its module's `audit_events` on create, update, delete and named actions
6. Sends `X-Request-ID`, a UUID, on every response
7. Is documented in OpenAPI with a summary and its error responses

## Adding a module or a domain

A new module:

1. Create `app/<module>/` with `__init__.py` (`from .api import ROUTERS`, and the module's
   public surface in `__all__`) and `api.py` (`ROUTERS = [...]`)
2. Name it in `snake_case` after its business area: `procurement` is a module, `purchase_orders` a
   domain. Never `core`
3. Mount its `ROUTERS` in `app/main.py` under `/api/v1`
4. Add it to [01-architecture.md](01-architecture.md) — Modules

A new domain inside a module:

1. Create `app/<module>/<domain>/` with `__init__.py`, `router.py`, `schemas.py`,
   `services.py`, `dependencies.py`, `models.py` — see [01-architecture.md](01-architecture.md)
2. The router declares its own path, the kebab-case form of the domain:
   `APIRouter(prefix="/purchase-orders", tags=["purchase-orders"])` →
   `/api/v1/purchase-orders`
3. Add the router to the module's `ROUTERS` in `api.py`, and the domain to the module's row in
   [01-architecture.md](01-architecture.md) — Modules
4. `__init__.py` exports the router, service, schemas and dependencies in `__all__` — not the models.
   The module's `__init__.py` re-exports only what another module uses
5. Tables inherit `AuditBase` from `core/models.py` and set `__tablename__` and the module's schema; names follow
   [04-schema.md](04-schema.md). Import the models in `alembic/env.py`
6. Raise the exceptions in `core/exceptions.py`; add a mapping in `core/errors.py` only for a new kind
7. Write the Alembic revision for its tables. Do not run it — see [AGENTS.md](../../AGENTS.md)

## Authentication endpoints (every project, non-negotiable)

| Method | Path | Takes | Returns |
|--------|------|-------|---------|
| `POST` | `/api/v1/auth/sign-in` | `email`, `password` | `200` with both tokens and their expiry; `401` `invalid_credentials` |
| `POST` | `/api/v1/auth/refresh` | `refresh_token` | `200` with a new pair; `401` `invalid_refresh_token` |
| `POST` | `/api/v1/auth/sign-out` | `refresh_token` | `204`, also when the token is unknown |
| `GET` | `/api/v1/auth/me` | the access token | `200` with the user's id, email, name and roles |

Only the first two ever return a token, always with `Cache-Control: no-store`. The API never
sets a cookie: that is the web app's job. Account creation and password reset follow Sign-in
and accounts in [01-product-requirements.md](../../context/01-product-requirements.md), under Endpoints.

## Live updates (SSE)

Only when a requirement needs a screen to change by itself. One endpoint serves every module:
`GET /api/v1/events`, called only by `web/`, with `response_class=EventSourceResponse` from
`fastapi.sse`. The code is in `core/events/`.

```
service ─ NOTIFY ─▶ PostgreSQL ─ LISTEN ─▶ every API instance ─ SSE ─▶ web/ ─ SSE ─▶ browser
```

```
event: purchase_order.updated
data: {"resource": "purchase_orders", "id": "0f8c..."}
```

- **An event says what changed, never the data.** The screen reads again through the normal
  endpoint, where permissions apply
- A service calls `publish()` inside the transaction that makes the change. PostgreSQL delivers
  it on commit, so a rollback sends nothing
- `publish()` names who may know: user ids or roles. The stream sends an event only to them,
  because even an id can reveal a record
- Each instance keeps one `LISTEN` connection, opened at startup, outside the session pool and
  not through a transaction pooler. It reconnects by itself
- **A stream holds no database session.** A `yield` dependency closes only after the response
  ends, so an open stream would keep a pool connection
- The stream closes when its access token expires. The browser reconnects with a new one
- Events are not stored or replayed: on reconnect the screen reads again
- Open streams per user are limited. A client too slow to read is disconnected

## Endpoints
<!-- open: per module, then per domain — method, path, what it does, who may call it -->
_To be defined._

| Method | Path | Does | Allowed roles |
|--------|------|------|---------------|
