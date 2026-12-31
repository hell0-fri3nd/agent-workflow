# 01 — Architecture

How the web app is built: stack, folders, how data moves, and how a user stays signed in. How
code is written is in `02-coding-rules.md`, UI is in `03-design-system.md`, and security is in
`04-security.md`. The business
rules, the database and the endpoints belong to [the API](../../api/context/01-architecture.md).

## 1. Architecture Setup

How the project is set up from an empty folder, and how it is run and checked day to day.
These steps are for a person. An agent writes the files and **does not run** the commands —
see [AGENTS.md](../../AGENTS.md).

<!-- open: numbered steps with the exact commands — Node version and package manager, creating the app, adding shadcn/ui and its components, the modular monolith (one route group per module and one folder per domain, from the API's Modules, with `data/<module>/index.ts`), environment file, starting the API first, running in development and production, the checks before a change is done -->
_To be defined._

## 2. Project-Specific Decisions
<!-- open: decisions that differ from or add to the sections below — where it is hosted, an outside identity provider, which screens update live, file uploads, analytics, i18n -->
_To be defined._

## 3. Stack

| Concern | Choice |
|---|---|
| Framework | Next.js, App Router, React Server Components |
| Language | TypeScript, `strict` on |
| UI | shadcn/ui on Tailwind CSS |
| Icons | `lucide-react`, the only icon library |
| Data | The FastAPI app in `api/`, over HTTP, from the server only. No database and no ORM here |
| Session | BFF: this app keeps the API's access and refresh tokens, both in `HttpOnly` cookies |
| Live updates | SSE through one route handler, only when a requirement needs them |
| Validation | zod — the only validator |
| Client state | zustand, for UI state only |
| Toasts | sonner |
| Fonts | `next/font` |
| Lint | ESLint with the Next.js presets |

Another library may be added when the stack does not cover a need. Add it to the table
above with the reason, in the same change that introduces it.

## 4. Folder Structure

A **modular monolith**, split by the same modules and domains as `api/`: a module is a route
group, a domain is a folder inside it, and `data/<module>/index.ts` is the only way in from
another module. The modules and their domains are listed once, in
[api/context/01-architecture.md — Modules](../../api/context/01-architecture.md).

```
web/
├── context/                    # these context documents
├── .env.example                # every variable, no values
├── next.config.ts              # security headers
├── proxy.ts                    # refreshes the tokens, guards protected pages, sets the Content-Security-Policy
├── app/
│   ├── layout.tsx              # root: fonts (next/font), metadata, <Toaster />
│   ├── globals.css             # tokens: the source of truth for color and fonts
│   ├── not-found.tsx
│   ├── page.tsx                # public pages sit directly in app/
│   ├── about/
│   ├── (auth)/                 # signing in: no session needed
│   │   ├── layout.tsx
│   │   └── sign-in/
│   ├── (protected)/            # signed-in users only
│   │   ├── onboarding/         # only when a requirement has onboarding
│   │   └── (portal)/
│   │       ├── layout.tsx      # the signed-in shell: sidebar, header
│   │       └── (<module>)/     # a module, as in api/: (procurement) — not in the URL
│   │           ├── _components/    # components two or more of its domains use — not a route
│   │           └── <domain>/       # a domain, as in api/: purchase-orders — in the URL
│   │               ├── _components/    # components only this domain uses — not a route
│   │               ├── _lib/           # helpers only this domain uses — not a route
│   │               ├── page.tsx    # Server Component
│   │               ├── loading.tsx # skeleton in the page's shape
│   │               └── error.tsx   # plain cause + an action
│   └── api/events/route.ts     # only with live updates (§8)
├── actions/                    # Server Actions, <module>/<domain>.ts; auth/sessions.ts: sign in, sign out
├── data/                       # server only: the one place that calls the API
│   ├── api-client.ts           # apiFetch(): base URL, token, request id, errors, zod parsing
│   └── <module>/
│       ├── index.ts            # the module's public surface: what another module may import
│       └── <domain>.ts         # purchaseOrderData.list(), purchaseOrderData.get() ...
├── components/
│   ├── ui/                     # shadcn primitives, as generated — never hand-edited
│   └── custom/                 # custom- components used by two or more modules
├── stores/                     # zustand stores: UI state only
├── types/                      # <module>/<domain>.ts: zod schemas matching the API's, and the types inferred from them
├── lib/
│   ├── env.ts                  # environment variables, parsed once
│   ├── session.ts              # server only: the two cookies, getCurrentUser()
│   ├── routes.ts               # the public and sign-in paths; every other path is protected
│   ├── errors.ts               # the API's error shape → NotFoundError, ForbiddenError ...
│   └── utils.ts                # cn(), formatters
└── public/                     # static files and art
```

- Pages read and Server Actions write. Both are thin: take the input, call `data/`, return the
  result. Imports go one way: `app/` and `actions/` → `data/` → the API
- **The route groups:** `(auth)`, `(protected)`, `(portal)`, and one per module inside `(portal)/`.
  Ask me before adding any other
- **A module is a route group** in `(portal)/`, kebab-case, named as in `api/`: `(procurement)`.
  It is not in the URL
- **A domain is a real folder** in its module's group, kebab-case, named as in `api/`. It is in
  the URL: `/purchase-orders`. Its name is unique across the app, because two route groups that
  resolve to the same path fail the build. It never takes the name of a public page,
  `onboarding` or `api`
- A screen that spans modules, such as `/dashboard`, sits directly in `(portal)/`
- `data/`, `actions/` and `types/` follow the modules: `data/<module>/<domain>.ts`. Another module
  imports only from `data/<module>/index.ts`
- `proxy.ts` sends a visitor without a session to `/sign-in`, by the paths in `lib/routes.ts`,
  because a route group is not part of the URL. With onboarding, `(portal)/layout.tsx` sends a
  user who has not finished it to `/onboarding`. Both are navigation; the API decides access
- A component starts in its domain's `_components/`. When another domain in the same module
  needs it, it moves to the module's `_components/`; when another module needs it, to
  `components/custom/`, in the same change. A module never imports another module's files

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
| Update by itself | A live event, then `router.refresh()` (§8) | The Server Component reads again |
| Call the API | `apiFetch()` only | `import 'server-only'`, a timeout, and the response parsed with zod |
| Validate input | `actions/` | The same zod schema the form uses. The API validates again and has the last word |
| Decide what a user may do | The API | The app hides what the role can't use, for clarity only. It never decides alone |
| Report a failure | `actions/` | `{ ok: true, data }` or `{ ok: false, error, fieldErrors? }`. A `422` fills `fieldErrors` from `details` |
| Cache | Nothing by default | A response for a signed-in user never goes in a shared cache |

**Schemas** are in `types/<module>/<domain>.ts`. Field names are the API's, in `snake_case`. Reading and
writing have separate schemas, and limits match the API's. Ids are UUID strings, times are ISO
8601 in UTC and formatted only for display, dates are `YYYY-MM-DD` strings, and money is a
decimal string with its currency, never added up as a floating-point number. A response that
fails its schema is an error, not a warning.

**No API of our own.** A `route.ts` is added only for live updates (§8), a file download, or
an outside service that must call this app. It verifies the caller and calls `data/` like everything else.

## 6. Sign-In and Tokens

This app is the **BFF** (backend for frontend). The API issues the tokens, and the Next.js server
sets **both, always, as `HttpOnly` cookies**. The browser carries them but its code cannot read them.

```
browser ─ HttpOnly cookies ─▶ Next.js server (BFF) ─ Authorization: Bearer ─▶ API
```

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

- Only `lib/session.ts` and `proxy.ts` set or delete these cookies, with one shared set of options.
  The API returns the tokens in its response body, so sign-in and refresh never pass that body on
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

## 8. Live Updates

Only for screens whose requirements need them. The browser cannot call the API, so one route
handler, `app/api/events/route.ts`, relays the API's SSE stream:

```
API ─ GET /api/v1/events ─▶ data/events.ts ─▶ app/api/events/route.ts ─▶ useLiveUpdates()
```

- **The route** gets the stream from `data/events.ts`, which adds the access token, and returns it
  unread as `text/event-stream` with `Cache-Control: no-cache, no-transform`. It passes on
  `request.signal`, so a closed tab closes the API's stream. This call has no timeout
- **The hook** `useLiveUpdates()` is the only place with an `EventSource`: one per tab, closed on
  cleanup. It parses each event with zod and calls `router.refresh()` when the event is for the
  screen. Events close together cause one refresh
- **An event has no data to show**, only what changed. It never fills state or a store
- **Reconnecting:** the stream ends when the access token expires, or when the host limits how long
  a response may run. `EventSource` reconnects, and `proxy.ts` refreshes the token on the way. The
  hook then calls `router.refresh()`, so nothing missed stays missed
- **Refused:** on this route `proxy.ts` answers `401`, not a redirect. `EventSource` does not retry
  after an error status, so the hook calls `router.refresh()`, which leads to `/sign-in` when the
  session ended, and otherwise tries again with a growing delay
- The screen works without the stream; it is only less fresh
