# API security

Built against the **OWASP API Security Top 10 (2023)**. Each risk has the rule this
codebase follows.

## OWASP API Top 10

| Risk | Rule |
|------|------|
| API1 Broken object level authorization | Every query for a record is scoped to what the current user may see. Fetching by id alone is never enough; the service checks ownership or permission before returning or changing it |
| API2 Broken authentication | JWT validated on every request, refresh tokens rotated, passwords hashed with Argon2id, sign-in rate limited (below) |
| API3 Broken object property level authorization | Input models use `extra="forbid"` and never accept `id`, audit columns, `role`, or other server-owned fields. Read models list exactly the fields a caller may see |
| API4 Unrestricted resource consumption | Pagination capped at 100. Request body size limited. Rate limits on expensive endpoints. Timeouts on every outbound call |
| API5 Broken function level authorization | Every endpoint declares the permission it needs. Admin endpoints are separate routes with their own permission, never a flag in the body |
| API6 Unrestricted access to sensitive business flows | Flows that can be abused — approval, payment — have rate limits and are audited |
| API7 Server side request forgery | The API never fetches a URL taken from a request. Outbound hosts are an allow list in settings |
| API8 Security misconfiguration | Debug off and docs (`/docs`, `/redoc`) disabled outside development. CORS is off: browsers never call the API. Security headers set. Errors never show a stack trace |
| API9 Improper inventory management | Every route is versioned under `/api/v1` and appears in OpenAPI. A retired version is removed, not left running |
| API10 Unsafe consumption of APIs | Responses from external APIs are parsed into Pydantic models and treated as untrusted input |

## Tokens and passwords — always

Every request except `GET /api/v1/health`, `POST /api/v1/auth/sign-in`, `/refresh` and
`/sign-out` passes through `get_current_user` in `core/security.py`, which:

1. Reads `Authorization: Bearer <token>`. Missing → `401`
2. Decodes with PyJWT, passing the expected algorithm explicitly:
   `jwt.decode(token, key, algorithms=["RS256"], audience=..., issuer=...)`, with `key` taken
   from our own public keys by the token's `kid` — never `algorithms` taken from the token
   header, never `alg: none`
3. Requires `exp`, `iat`, `sub`, `sid`, `iss`, `aud`; rejects an expired, not-yet-valid, or
   wrong issuer or audience token → `401`
4. Builds `CurrentUser` from the claims — `sub` as the id, `roles` as the roles
5. Logs every rejection to the called module's `audit_events` as `access.denied`, without the token

**Keys.** RS256, one pair per environment, from the environment. The private key never leaves
the API. While a key is being replaced, the old public key stays until the tokens it signed
have expired.

**Refresh tokens.** From `secrets.token_urlsafe(32)`, stored only as a SHA-256 hash. Marking
one used and inserting the next is one transaction that locks the row. Reuse revokes the family
and writes `session.reuse_detected` with severity `critical`.

**Passwords.** Hashed with Argon2id (`argon2-cffi`). At least 12 characters, no composition
rules, refused when on a list of common passwords. Never logged or returned.

**Sign-in.** An unknown email, a wrong password and an inactive account give the same `401` in
the same time: a dummy hash is checked when the user does not exist. Limited per account and per
client address. Every sign-in, failure, refresh failure and sign-out goes to `auth.audit_events`.

**Client address.** Every request comes from `web/`, so `X-Forwarded-For` is trusted only from
its known addresses. Without that, limits and logs would see one client.

## Input and data

- SQL only through SQLAlchemy `select` expressions or bound parameters — never an f-string in a query
- Every input validated by Pydantic before it reaches a service
- File uploads: size limit, content type checked by content not by name, stored outside the
  web root under a generated name
- A live event carries a resource name and an id, only to the users or roles it is addressed to
- Personal data returned only to those who need it; never logged, except the actor and
  client fields of `audit_events`

## Secrets

- From the environment only, through `Settings`. Never in code, a committed file, a log, or
  an error message
- `.env` is gitignored. `.env.example` has every variable and no values

## Logging

- Every security event and every change to business data goes to its module's `audit_events` — see [04-schema.md](04-schema.md)
- Never log a password, token, key, full card number, or the `Authorization` header
- Every log line carries the `request_id`

## Headers and transport

- HTTPS only outside local development
- No CORS headers. The only client is the server side of `web/`. Where the network allows it,
  the API is not reachable from the internet
- Responses: `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` on authenticated
  responses, no `Server` version banner

## Project-specific security
<!-- open: requirements beyond the above — regulated data, retention, extra roles, external identity provider -->
_To be defined._
