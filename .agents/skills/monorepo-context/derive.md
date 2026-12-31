# Derive both sides

The sources are the root `context/00-project-overview.md` and
`context/01-product-requirements.md`, as written on disk. Read both in full, then fill the open
sections in this order. The API comes first, because the web app shows what the API offers. Ask
no new questions here.

## What comes from where

| File — section | Derive from |
|----------------|-------------|
| `api/` `01` — Modules | The Module and Domain columns of Functional requirements, and In scope. Written first: every later section uses these names |
| `api/` `01` — Architecture setup | The API defaults below, changed by Constraints and decisions |
| `api/` `01` — Project-specific decisions | Integrations and background work, Constraints and decisions, Non-functional requirements, Sign-in and accounts. A table: concern, decision, reason |
| `api/` `04` — Suggested tables | `docs/erd/database-design.dbml` when it exists; otherwise Data, Business rules, and `api/` `01` — Modules. `audit_events`, the identity tables and the audit columns are implied, not listed. Extra columns on `users` are. Group the rows by module; each module is a schema. |
| `api/` `03` — Endpoints | Functional requirements, Users and roles, and the tables just written. The four authentication endpoints are fixed, not listed. Account creation, roles and password reset are listed, from Sign-in and accounts |
| `api/` `05` — Project-specific security | Users and roles, Visible to and Changed by (Data), retention, regulated data, integrations |
| `web/` `01` — Architecture Setup | The web defaults below, changed by Constraints and decisions |
| `web/` `01` — Project-Specific Decisions | Constraints and decisions, Integrations and background work, Non-functional requirements. A table: concern, decision, reason |
| `web/` `04` — Project-Specific Security | Visible to and personal or regulated (Data), Sign-in and accounts, Integrations and background work |
| `web/` `03` — Screens | The domains in `api/` `01` — Modules, Functional requirements (Requirement, Access), Users and roles, and Main flow. Routes are named here: `/<domain>/...`, never with the module |
| `web/` `03` — every other open section | Only those the interview left open: `docs/ui-ux/` if it exists, then the standard admin layout. Follow The design system's source, below |

## Which side a requirement belongs to

| It is about... | Goes to |
|----------------|---------|
| A limit, an approval, a state, a permission, a calculation | `api/`. The web app shows the result, and may repeat a limit in its zod schema |
| What is stored, for how long, and who may see it | `api/` |
| A call to an outside system, a scheduled job, email | `api/` |
| A webhook | `api/`, unless Constraints and decisions says otherwise |
| A screen, its states, its wording, its devices and languages | `web/` |
| A live update | Both: the event and who may receive it in `api/`, the screen that listens in `web/` |
| A response-time target | Both: the API's response, and what the screen shows while waiting |

## Rules

1. **Every line traces to a source.** End it with where it comes from: `(FR-3)`,
   `(Business rules)`, `(Data)`, `(docs/ui-ux/<file>)`. A default is marked `(default)`. A line
   with no source is not written
2. **Both sides meet.** Each functional requirement has an endpoint or a background job. Each one
   a person does on a screen is done on one in `web/` `03` — Screens, reached by its Access. Each screen's data has an endpoint that returns
   it, and its primary action has an endpoint that performs it. List anything unmatched in the report
3. **The same names on both sides.** An entity has one name: the table and path in `api/`, the
   schema and `data/` file in `web/`. A module is `app/<module>/` in `api/` and
   `app/(protected)/(portal)/(<module>)/` in `web/`. A domain is `app/<module>/<domain>/` in `api/`
   and `(<module>)/<domain>/` in `web/`. Every module and domain exists in `api/` `01` — Modules,
   and every role in Users and roles
4. **A gap stays open.** When the sources do not settle a section, leave `_To be defined._` and
   report which requirement is missing. When a section needs nothing beyond the fixed rules,
   write "None beyond the fixed rules above."
5. **Do not change the overview or the requirements** to make a derivation work. A contradiction
   goes in the report

## API defaults

Use these for whatever Constraints and decisions does not settle:

- Poetry with Python 3.12: `poetry init` in `api/`, `package-mode = false` under `[tool.poetry]`,
  `poetry add` for the stack, `asyncpg` included, and `poetry add --group dev` for `ruff`, `pytest` and `httpx`.
  `poetry.lock` is committed, and everyone else runs `poetry install`
- PostgreSQL: the newest stable major when the project is set up. Look it up (`"current": true` in
  `https://www.postgresql.org/versions.json`), never from memory, and write the number in the setup steps.
  When it cannot be looked up, or the production host does not offer it yet, say so in the report
- `api/.env` copied from `api/.env.example`, with `DATABASE_URL`
- `poetry run alembic init -t async alembic`, then `poetry run alembic revision --autogenerate` and
  `poetry run alembic upgrade head`, run by a person
- `poetry run fastapi dev app/main.py` in development, `poetry run fastapi run app/main.py` in production
- `poetry run ruff format`, `poetry run ruff check` and `poetry run pytest` before a change is done
- SQLAlchemy 2.0 as the ORM, as the fixed rules are written
- Create an RS256 key pair with `openssl`, one per environment, and put it in `api/.env`. The key pair
  is never committed
- Create the first administrator with a command in the API, run by a person, that asks for the
  password. It is never seeded in a migration

The issuer and the audience have no default. If they are not in the sources, name the settings
and list their values as still open in the report.

### Only when the requirements have it

- **Live updates:** under Project-specific decisions on both sides, one row per live screen: the
  event, who receives it, and the requirement. `GET /api/v1/events` is fixed, not listed under
  Endpoints. With no live screen, write that there are none, so `core/events/` and the web route
  are not built
- **Onboarding:** `onboarded_at` on `users`, returned by `/auth/me`, an endpoint that completes it,
  and the `/onboarding` screen. With none, the folder is not made

### When the developer chose SQLModel

Only when Constraints and decisions says SQLModel. Leave the fixed text as it is, and write
this under Project-specific decisions, which overrides it:

- The ORM is SQLModel. Wherever a context file says SQLAlchemy model, read SQLModel table
- Tables set `table=True` and declare columns with `Field`; `AuditBase` is a `SQLModel` class
  without `table=True`; so is `AuditEventBase`, inheriting `SQLModel` directly, and each
  module's `AuditEvent` sets it
- The session is `AsyncSession` from `sqlmodel.ext.asyncio.session`, queried with SQLModel's
  `select` and `session.exec(...)` instead of `session.scalars(...)`; nullable columns are
  wrapped in `col(...)` for `.is_(None)`
- `alembic/env.py` sets `target_metadata = SQLModel.metadata` instead of `Base.metadata`

## Web defaults

- The current Node LTS with npm and a committed `package-lock.json`
- `npx create-next-app@latest` in `web/`, with TypeScript, Tailwind, ESLint and the App Router
- `npx shadcn@latest init`, with `lucide` as the icon library (`iconLibrary` in `components.json`)
- `.env.local` copied from `.env.example`, with `API_URL` pointing at the local API
- Start the API first, then `npm run dev`. In production, `npm run build` then `npm start`
- `npm run lint` and `npx next typegen && npx tsc --noEmit` before a change is done
- Component list kept in `web/docs/components.md`, starting empty

This app has no database: no PostgreSQL or Prisma step here.

Route groups are fixed: `(auth)`, `(protected)`, `(portal)`, and one group per module in `api/` `01` — Modules.
When a screen does not fit them, do not add another: list it in the report as a question.

## The design system's source

Check whether `docs/ui-ux/` exists in the root, or `web/docs/ui-ux/`. It is optional: never create it, and
never ask the developer for it.

- **It exists:** read every file in it, subfolders and images included, before filling
  `03-design-system.md`. What the developer said in the interview wins over a file. A rule
  that lowers the accessibility baseline (03 §5) is not written; list it in the report. When
  two files disagree, ask which is right. Whatever the files do not cover takes the standard
  admin layout
- **It does not exist, or is empty:** use the standard admin layout, and say so in the report

**Standard admin layout**, marked `(default)`:

| Part | Default |
|------|---------|
| Themes | Light and dark, following the system, with a toggle in the user menu |
| Colors | The neutral shadcn/ui theme, as `shadcn init` writes it. No extra tokens |
| Fonts | Geist Sans for everything, Geist Mono for codes and ids |
| Shape | shadcn's default radius, 1 px borders, no shadow except on what opens over the page |
| Sign-in screens | One centered card, no navigation |
| Signed-in shell | shadcn `Sidebar` on the left, collapsing to icons, a sheet on a phone. Sticky header: sidebar button, breadcrumb, user menu. Content at full width |
| Dashboard | A row of up to 4 number cards, then charts, then the latest records |
| List | Title and primary action, search and filters, table, pagination |
| Detail | Title, status and actions, then sections in cards. Tabs when there are 3 or more groups |
| Form | One column, `max-w-2xl`, actions at the end |
| Art | None |

Type roles, using a display font only where the sources give it that job:

| Role | Classes |
|------|---------|
| Page title | `text-2xl font-semibold` |
| Section title | `text-lg font-semibold` |
| Item name | `text-sm font-medium` |
| Body | `text-sm` |
| Muted line | `text-sm text-muted-foreground` |
