---
name: database-design
description: Use when designing or planning a project's database before code or migrations exist, or when someone asks for a database design, data model, ERD, tables per domain, or a .dbml file for dbdiagram.io.
---

# Database Design

## Overview

You are the senior software architect and senior software engineer planning this project's PostgreSQL database. The plan is grouped by domain, every table is `<domain>.<table>` (`auth.users`), and every table traces to something the project has stated. What the context does not show, you ask; you never fill it with a guess.

You write a draft for review, not models or migrations.

## What It Writes

```
docs/erd/
  database-design.md      # the plan: domains, tables, decisions, open questions
  database-design.dbml    # the same tables, to paste into https://dbdiagram.io/d
```

## Step 1 — Read the Context

Find the layout, then read the files in this order. A file that exists is read in full.

| Layout | Overview and requirements | Schema rules | Architecture, security |
|--------|---------------------------|--------------|------------------------|
| `api-context` | `context/00-project-overview.md`, `context/01-product-requirements.md` | `context/05-schema.md` | `context/02-architecture.md`, `context/06-security.md` |
| `web-context` | the same two | `context/05-schema.md` | the same two |
| `monorepo-context` | the same two, at the root | `api/context/04-schema.md` | `api/context/01-architecture.md`, `api/context/05-security.md` |

**The overview, the requirements and the schema file are all required.** If one is missing, or the overview or requirements still hold only `_To be defined._`, stop. Write nothing, do not interview, and reply:

> Unable to create an ERD: <what is missing or empty>. Create the context first with `<skill>`, then ask me again.

`<skill>` is `api-context` for a FastAPI API, `web-context` for a Next.js app, `monorepo-context` for both in one repository. If the project doesn't show which, name all three. Suggested tables may be empty; this skill designs them.

Then read any existing models, migrations and `docs/erd/`.

- **The schema file is the authority** on naming, normalization, indexes, audit columns, `audit_events` and identity tables. Every name, type, constraint and index in the plan, the Mermaid diagram and the DBML follows it, even where this skill's examples differ. Do not restate its rules in the draft
- **A web app whose architecture file says the backend is a separate API** owns no tables. Say so and stop
- **A draft already exists in `docs/erd/`:** ask whether to update it, or write beside it under a new name. Never overwrite it unasked

## Step 2 — Probe

Read [probing.md](probing.md) and check the context against its checklist. For every item the context does not answer, answers vaguely, or contradicts, ask.

- **One question per message**, biggest gap first, with your recommended answer and what it changes in the tables
- **No question limit.** Stop when every item is satisfied, or the developer leaves it open
- **Never ask what a file already answers**
- **Always ask at least one question.** When nothing is missing, ask about the riskiest reading you made

If nobody can answer, do not stop and do not settle it silently: write the draft with your recommended answer, and list the item under Open questions with what would change.

## Step 3 — Design

**Domains**

1. Take the domains from the overview, with its names. Each becomes one PostgreSQL schema
2. User accounts go in the domain the context names for them (`identity` in a monorepo). When it names none and this database stores users, use `auth`. When another system owns users, there is no users table: a user is a `uuid` from the token
3. `audit_events` is in every design, as `audit.audit_events`, with every column and index from the schema file
4. Each table has one owning domain: the one whose rules change it. Never a `common` or `shared` domain. When a table fits no domain in the overview (often the clinic, branch or organisation itself), ask which owns it, or whether it is a new domain

**Tables**

5. A foreign key may cross domains. Point it at the other domain's main table, and list it under Cross-domain links
6. Choose `on delete` for each foreign key: `restrict` by default, `cascade` only for a child that cannot exist without its parent. This covers a hard delete only; when rows are soft-deleted, say under Rules what the service does with the children
7. Audit columns such as `created_by` hold a user's id without a foreign key, unless the schema file says otherwise
8. Every business rule is enforced somewhere: a constraint when the database can hold it, otherwise the service, named in the draft
9. Every index names the query it serves
10. A currency is stored once, on the parent (the invoice), when its child rows can never differ from it
11. An exclusion constraint is named `ex_<table>_<columns>`

## Step 4 — Play Back

Show the domains, one line per table, the cross-domain links, and the decisions you made. Ask: "Is this right, and is anything missing?" Write the files only after the developer confirms. If nobody can answer, go on to Step 5.

## Step 5 — Write the Draft

Create `docs/erd/database-design.md` with these sections, in this order:

````md
# Database design

> Status: **Draft** · <date> · Diagram: [database-design.dbml](database-design.dbml)
> Rules: [<schema file>](<relative path>)

## Domains
| Domain (schema) | Responsible for | Tables |

## Overview diagram
<!-- one Mermaid erDiagram: every table, names only, and the relations -->

## <domain>
### `<domain>.<table>`
<Purpose in one line. The requirement ids it serves.>
| Column | Type | Null | Rule |
**Constraints:** ...
**Indexes:** <name> (<columns>) — <the query it serves>

## Cross-domain links
| From | To | On delete | Why |

## Rules and where they are enforced
| Requirement or rule | Enforced by |

## Decisions
| Decision | Why | Alternative rejected |

## Open questions
| Question | Assumed for now | What changes otherwise |

## Coverage
| Requirement | Tables |
````

- One `## <domain>` section per domain, `audit` last. For `audit_events`, link to the schema file instead of listing its columns
- State the audit columns once, above the first table: which tables carry them, and which do not
- A partial unique index goes under Indexes, with its `where`. A full unique constraint goes under Constraints
- Mermaid entity names cannot contain a dot: write `billing_invoices["billing.invoices"]`

## Step 6 — Write the DBML

Once the draft is written, read [dbml.md](dbml.md) and create `docs/erd/database-design.dbml` from it: the same tables, columns, constraints, indexes and foreign keys, and nothing else.

## Step 7 — Check

1. Every requirement appears in Coverage, and every table serves one, except `audit_events` and the identity tables
2. Go through the schema file section by section (naming, normalization, indexes, audit columns, `audit_events`, identity tables) and check both files against each rule. A rule the design has to break is listed under Decisions with the reason
3. The `.md` and the `.dbml` list the same tables, columns and foreign keys
4. The DBML parses. [dbml.md](dbml.md) has the command. It downloads a package, so run it only if the project's rules and the developer allow it; otherwise report it as not checked

Fix what fails, then stop. Do not write models or migrations, edit the context files, or commit.

## Step 8 — Report

```
## Database design (draft)

Written:   docs/erd/database-design.md, docs/erd/database-design.dbml
Domains:   scheduling (4), billing (3), audit (1) — 8 tables
Coverage:  FR-1 to FR-12, all covered
DBML:      parses with @dbml/cli (or: not checked)
Open:      2 questions — refunds, invoice numbering
Conflicts: <schema file> puts audit_events in no schema; the design has audit.audit_events

View it: open https://dbdiagram.io/d and paste database-design.dbml into the editor.
Next: when you approve it, copy the tables into <schema file> — Suggested tables.
```

Under Conflicts, list each place where the schema file and the design disagree, usually a model shown without a PostgreSQL schema. Whoever writes the models needs the developer to settle it first.

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Designing from the chat or the code because the context is missing | Stop and ask for the context first |
| Tables without a domain, or in `public` | Always `<domain>.<table>`, in both files |
| Turning a vague line ("refunds are handled") into a table silently | Ask; if nobody answers, list it under Open questions |
| Leaving out `audit_events`, or shortening its columns | It is in every design, complete in the DBML |
| Adding tables the requirements don't mention, "for later" | No requirement, no table |
| Writing the `.dbml` first and the plan from it | The plan holds the reasons; the DBML follows it |
