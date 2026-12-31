# 02 — Architecture

How the app is built: stack, folders, and how data moves. How code is written is in
`03-coding-rules.md`, UI is in `04-design-system.md`, the database is in `05-schema.md`, and
security is in `06-security.md`.

## 1. Architecture Setup

How the project is set up from an empty folder, and how it is run and checked day to day.
These steps are for a person. An agent writes the files and **does not run** the commands —
see [AGENTS.md](../AGENTS.md).

<!-- open: numbered steps with the exact commands — Node version and package manager, creating the app, adding shadcn/ui and its components, the modular monolith (one route group per module and one folder per domain from Modules, with `data/<module>/index.ts`), environment file, PostgreSQL and Prisma, migrations, running in development and production, the checks before a change is done -->
_To be defined._

## 2. Project-Specific Decisions
<!-- open: decisions that differ from or add to the sections below — where it is hosted, an API instead of the app's own database, sign-in, live updates, file uploads, analytics, i18n -->
_To be defined._

## 3. Stack

| Concern | Choice |
|---|---|
| Framework | Next.js, App Router, React Server Components: full stack, one deployable app |
| Language | TypeScript, `strict` on |
| UI | shadcn/ui on Tailwind CSS |
| Icons | `lucide-react`, the only icon library |
| Database | PostgreSQL, newest stable major, through Prisma ORM 8. An app whose backend is a separate API has neither: that is recorded under Project-Specific Decisions |
| Validation | zod — the only validator |
| Client state | zustand, for UI state only |
| Toasts | sonner |
| Fonts | `next/font` |
| Lint | ESLint with the Next.js presets |

Another library may be added when the stack does not cover a need. Add it to the table
above with the reason, in the same change that introduces it.

## 4. Folder Structure

### Modules
<!-- open: one row per module, from the Module and Domain columns of the functional requirements — its route group, such as (procurement) (in snake_case, its PostgreSQL schema); its domains, such as purchase-orders; and what it is responsible for -->
_To be defined._

| Module | Route group | Domains | Responsible for |
|--------|-------------|---------|-----------------|

One full-stack Next.js app, a **modular monolith**: screens, server code and database access live
in one repository and deploy together. There is no separate backend and no API of our own.

```
/
├── AGENTS.md                   # agent workflow rules and where to read
├── CLAUDE.md                   # @AGENTS.md
├── context/                    # these context documents
├── .env.example                # every variable, no values
├── next.config.ts              # security headers
├── prisma.config.ts            # where the contract is, database connection
├── proxy.ts                    # guards protected pages, Content-Security-Policy with a nonce per request
│
│   # Entry points: what a request reaches first
├── app/
│   ├── layout.tsx              # root: fonts (next/font), metadata, <Toaster />
│   ├── globals.css             # tokens: the source of truth for color and fonts
│   ├── not-found.tsx
│   ├── page.tsx                # public pages sit directly in app/
│   ├── about/
│   ├── (auth)/                 # signing in: no session needed
│   │   ├── layout.tsx
│   │   └── sign-in/
│   └── (protected)/            # signed-in users only
│       ├── onboarding/         # only when a requirement has onboarding
│       └── (portal)/
│           ├── layout.tsx      # the signed-in shell: sidebar, header
│           ├── dashboard/      # a screen that spans modules
│           └── (<module>)/     # a module (Modules, above): (procurement) — not in the URL
│               ├── _components/    # components two or more of its domains use — not a route
│               ├── _lib/           # helpers two or more of its domains use — not a route
│               └── <domain>/       # a domain, in the URL: purchase-orders → /purchase-orders
│                   ├── _components/    # components only this domain uses — not a route
│                   ├── _lib/           # helpers only this domain uses — not a route
│                   ├── page.tsx    # Server Component: reads through data/, renders the domain's components
│                   ├── loading.tsx # skeleton in the page's shape
│                   ├── error.tsx   # plain cause + an action
│                   └── [id]/
├── actions/                    # Server Actions, <module>/<domain>.ts: writes from our own screens
│
│   # Server: the only code that reaches the database
├── data/                       # data access layer: permission, business rules, queries
│   └── <module>/
│       ├── index.ts            # the module's public surface: the only file another module imports
│       └── <domain>.ts         # purchaseOrderData.list(), purchaseOrderData.get() ...
├── prisma/
│   ├── contract.prisma         # the tables; contract.json and contract.d.ts are emitted from it
│   └── db.ts                   # the one Prisma client, imported only by data/
├── migrations/                 # planned by Prisma, reviewed, committed
│
│   # Browser and shared
├── components/
│   ├── ui/                     # shadcn primitives, as generated — never hand-edited
│   └── custom/                 # custom- components used by two or more modules
├── stores/                     # zustand stores: UI state only
├── types/                      # zod schemas and the types inferred from them: <module>/<domain>.ts
├── lib/
│   ├── env.ts                  # environment variables, parsed once
│   ├── session.ts              # server only: getCurrentUser()
│   ├── routes.ts               # the public and sign-in paths; every other path is protected
│   ├── errors.ts               # NotFoundError, ForbiddenError, ConflictError ...
│   └── utils.ts                # cn(), formatters
└── public/                     # static files and art
```

- **Two entry points, one server layer.** Pages read and Server Actions write. Both are thin:
  take the input, call `data/`, return the result. Permission checks, business rules and
  queries are written once, in `data/`
- Imports go one way: `app/` and `actions/` → `data/` → `prisma/`. `data/` never imports from
  `app/`, `actions/` or `components/`
- When a `data/<module>/<domain>.ts` file holds more than one responsibility, it becomes a folder:
  `data/<module>/<domain>/approval.ts`, with an `index.ts` that exports the same names
- **A modular monolith.** A module is a business area: it owns its tables (one PostgreSQL schema,
  `05-schema.md`), and only its own `data/<module>/` writes them. A domain is a smaller part of a
  module, with its own screens
- **Route groups:** `(auth)`, `(protected)`, `(portal)`, and one group per module. Ask me before
  adding another. An app without sign-in has neither `(auth)`, `(protected)` nor `(portal)`: its
  module groups sit directly in `app/`
- **A module is a route group** in `(portal)/`, kebab-case, not in the URL. **A domain is a folder**
  in it, and only the domain is in the URL: `/purchase-orders`, never `/procurement/purchase-orders`.
  A domain name is used once in the whole app — two route groups resolving to the same path fail
  the build — and never takes the name of a public page, `onboarding`, `api` or `dashboard`
- `proxy.ts` sends a visitor without a session to `/sign-in`, by the paths in `lib/routes.ts`,
  because a route group is not part of the URL. With onboarding, `(portal)/layout.tsx` sends a
  user who has not finished it to `/onboarding`. Both are navigation: `data/` still checks every call
- Pages hold no logic. A page reads through `data/`, then renders its domain's components
- A component starts in its domain's `_components/`. When another domain in the same module needs
  it, it moves to the module's `_components/`; when another module needs it, to
  `components/custom/`, in the same change. `_lib/` moves the same way, to `lib/`
- Code inside a module imports its own files by relative path, and global folders by `@/`.
  A module never imports another module's files. It uses another module only through
  `data/<module>/index.ts`; shared code moves to a global folder

## 5. Data Flow

```
Read    page.tsx (Server Component) ─┐
                                     ├─▶ data/ ─▶ Prisma ─▶ PostgreSQL
Write   form ─▶ actions/ ────────────┘
```

| Need | Where | Rule |
|---|---|---|
| Read for a screen | Server Component → `data/` | Never `useEffect` + `fetch` for our own data |
| Write from a screen | Server Action in `actions/` → `data/` | Then `revalidatePath` / `updateTag` |
| Search, filter, page, tab | The URL → Server Component | Change the search params and the page reads again. Other state: `03-coding-rules.md` §4 |
| Refresh by itself | `router.refresh()` on a timer | The Server Component reads again; no endpoint |
| Query the database, or call an outside API | `data/` only | `import 'server-only'` at the top of every file. Nothing else imports `prisma/db.ts` |
| Check who the user is | `data/` | Every read and write checks the user's permission itself; a page or layout check is not enough |
| Return data | `data/` | `select` only the fields the caller needs. An outside API's response goes through a zod schema first |
| Several writes that belong together | `data/` | One `db.transaction` |
| Validate input | `actions/` | The same zod schema the form uses, from `types/`, before calling `data/` |
| Fail | `data/` | Throws an error from `lib/errors.ts` |
| Report a failure | `actions/` | Returns `{ ok: true, data }` or `{ ok: false, error, fieldErrors? }`. Never throws to the client for an expected failure |

**No API of our own.** There is no `app/api/` folder by default. A `route.ts` is added only
when an outside service must call a URL: a webhook, a sign-in callback, a file download. It
lives at `app/api/<purpose>/route.ts`, verifies the caller, and calls `data/` like everything
else.

## 6. Configuration

- All configuration comes from environment variables, read once in `lib/env.ts` and parsed
  with zod. Nothing else reads `process.env`,
  except the generated `prisma.config.ts` and `prisma/db.ts`
- Only variables meant for the browser start with `NEXT_PUBLIC_`. A secret never does
- Local values live in `.env`, because the Prisma commands read it and do not read `.env.local`.
  `.env*` is gitignored except `.env.example`, which lists every variable with no values
