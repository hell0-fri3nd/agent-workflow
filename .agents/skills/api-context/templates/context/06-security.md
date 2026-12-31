# API security

Built against the **OWASP API Security Top 10 (2023)**. Each risk has the rule this
codebase follows.

## OWASP API Top 10

| Risk | Rule |
|------|------|
| API1 Broken object level authorization | Every query for a record is scoped to what the current user may see. Fetching by id alone is never enough; the service checks ownership or permission before returning or changing it |
| API2 Broken authentication | JWT validated on every request (below). The API holds no passwords, no refresh tokens and no signing key — the BFF does |
| API3 Broken object property level authorization | Input models use `extra="forbid"` and never accept `id`, audit columns, `role`, or other server-owned fields. Read models list exactly the fields a caller may see |
| API4 Unrestricted resource consumption | Pagination capped at 100. Request body size limited. Rate limits on expensive endpoints. Timeouts on every outbound call |
| API5 Broken function level authorization | Every endpoint declares the permission it needs. Admin endpoints are separate routes with their own permission, never a flag in the body |
| API6 Unrestricted access to sensitive business flows | Flows that can be abused — approval, payment — have rate limits and are audited |
| API7 Server side request forgery | The API never fetches a URL taken from a request. Outbound hosts are an allow list in settings |
| API8 Security misconfiguration | Debug off and docs (`/docs`, `/redoc`) disabled outside development. CORS allows only the client origins listed in settings. Security headers set. Errors never show a stack trace |
| API9 Improper inventory management | Every route is versioned under `/api/v1` and appears in OpenAPI. A retired version is removed, not left running |
| API10 Unsafe consumption of APIs | Responses from external APIs are parsed into Pydantic models and treated as untrusted input |

## JWT validation — always

Every request except `GET /api/v1/health` passes through
`get_current_user` in `core/security.py`, which:

1. Reads `Authorization: Bearer <token>`. Missing → `401`
2. Decodes with PyJWT, passing the expected algorithm explicitly:
   `jwt.decode(token, key, algorithms=["RS256"], audience=..., issuer=...)`, with `key`
   taken from the BFF's public keys by the token's `kid`
   — never `algorithms` taken from the token header, never `alg: none`
3. Requires `exp`, `iat`, `sub`, `iss`, `aud`; rejects an expired, not-yet-valid, or wrong
   issuer or audience token → `401`
4. Builds `CurrentUser` from the claims — `sub` as the id, `roles` as the roles. It does
   not load a user from the database
5. Logs every rejection to the called module's `audit_events` as `access.denied`, without the token

| Token | Lifetime | Issued and stored by | Seen by the API |
|-------|----------|----------------------|-----------------|
| Access | 15 minutes | BFF | Yes, on every request |
| Refresh | 7 days | BFF | Never |

Keys: RS256. The private key lives only in the BFF. The API fetches the BFF's public keys
from the URL in settings, caches them, and picks one by the token's `kid`, so a rotated key
verifies old tokens until they expire.

## Input and data

- SQL only through SQLAlchemy `select` expressions or bound parameters — never an f-string in a query
- Every input validated by Pydantic before it reaches a service
- File uploads: size limit, content type checked by content not by name, stored outside the
  web root under a generated name
- Personal data returned only to those who need it; never logged, except the actor and
  client fields of `audit_events`

## Secrets

- From the environment only, through `Settings`. Never in code, a committed file, a log, or
  an error message
- `.env` is gitignored. `.env.example` has every variable and no values

## Logging

- Every security event and every change to business data goes to its module's `audit_events` — see [05-schema.md](05-schema.md)
- Never log a password, token, key, full card number, or the `Authorization` header
- Every log line carries the `request_id`

## Headers and transport

- HTTPS only outside local development
- CORS: only the client origins listed in `Settings`; never `*` with credentials
- Responses: `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` on authenticated
  responses, no `Server` version banner

## Project-specific security
<!-- open: requirements beyond the above — regulated data, retention, extra roles, external identity provider -->
_To be defined._
