# 01 — Architecture

How the web app is built: stack, folders, how data moves, and how a user stays signed in. How
code is written is in `02-coding-rules.md`, and UI is in `03-design-system.md`. The business
rules, the database and the endpoints belong to [the API](../../api/context/01-architecture.md).

## 1. Architecture Setup

How the project is set up from an empty folder, and how it is run and checked day to day.
These steps are for a person. An agent writes the files and **does not run** the commands —
see [AGENTS.md](../../AGENTS.md).

<!-- open: numbered steps with the exact commands — Node version and package manager, creating the app, adding shadcn/ui and its components, environment file, starting the API first, running in development and production, the checks before a change is done -->
_To be defined._

## 2. Project-Specific Decisions
<!-- open: decisions that differ from or add to the sections below — where it is hosted, an outside identity provider, live updates, file uploads, analytics, i18n -->
_To be defined._

## 3. Stack

| Concern | Choice |
|---|---|
| Framework | Next.js, App Router, React Server Components |
| Language | TypeScript, `strict` on |
| UI | shadcn/ui on Tailwind CSS, icons from `lucide-react` |
| Data | The FastAPI app in `api/`, over HTTP, from the server only. No database and no ORM here |
| Session | The API's access and refresh tokens, in `HttpOnly` cookies |
| Validation | zod — the only validator |
| Client state | zustand, for UI state only |
| Toasts | sonner |
| Fonts | `next/font` |
| Lint | ESLint with the Next.js presets |

Another library may be added when the stack does not cover a need. Add it to the table
above with the reason, in the same change that introduces it.

## 4. Folder Structure

```
web/
├── context/                    # these context documents
├── .env.example                # every variable, no values
├── next.config.ts              # security headers
├── proxy.ts                    # refreshes the tokens, sets the Content-Security-Policy
├── app/
│   ├── layout.tsx              # root: fonts (next/font), metadata, <Toaster />
│   ├── globals.css             # tokens: the source of truth for color and fonts
│   ├── not-found.tsx
│   ├── (auth)/                 # one route group per domain (00 — Domains)
│   │   ├── layout.tsx          # the domain's shell
│   │   ├── _components/        # components only this domain uses — not a route
│   │   ├── _lib/               # helpers only this domain uses — not a route
│   │   └── sign-in/
│   │       ├── page.tsx        # Server Component
│   │       ├── loading.tsx     # skeleton in the page's shape
│   │       └── error.tsx       # plain cause + an action
│   └── (portal)/
│       └── …                   # same shape
├── actions/                    # Server Actions, <resource>.ts; auth.ts: sign in, sign out
├── data/                       # server only: the one place that calls the API
│   ├── api-client.ts           # apiFetch(): base URL, token, request id, errors, zod parsing
│   └── <resource>.ts           # noteData.list(), noteData.get() ...
├── components/
│   ├── ui/                     # shadcn primitives, as generated — never hand-edited
│   └── custom/                 # custom- components used by two or more domains
├── stores/                     # zustand stores: UI state only
├── types/                      # zod schemas matching the API's, and the types inferred from them
├── lib/
│   ├── env.ts                  # environment variables, parsed once
│   ├── session.ts              # server only: the two cookies, getCurrentUser()
│   ├── errors.ts               # the API's error shape → NotFoundError, ForbiddenError ...
│   └── utils.ts                # cn(), formatters
└── public/                     # static files and art
```

- Pages read and Server Actions write. Both are thin: take the input, call `data/`, return the
  result. Imports go one way: `app/` and `actions/` → `data/` → the API
- Each domain is a route group, `app/(<domain>)/`, kebab-case. The parentheses keep the name
  out of the URL. Two domains never serve the same URL
- A component starts in its domain's `_components/`. When a second domain needs it, it moves
  to `components/custom/` in the same change. A domain never imports another domain's files

## 5. Data Flow

```
Read    page.tsx (Server Component) ─┐
                                     ├─▶ data/ ─▶ API
Write   form ─▶ actions/ ────────────┘
```

| Need | Where | Rule |
|---|---|---|
| Read for a screen | Server Component → `data/` | Never from the browser |
| Write from a screen | Server Action → `data/` | Then `revalidatePath` / `updateTag` |
| Search, filter, sort, page | The URL → Server Component | The API filters and pages; the app passes the parameters on |
| Refresh by itself | `router.refresh()` on a timer | The Server Component reads again |
| Call the API | `apiFetch()` only | `import 'server-only'`, a timeout, and the response parsed with zod |
| Validate input | `actions/` | The same zod schema the form uses. The API validates again and has the last word |
| Decide what a user may do | The API | The app hides what the role can't use, for clarity only. It never decides alone |
| Report a failure | `actions/` | `{ ok: true, data }` or `{ ok: false, error, fieldErrors? }`. A `422` fills `fieldErrors` from `details` |
| Cache | Nothing by default | A response for a signed-in user never goes in a shared cache |

**Schemas** are in `types/<resource>.ts`. Field names are the API's, in `snake_case`. Reading and
writing have separate schemas, and limits match the API's. Ids are UUID strings, times are ISO
8601 in UTC and formatted only for display, dates are `YYYY-MM-DD` strings, and money is a
decimal string with its currency, never added up as a floating-point number. A response that
fails its schema is an error, not a warning.

**No API of our own.** A `route.ts` is added only when an outside service must call this app,
or for a file download. It verifies the caller and calls `data/` like everything else.

## 6. Sign-In and Tokens

The API issues the tokens; this app keeps them. **The browser holds them only as cookies its
code cannot read.**

| Cookie | Holds | Lifetime | Attributes |
|---|---|---|---|
| `access_token` | JWT | 15 minutes | `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` |
| `refresh_token` | Random string | 7 days from sign-in | The same |

1. **Sign in:** the Server Action calls `POST /auth/sign-in` and sets both cookies with the
   expiry the API returned
2. **Every request:** `apiFetch()` reads the access cookie and sends `Authorization: Bearer`.
   The refresh token goes only to `/auth/refresh` and `/auth/sign-out`
3. **Refresh:** only in `proxy.ts`, before the page renders, because a Server Component cannot
   set cookies. When the access token is missing or has under 30 seconds left, it calls
   `/auth/refresh` once, then sets the new cookies on the request, so this render uses them,
   **and** on the response, so the browser keeps them
4. **Refresh refused (`401`):** delete both cookies and redirect to `/sign-in`. When the API is
   down, keep the cookies and show the error state
5. **Sign out:** the Server Action calls `/auth/sign-out`, then deletes both cookies even if
   that call failed

- `proxy.ts` reads only the token's expiry. It is not a permission check: the API validates the
  token on every call
- `getCurrentUser()` calls `/auth/me`, once per render with React's `cache`
- `Secure` is off only in local development over `http`
- A token never goes to a Client Component, a prop, a URL, `localStorage` or a log

## 7. Configuration

- Environment variables are read once in `lib/env.ts` and parsed with zod. Nothing else reads
  `process.env`
- `API_URL` is server only. Nothing about the API, and no secret, starts with `NEXT_PUBLIC_`
- Local values live in `.env.local`. `.env*` is gitignored except `.env.example`

## 8. Security

Built against the **OWASP Top 10:2025**. The API's rules are in
[its security file](../../api/context/05-security.md).

- **Every Server Action is a public endpoint.** It parses its input with zod and calls the API
  as the current user, even when its button is hidden
- Cookies are sent by the browser on their own, so `GET` never changes data, and a route
  handler that does checks the `Origin`
- Redirect targets taken from input are relative paths inside the app
- No `dangerouslySetInnerHTML` with content from a user or the API. A link from data is `https:`
  or a relative path
- A Client Component receives only the fields the screen shows, never a whole API response
- Users see a plain message, never a stack trace. Every segment has an `error.tsx`
- `apiFetch()` sends `X-Request-ID` (a new UUID), the client's address as `X-Forwarded-For` and
  its user agent, so the API's `audit_events` names the real client

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`, scripts by a nonce new for every request, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`. Set in `proxy.ts` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains`, in production |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Camera, microphone and location off unless a requirement needs them |
