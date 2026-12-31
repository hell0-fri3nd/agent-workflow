# 06 — Security

Built against the **OWASP Top 10:2025** for web applications. Each risk has the rule this
codebase follows. An API behind this app follows the OWASP API Security Top 10 in its own
context.

## 1. OWASP Top 10:2025

| Risk | Rule |
|---|---|
| A01 Broken Access Control | Every read and write in `data/` checks the session and the user's permission for **that record**. A hidden button, a layout check or `proxy.ts` is never the only check. The server never fetches a URL taken from user input (SSRF) |
| A02 Security Misconfiguration | Security headers on every response (§4). No default credentials, no debug output or public source maps in production |
| A03 Software Supply Chain Failures | The lock file is committed and CI installs with `npm ci`. A new dependency needs a reason, an active maintainer and my approval. Known vulnerabilities are fixed before release. No scripts from a CDN |
| A04 Cryptographic Failures | HTTPS everywhere outside local development. No home-made cryptography. Tokens and personal data never in a URL, `localStorage` or a log; `audit_events` holds only the actor and client fields it defines |
| A05 Injection | Every input goes through zod on the server. No `dangerouslySetInnerHTML` with content from a user or the backend. A link from data is allowed only if it is `https:` or a relative path. Queries go through Prisma's query API; raw SQL only as a `db.raw.sql` template, never a joined string |
| A06 Insecure Design | Limits, approvals and states are enforced on the server, not only in the screen. Flows that can be abused (sign-in, reset, payment, invitations) are rate limited |
| A07 Authentication Failures | Sessions follow §2. Sign-in errors never say whether the account exists. The session id changes at sign-in, and sign-out ends the session on the server |
| A08 Software or Data Integrity Failures | Webhooks verify the sender's signature before reading the body. Backend responses are parsed with zod. A price, role or owner sent by the browser is never trusted |
| A09 Security Logging and Alerting Failures | Failed sign-ins, denied access and rejected webhooks are written to their module's `audit_events` (05 §4), sign-ins to `auth` and can raise an alert (§5) |
| A10 Mishandling of Exceptional Conditions | Fail closed: if a permission check errors, access is denied. Every segment has an `error.tsx`. Users see a plain message, never a stack trace or a backend message verbatim |

## 2. Sessions and Tokens

- The session lives in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie, read with
  `await cookies()` on the server. Never in `localStorage`
- A session has an expiry, and a role change or password change ends it
- Browser code never sees an access token, a refresh token or a backend credential

When the backend is an API built with `api-context`, this app is its **BFF**:

- It signs the user in and issues the access token (JWT, RS256, 15 minutes) and the refresh
  token (7 days). Both stay on the server side
- `data/` sends the access token as `Authorization: Bearer <token>`. The refresh token never
  goes to the API. It is replaced every time it is used
- The private key comes from the environment. A route handler publishes only the public keys,
  each with its `kid`

## 3. Server Actions and Route Handlers

- **Every Server Action is a public endpoint.** It validates its input with zod and checks the
  session and permission, even when the button that calls it is hidden
- Next.js compares `Origin` with the host for Server Actions, but lets a request without an
  `Origin` through, and it does not authenticate anyone. Add hosts to `allowedOrigins` only
  for a known proxy
- That origin check does not cover route handlers. One that changes data verifies a signature
  or the session **and** the origin
- `GET` never changes data
- Redirect targets taken from input must be relative paths inside the app
- Uploads: a size limit, the type checked by content and not by name, a generated file name

## 4. Headers

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`, scripts by nonce, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains`, in production |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Camera, microphone and location off unless a requirement needs them |

The nonce is new for every request and set in `proxy.ts`, so those pages render dynamically.
The other headers are set in `next.config.ts`. An outside host is added to the policy by
name, never as `*`.

## 5. Secrets, Data and Logs

- Secrets, tokens and backend URLs with credentials stay on the server: in `data/`,
  `actions/`, `prisma/` and `lib/env.ts`. A Client Component never receives them as props
- Data passed to a Client Component is shaped for it: only the fields the screen shows,
  never a whole backend record
- Pages with personal data are never stored in a shared cache
- Security events and changes to business data go to their module's `audit_events`. When an API owns the data, the
  API keeps those tables, and this app logs its own events on the server
- Logs say who, what, when and the result. They never hold a password, token, cookie or full
  card number

## 6. Project-Specific Security
<!-- open: requirements beyond the above — regulated or personal data, retention, extra roles, external identity provider, outside hosts the policy must allow -->
_To be defined._
