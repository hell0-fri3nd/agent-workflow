# Derive the remaining context

The sources are `context/00-project-overview.md` and `context/01-product-requirements.md`, as
written on disk. Read both in full, then fill the open sections of `02` to `06` from them, in
this order. Ask no new questions here.

The fixed text of `02` to `06` is the coding and system standard, the same in every project.
Only the open sections change.

## What comes from where

| File — section | Derive from |
|----------------|-------------|
| `02-architecture.md` — Modules | Functional requirements (Module, Domain), In scope. One row per module; its route group is the module's name in kebab-case |
| `04-design-system.md` — Screens | The domains in `02` — Modules, Functional requirements (Requirement, Access), Users and roles, Main flow. Routes are named here: `/<domain>/...`, never with the module |
| `02-architecture.md` — Architecture Setup | The setup defaults below, changed by Constraints and decisions |
| `02-architecture.md` — Project-Specific Decisions | Sign-in and accounts, Integrations and background work, Constraints and decisions, Non-functional requirements. A table: concern, decision, reason |
| `03-coding-rules.md` | Nothing. It has no open section; leave it as copied |
| `04-design-system.md` — Themes, Project tokens, Shape and look, App layout, Project art | Only those the interview left open: `docs/ui-ux/` if it exists, then the standard admin layout below. States named in Business rules get a token only when the developer or `docs/ui-ux/` gives them a color |
| `04-design-system.md` — Fonts and type roles | The fonts from the same sources, in the same order; the classes from the type-role defaults below |
| `04-design-system.md` — Component inventory | The component-list default below. Do not list components that do not exist yet |
| `04-design-system.md` — Project UI/UX Rules | `docs/ui-ux/`, if it exists: each rule that adds to or replaces a fixed one, in one line, linked to its file. Otherwise: "None: standard admin layout" |
| `05-schema.md` — Suggested Tables | `docs/erd/database-design.dbml` when it exists; otherwise Data, Functional requirements, Business rules. Follow that file's naming, normalization and index rules; `audit_events` is implied, not listed; a field the sources do not name is not added. Group the rows by module; each module is a schema. |
| `06-security.md` — Project-Specific Security | Users and roles, Visible to and Changed by (Data), Sign-in and accounts, Integrations and background work. Follow the OWASP rules already in that file; do not repeat them |

## Rules

1. **Every line traces to a source.** End each decision, token, schema and security rule with what it comes from:
   `(FR-3)`, `(Business rules)`, `(developer)`, `(docs/ui-ux/<file>)`. A default is marked `(default)`. A line
   with no source is not written
2. **Every screen has a home.** Each route in `04` — Screens belongs to a domain of a module in `02` — Modules, or is
   public, a sign-in screen, onboarding, or a screen that spans modules, and each
   functional requirement with a screen is done on one in Screens, reached by its Access. List any that do not in the report
3. **A gap stays open.** When the sources do not settle a section, leave `_To be defined._`
   and report which requirement is missing. The look is never a gap: it
   falls back to the standard admin layout
4. **Do not change `00` or `01`** to make a derivation work. A contradiction between them goes
   in the report
5. **Route groups are fixed:** `(auth)`, `(protected)`, `(portal)`, and one group per module in `02` — Modules. When a screen does not fit
   them, do not add another: list it in the report as a question
6. **Colors are tokens and their meaning.** The values go in `app/globals.css`, not in `04`

## The design system's source

Check whether `docs/ui-ux/` exists in the project root. It is optional: never create it, and
never ask the developer for it.

- **It exists:** read every file in it, subfolders and images included, before filling
  `04-design-system.md`. What the developer said in the interview wins over a file. A rule
  that lowers the accessibility baseline (04 §5) is not written; list it in the report. When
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

## Defaults

Setup, for whatever Constraints and decisions does not settle:

- The current Node LTS with npm and a committed `package-lock.json`
- `npx create-next-app@latest` with TypeScript, Tailwind, ESLint and the App Router
- `npx shadcn@latest init`, with `lucide` as the icon library (`iconLibrary` in `components.json`)
- PostgreSQL: the newest stable major when the project is set up. Look it up (`"current": true` in
  `https://www.postgresql.org/versions.json`), never from memory, and write the number in the setup steps.
  When it cannot be looked up, or the production host does not offer it yet, say so in the report
- `.env` copied from `.env.example`, with `DATABASE_URL`
- `npm install --save-dev prisma`, then
  `npx prisma orm init --target postgres --authoring psl --schema-path prisma/contract.prisma`
- `npx prisma contract emit`, `npx prisma migration plan --name <change>` and
  `npx prisma db migrate`, run by a person. Production applies
  the committed migrations with `npx prisma db migrate`
- `npm run dev` in development, `npm run build` then `npm start` in production
- `npm run lint` and `npx next typegen && npx tsc --noEmit` before a change is done

Prisma 8 needs Node 22.18 or newer on 22, 24.11 or newer on 24, or 26 and up.

If Constraints and decisions says an outside API owns the data, leave out the PostgreSQL and
Prisma steps, and write under Project-Specific Decisions: the backend is that API; `data/`
calls it instead of Prisma; there is no `prisma/`, `migrations/`, or `prisma.config.ts`; and
`05-schema.md` does not apply.

Type roles, using a display font only where the sources give it that job:

| Role | Classes |
|------|---------|
| Page title | `text-2xl font-semibold` |
| Section title | `text-lg font-semibold` |
| Item name | `text-sm font-medium` |
| Body | `text-sm` |
| Muted line | `text-sm text-muted-foreground` |

Component list: kept in `docs/components.md`, starting empty.
