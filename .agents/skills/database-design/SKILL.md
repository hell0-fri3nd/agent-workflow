---
name: database-design
description: Use when designing or planning a project's database before code or migrations exist, or when someone asks for a database design, data model, ERD, tables per module or domain, whether a project needs a database, whether tables should be merged or split, or a .dbml file for dbdiagram.io.
---

# Database Design

## Overview

You are the senior software architect and senior software engineer planning this project's PostgreSQL database. The plan is grouped by module, every table is `<module>.<table>` (`auth.users`), and every table traces to something the project has stated. What the context does not show, you ask; you never fill it with a guess.

**Simplicity over complexity.** This decides every choice below. Between two designs that both meet the requirements and keep the data correct, take the one with fewer tables, fewer joins and fewer moving parts. Complexity needs a requirement that asks for it; "might need it later" is not one.

You design it with the developer, as a partner: propose, explain the trade-off in plain words, and let them choose. Say so when they ask for more than the project needs.

You write a draft for review, not models or migrations.

The engine is always PostgreSQL: do not ask about it or compare it with others. The design must keep every write ACID.

## What It Writes

```
docs/erd/
  database-design.md      # the plan: modules, tables, decisions, open questions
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

- **Ask through the tool's question UI**, with options to pick from: `AskUserQuestion` in Claude Code, or the equivalent elsewhere. Without one, write the same questions as a numbered list with lettered options
- **Settle the size first.** Ask which design fits: no database, basic or full, with your recommendation from the requirements ([probing.md](probing.md) — Size). It decides how much of the rest applies
- **Then the conceptual model.** Show the entities and relations you read from the requirements, without columns, and ask about the ones you are unsure of
- **One to four related questions per round**, biggest gap first. A question that depends on another's answer waits for the next round
- **No limit on rounds.** Stop when every item is satisfied, or the developer leaves it open
- **Never ask what a file already answers**, or what would not change a table
- **Always ask at least one question.** When nothing is missing, ask about the riskiest reading you made

**When the developer chooses no database**, stop: write no files. Report the choice, the reason, where the data lives instead, and what would make a database necessary later. Say which context files still describe a database, so they can be corrected. If nobody can answer the size question, never assume no database: use your recommendation between basic and full.

If nobody can answer, do not stop and do not settle it silently: write the draft with your recommended answer, and list the item under Open questions with what would change.

## Step 3 — Design

**Modules**

1. Take the modules, with their names, from the architecture file's Modules section (`context/02-architecture.md`, or `api/context/01-architecture.md` in a monorepo). When that section is still open, take them from the Module and Domain columns of the functional requirements. Each module becomes one PostgreSQL schema. `public` holds only `audit_events`
2. User accounts go in the module the context names for them (`auth` in a monorepo). When it names none and this database stores users, use `auth`. When another system owns users, there is no users table: a user is a `uuid` from the token
3. `audit_events` is in every design, as `public.audit_events`, with every column and index from the schema file
4. Each table has one owning module: the one whose rules change it. Never a `common` or `shared` module. When a table fits no module in that list (often the clinic, branch or organisation itself), ask which owns it, or whether it is a new module

**Tables**

5. A foreign key may cross modules. Point it at the other module's main table, and list it under Cross-module links
6. Choose `on delete` for each foreign key: `restrict` by default, `cascade` only for a child that cannot exist without its parent. This covers a hard delete only; when rows are soft-deleted, say under Rules what the service does with the children
7. Audit columns such as `created_by` hold a user's id without a foreign key, unless the schema file says otherwise
8. Every business rule is enforced somewhere: a constraint when the database can hold it, otherwise the service, named in the draft
9. Every index names the query it serves
10. A currency is stored once, on the parent (the invoice), when its child rows can never differ from it
11. An exclusion constraint is named `ex_<table>_<columns>`
12. Use the tightest type that holds every real value: a length from the requirements, `date` when there is no time, `integer` for a count

**Transactions**

Follow the schema file's Transactions section. An older one may not have it; these still apply.

13. List every use case that writes more than one row, or decides a write from what it has read. Give each its transaction boundary: the rows that commit together, `audit_events` included
14. For each, name what stops two at once from breaking the rule: a constraint first, then the `version` check, then a row lock, and `SERIALIZABLE` last, with a retry
15. An outside call stays outside the transaction. When its message must not be lost, design the table that holds it until it is sent
16. A request, webhook or job that can arrive twice needs a column with a unique constraint that recognises the second one

**Growth and imports**

17. Give each large table a retention rule: how long rows stay, then archived or deleted, and by what. Partition only when the expected size or the retention rule needs it, and say so under Decisions. A partitioned table's primary key and unique constraints must include the partition column. Never plan sharding unless a requirement needs it
18. Imported or outside data is untrusted. Keep its source and the source's own id, unique together, and say how duplicates and out-of-range rows are caught before they reach the main tables

**Overlap**

19. When the tables are listed, compare them with each other and with any existing models, using [probing.md](probing.md) — Overlap. For each finding, ask whether to merge, split or keep, in the question UI. Never merge or split silently; if nobody can answer, keep the version that loses no information and list it under Open questions

## Step 4 — Play Back

Show the size chosen, the modules, one line per table, the cross-module links, the transactions, and the decisions you made. Ask: "Is this right, and is anything missing?" Write the files only after the developer confirms. If nobody can answer, go on to Step 5.

## Step 5 — Write the Draft

Create `docs/erd/database-design.md` with these sections, in this order:

````md
# Database design

> Status: **Draft** · <date> · Diagram: [database-design.dbml](database-design.dbml)
> Rules: [<schema file>](<relative path>)

## Purpose
<What the database stores and who uses it, in two or three sentences from the overview. The size chosen, basic or full, and why.>

## Modules
| Module (schema) | Domains | Responsible for | Tables |

## Overview diagram
<!-- the conceptual model: one Mermaid erDiagram, every table, names only, and the relations -->

## <module>
### `<module>.<table>`
<Purpose in one line. The domain inside the module it serves, and the requirement ids.>
| Column | Type | Null | Rule |
**Constraints:** ...
**Indexes:** <name> (<columns>) — <the query it serves>

## Cross-module links
| From | To | On delete | Why |

## Rules and where they are enforced
| Requirement or rule | Enforced by |

## Transactions
| Use case | Commits together | Two at once | Arrives twice |

## Growth and retention
| Table | Rows per year | Kept for | Then |

## Imports and outside data
| Source | Target tables | Duplicate when | Checks before saving |

## Decisions
| Decision | Why | Alternative rejected |

## Open questions
| Question | Assumed for now | What changes otherwise |

## Coverage
| Requirement | Tables |
````

- One `## <module>` section per module, `public` last. For `audit_events`, link to the schema file instead of listing its columns
- Leave out Cross-module links, Transactions, Growth and retention, or Imports and outside data when the project has nothing to put there. Growth and retention lists only the large tables and any with a retention rule
- State the audit columns once, above the first table: which tables carry them, and which do not
- A partial unique index goes under Indexes, with its `where`. A full unique constraint goes under Constraints
- Mermaid entity names cannot contain a dot: write `billing_invoices["billing.invoices"]`

## Step 6 — Write the DBML

Once the draft is written, read [dbml.md](dbml.md) and create `docs/erd/database-design.dbml` from it: the same tables, columns, constraints, indexes and foreign keys, and nothing else.

## Step 7 — Check

1. Every requirement appears in Coverage, and every table serves one, except `audit_events` and the identity tables
2. Go through the schema file section by section (naming, normalization, indexes, transactions, audit columns, `audit_events`, identity tables) and check both files against each rule. A rule the design has to break is listed under Decisions with the reason
3. ACID: every use case that writes more than one row, or decides from what it read, is under Transactions, and each constraint, lock or unique key named there exists in the tables
4. No two tables hold the same fact, and every merge, split or overlap kept on purpose is under Decisions, or under Open questions when nobody answered
5. Simplicity: for each table, ask what breaks without it. If no requirement does, remove it; if it could be a column, ask the developer
6. The `.md` and the `.dbml` list the same tables, columns and foreign keys
7. The DBML parses. [dbml.md](dbml.md) has the command. It downloads a package, so run it only if the project's rules and the developer allow it; otherwise report it as not checked

Fix what fails, then stop. Do not write models or migrations, edit the context files, or commit.

## Step 8 — Report

```
## Database design (draft)

Written:   docs/erd/database-design.md, docs/erd/database-design.dbml
Size:      full
Modules:   scheduling (4), billing (3), public (1) — 8 tables
Coverage:  FR-1 to FR-12, all covered
DBML:      parses with @dbml/cli (or: not checked)
Open:      2 questions — refunds, invoice numbering
Conflicts: none

View it: open https://dbdiagram.io/d and paste database-design.dbml into the editor.
Next: when you approve it, list the tables by module in <schema file> — Suggested tables. That file already points to the DBML.
```

Under Conflicts, list each place where the schema file and the design disagree. Whoever writes the models needs the developer to settle it first.

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Designing from the chat or the code because the context is missing | Stop and ask for the context first |
| Tables without a module, or in `public` (only `audit_events` is) | Always `<module>.<table>`, in both files |
| Turning a vague line ("refunds are handled") into a table silently | Ask; if nobody answers, list it under Open questions |
| Leaving out `audit_events`, or shortening its columns | It is in every design, complete in the DBML |
| A full design for a project that needs three tables, or none | Settle the size first, and recommend the smallest that fits |
| Merging tables only because their columns look alike | Merge when they are the same thing with the same rules; ask first |
| Asking in open text when the choices can be named | Use the question UI, with options and a recommendation |
| "The service checks it first" as the only guard against two at once | A constraint, the `version` check or a lock, named under Transactions |
| Adding tables the requirements don't mention, "for later" | No requirement, no table |
| Writing the `.dbml` first and the plan from it | The plan holds the reasons; the DBML follows it |
