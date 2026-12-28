# 04 — Security

Built against the **OWASP Top 10:2025** for web applications. Each risk has the rule this
codebase follows. The API follows the OWASP API Security Top 10 in
[its own security file](../../api/context/05-security.md).

## 1. OWASP Top 10:2025

| Risk | Rule |
|---|---|
| A01 Broken Access Control | The API checks permission for **that record** on every call. A hidden button, a layout check or `proxy.ts` is never the only check. This server never fetches a URL taken from user input (SSRF) |
| A02 Security Misconfiguration | Security headers on every response (§5). No debug output and no public source maps in production |
| A03 Software Supply Chain Failures | The lock file is committed and CI installs with `npm ci`. A new dependency needs a reason, an active maintainer and my approval. Known vulnerabilities are fixed before release. No scripts from a CDN |
| A04 Cryptographic Failures | HTTPS everywhere outside local development. No home-made cryptography. Tokens and personal data never in a URL, `localStorage` or a log |
| A05 Injection | Every input goes through zod on the server. No `dangerouslySetInnerHTML` with content from a user or the API. A link from data is `https:` or a relative path |
| A06 Insecure Design | Limits, approvals and states are enforced by the API. The screen only shows them |
| A07 Authentication Failures | Sign-in and tokens follow §2. A sign-in error never says whether the account exists |
| A08 Software or Data Integrity Failures | The API's responses are parsed with zod. A webhook's signature is verified before its body is read. A price, role or owner sent by the browser is never trusted |
| A09 Security Logging and Alerting Failures | The API writes `audit_events`. Every call to it carries what it needs to name the real client (§6) |
| A10 Mishandling of Exceptional Conditions | Fail closed: if a check errors, access is denied. Every segment has an `error.tsx`. Users see a plain message, never a stack trace |

## 2. Cookies and Tokens

This app is the API's **BFF** (backend for frontend): it holds the tokens so the browser never
does. The flow is in [01-architecture.md](01-architecture.md) §6.

- Both tokens live only in `HttpOnly`, `Secure`, `SameSite=Lax` cookies. `Secure` is off only
  in local development over `http`
- A token never goes to a Client Component, a prop, a store, a URL, `localStorage` or a log
- The access token goes only to the API, as `Authorization: Bearer`. The refresh token goes only
  to `/auth/refresh` and `/auth/sign-out`
- A page is protected unless its path is listed as public in `lib/routes.ts`, so a forgotten
  path is closed, not open

## 3. CSRF

The browser sends cookies on its own, so another site could try to act as the user.

- `GET` never changes data
- Next.js compares `Origin` with the host for Server Actions. Add a host to `allowedOrigins`
  only for a known proxy
- That check does not cover route handlers. One that changes data checks the `Origin` itself,
  or a signature when an outside service calls it
- `SameSite` stays `Lax` or stricter, never `None`

## 4. Server Actions and Route Handlers

- **Every Server Action is a public endpoint.** It parses its input with zod and calls the API
  as the current user, even when its button is hidden
- Redirect targets taken from input are relative paths inside the app
- Uploads have a size limit, a type checked by content and not by name, and a generated file name
- **The live updates route** (01 §8) answers only a request with `Sec-Fetch-Site: same-origin`,
  sends no CORS headers, and returns `401` without a session. It relays only the event stream,
  never a path or URL chosen by the browser

## 5. Headers

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`, scripts by nonce, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains`, in production |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Camera, microphone and location off unless a requirement needs them |

The nonce is new for every request and set in `proxy.ts`, so those pages render dynamically.
The other headers are set in `next.config.ts`. An outside host is added to the policy by name,
never as `*`.

## 6. Secrets, Data and Logs

- Secrets and `API_URL` stay on the server. Neither starts with `NEXT_PUBLIC_`
- A Client Component receives only the fields the screen shows, never a whole API response
- A response for a signed-in user is never stored in a shared cache
- `apiFetch()` sends `X-Request-ID` (a new UUID), the client's address as `X-Forwarded-For` and
  its user agent, so the API's `audit_events` names the real client
- Logs never hold a password, token, cookie or full card number

## 7. Project-Specific Security
<!-- open: requirements beyond the above — personal or regulated data on screen, an outside identity provider, webhooks, outside hosts the policy must allow -->
_To be defined._
