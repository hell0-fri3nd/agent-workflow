# 05 — Schema

The shape of every piece of data the app reads, sends or validates. Schemas are zod, they
live in `types/`, and every type is inferred from one. The tables are PostgreSQL, through Prisma (§4 to §7). Where they are used is in
`02-architecture.md` §5.

## 1. Files and Naming

One file per resource: `types/<resource>.ts`, kebab-case.

| Schema | Name | Used by |
|---|---|---|
| What a screen receives | `noteSchema` → `Note` | `data/`: the shape it returns, and the parser for an API's response |
| Input to create | `createNoteSchema` → `CreateNote` | the form and its Server Action |
| Input to change | `updateNoteSchema` → `UpdateNote` | the form and its Server Action |
| Filters in the URL | `noteFiltersSchema` → `NoteFilters` | the page, to parse `searchParams` |

```ts
export const createNoteSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(200, 'Use 200 characters or fewer'),
  status: noteStatusSchema,
});

export type CreateNote = z.infer<typeof createNoteSchema>;
```

## 2. Rules

1. **Never write a type by hand** for data that crosses a boundary. Infer it with `z.infer`
2. **Separate schemas for reading and writing.** An input schema never holds a server-owned
   field: `id`, audit fields, owner, role, or a status only the backend may set
3. **One schema per input, used twice:** by the form in the browser and again by the action on
   the server
4. **Field names match the Prisma model's, or the API's.** If a screen needs another shape, map it in `data/`,
   after parsing
5. **A failed parse of an API response is an error,** not a warning. Log it on the server
   and show the error state. Never fall back to the raw response
6. **Every string has a maximum, and every list and number has limits,** the same as the
   database's or the API's
7. **Messages are written for the user:** what to do, in plain words

## 3. Field Types

| Data | Schema | Note |
|---|---|---|
| Id | UUID string | Never shown as a label, never built in the browser |
| Date and time | ISO 8601 string, UTC | Formatted for the user's timezone in `lib/`, only when displayed |
| Date only | `YYYY-MM-DD` string | Never through `new Date()`, which can shift the day |
| Money | Decimal string with a currency code | Never added or rounded as a floating-point number. Totals are computed in the database or by the API |
| Status, kind | `z.enum([...])` | One schema per set of values, reused everywhere |
| Optional | `.nullable()` when the value can be `null`, `.optional()` when the key can be missing | Not both by habit |
| List | One page shape around the item schema | Items, plus what the pager needs |

## 4. Database Naming: PostgreSQL

§4 to §7 do not apply when Project-Specific Decisions in `02-architecture.md` says the
backend is an API: the API owns the tables. Every name is lowercase `snake_case`, never quoted,
at most 63 bytes.

| Object | Pattern | Example |
|---|---|---|
| Database | The product's name | `clinic` |
| Schema | The domain's name, in `snake_case` | `auth`, `procurement` |
| Table | Plural noun | `users`, `order_items` |
| Junction table | Both tables, alphabetical | `roles_users` |
| Primary key | `id`, UUID | `users.id` |
| Foreign key | `<singular table>_id`, with the role in front when needed | `user_id`, `parent_category_id` |
| Column | Singular, descriptive, no abbreviations | `unit_price` |
| Boolean | `is_`, `has_`, `can_` | `is_active`, `can_edit` |
| Timestamp | `_at`, `timestamptz`, UTC | `expires_at` |
| Date | `_on` or `_date`, `date` | `expires_on`, `birth_date` |
| Primary key constraint | `pk_<table>` | `pk_users` |
| Foreign key constraint | `fk_<source>_<target>`; add the column when two point at the same table | `fk_orders_users`, `fk_orders_users_approved_by` |
| Unique | `uq_<table>_<columns>` | `uq_users_email` |
| Check | `ck_<table>_<column>` | `ck_products_price` |
| Index | `ix_<table>_<columns>` | `ix_orders_user_id_created_at` |
| View | `vw_<description>` | `vw_active_subscriptions` |
| Function | `fn_<action>` | `fn_calculate_tax` |
| Trigger | `tr_<table>_<timing>_<event>` | `tr_orders_after_insert` |

### One schema per domain

Tables are designed and grouped by domain. Each domain is one PostgreSQL schema with the domain's
name:

```
auth                    procurement             public
├── users               ├── suppliers           └── audit_events
├── roles               └── purchase_orders
└── roles_users
```

- A table belongs to the one domain whose rules change it, and is always written `<domain>.<table>`.
  `public` holds only `audit_events` and the migration tool's own table. There is no `common` or `shared` schema
- `auth` exists only when this database stores users
- In the contract a domain is a `namespace` block, and a relation to another domain names it:
  `procurement.Supplier`. Prisma creates the schema in the migration
- Queries name it too: `db.orm.procurement.Supplier`, `db.sql.auth.users`, `db.orm.public.AuditEvent`

## 5. Normalization

**Third normal form by default:**

1. One value per column: no comma-separated lists, no `phone_1`, `phone_2`. A repeating group is its own table
2. Every column depends on the whole key. In a junction table, a fact about one side lives on that side's table
3. No column depends on another non-key column: store `customer_id`, not the customer's name beside it
4. Many-to-many is a junction table, unique on its pair of foreign keys
5. A total or count is computed by the query, not stored
6. `jsonb` only for data whose shape isn't ours or varies per row. A field that is filtered, joined or validated is a column

**Denormalize only when all of these hold:**

- A measured query is too slow, and an index or a better query did not fix it
- The data is read far more often than it changes
- One place keeps the copy right: the same transaction in `data/`, a generated column or a materialized view
- The copy, its source and the reason are in Project-Specific Decisions in `02-architecture.md`

A snapshot is not denormalization: the price on an order line or the address on an invoice
is a fact about that moment. Store it.

## 6. Indexes

1. Every foreign key has an index, unless it is already the first column of another one
2. Other indexes answer a real query: a filter, join or sort a screen uses
3. Composite order: columns compared with `=` first, then the range or sort column
4. An index on `(a, b)` already serves `a`. Don't add `(a)`
5. Primary keys and unique constraints have their own index. Don't add a second
6. A column with few values (status, boolean) isn't indexed alone. Use it in a composite or a partial index
7. Unique among live rows is a partial unique index `where deleted_at is null`, so a deleted value can be used again
8. B-tree by default. GIN for `jsonb`, arrays, full-text and trigram search (`ilike '%…%'`)
9. Every index slows writes. Prove a new one with `explain (analyze, buffers)`, and drop unused ones
10. On a large live table, build it with `create index concurrently`

## 7. Prisma 8

The tables are in `prisma/contract.prisma`.

```prisma
model mixin Audit {
  createdAt DateTime           @default(now()) @map("created_at")
  createdBy Uuid               @map("created_by")
  updatedAt temporal.UpdatedAt @map("updated_at")
  updatedBy Uuid               @map("updated_by")
  deletedAt DateTime?          @map("deleted_at")
  deletedBy Uuid?              @map("deleted_by")
  version   Int                @default(1)
}

namespace billing {
  model Invoice {
    id         Uuid          @id(map: "pk_invoices") @onCreate(uuid())
    +Audit
    number     String        @unique(map: "uq_invoices_number")
    status     InvoiceStatus
    amount     Decimal(as: string, precision: 19, scale: 4)
    currency   String(storage: varchar, length: 3)
    supplierId Uuid          @map("supplier_id")
    supplier   procurement.Supplier @relation(fields: [supplierId], references: [id], map: "fk_invoices_suppliers")

    @@index([supplierId], map: "ix_invoices_supplier_id")
    @@check(expression: sql`amount >= 0`, name: "ck_invoices_amount")
    @@map("invoices")
  }
}
```

- Every model has its own `id`, so its key can be named, and includes `+Audit`, except `AuditEvent`. `createdBy` and
  `updatedBy` come from the session, never from the input
- Models are singular PascalCase and fields camelCase. `@@map` and `@map` give the database name (§4)
- Keys, unique constraints and plain indexes are named with `map:`. A check, and an index with
  `where:` or `expression:`, uses `name:`; Prisma adds a short hash to the end
- Views, functions and triggers are SQL in a reviewed migration, never made by hand in the database
- A status is an `enum` with lowercase values, the same values as its zod schema
- Reads leave out deleted rows: `.where((row) => row.deletedAt.isNull())`. Deleting sets
  `deletedAt` and `deletedBy`
- An update filters on `id` **and** `version` and adds one to `version`. No row back means
  someone else changed it first: tell the user, never overwrite
- Prisma returns a `DateTime` as a `Date`. `data/` turns it into an ISO string

**Changing a table:** edit the contract, `npx prisma contract emit`, then
`npx prisma migration plan --name <change>`, review the SQL, and `npx prisma db migrate`.
Commit the contract, both emitted files and the migration. A person runs these commands.

**Prisma 7 does not work here.** No `PrismaClient`, `@prisma/client`, `generator` or
`datasource` blocks, `findMany`, `prisma generate`, `migrate dev` or `db push`.

### Transactions

Every write is ACID:

1. **Atomic.** Writes that belong together, and their audit event, are one transaction. It is one
   `db.transaction` in `data/`
2. **Consistent.** A rule the database can hold is a constraint, even when the code checks it too. A
   violated one becomes an error from `lib/errors.ts`
3. **Isolated.** `READ COMMITTED` by default. Reading a value, then writing because of it, is a race:
   protect it with a constraint, the `version` check or `select … for update`. Use `SERIALIZABLE` only
   when none of these can hold the rule
4. **Durable.** Report success only after the commit. Never turn off `fsync` or `synchronous_commit`
5. Lock rows in one fixed order. On a deadlock (`40P01`) or serialization failure (`40001`), retry the
   whole transaction, a limited number of times
6. Keep it short: no outside call, upload or wait inside. Work that must follow the commit is saved as a
   row in the same transaction and sent afterwards
7. A request or message that can arrive twice carries a key with a unique constraint, so the second
   one changes nothing

### Default table: `audit_events` (every project, non-negotiable)

One table for every change to business data and every security event: when, where, who and
what, following the OWASP Logging Cheat Sheet and OWASP Top 10:2025 A09.

```prisma
model AuditEvent {
  id Uuid @id(map: "pk_audit_events") @default(sql`gen_random_uuid()`)
  occurredAt DateTime @default(now()) @map("occurred_at")
  recordedAt DateTime @default(now()) @map("recorded_at")
  occurredDate Date? @map("occurred_date")
  occurredTime Time? @map("occurred_time")
  action String(storage: varchar, length: 48)
  outcome String(storage: varchar, length: 16)
  severity String(storage: varchar, length: 16)
  reason String?
  actorType String(storage: varchar, length: 16) @map("actor_type")
  actorId Uuid? @map("actor_id")
  actorEmail String(storage: varchar, length: 320)? @map("actor_email")
  actorRole String(storage: varchar, length: 32)? @map("actor_role")
  sessionHash String(storage: char, length: 64)? @map("session_hash")
  targetType String(storage: varchar, length: 48)? @map("target_type")
  targetId Uuid? @map("target_id")
  targetLabel String? @map("target_label")
  changes Json(storage: jsonb)?
  sourceIp Inet? @map("source_ip")
  geoCountry String(storage: varchar, length: 64)? @map("geo_country")
  geoCity String(storage: varchar, length: 128)? @map("geo_city")
  userAgent String? @map("user_agent")
  requestId Uuid? @map("request_id")
  httpMethod String(storage: varchar, length: 8)? @map("http_method")
  httpPath String? @map("http_path")
  httpStatus Int? @map("http_status")
  pagePath String? @map("page_path")
  service String(storage: varchar, length: 32)
  source String(storage: varchar, length: 16)?
  version String(storage: varchar, length: 32)?
  environment String(storage: varchar, length: 16)?

  @@index([occurredAt], map: "ix_audit_events_occurred_at")
  @@index([occurredDate], map: "ix_audit_events_occurred_date")
  @@index([requestId], map: "ix_audit_events_request_id")
  @@index([action, occurredAt], map: "ix_audit_events_action_occurred_at")
  @@index([actorId, occurredAt], map: "ix_audit_events_actor_id_occurred_at")
  @@index([targetType, targetId, occurredAt], map: "ix_audit_events_target_type_target_id_occurred_at")
  @@map("audit_events")
}
```

| Field | Values |
|---|---|
| `action` | `<resource>.<verb>`: `invoice.approve`, `session.sign_in`, `access.denied` |
| `outcome` | `success`, `failure`, `denied` |
| `severity` | `info`, `warning`, `error`, `critical` |
| `actorType` | `user`, `service`, `system`, `anonymous` |
| `sessionHash` | SHA-256 of the session id, never the id |
| `targetType`, `targetLabel` | The table name; what a person calls the row: `INV-0042` |
| `changes` | Changed fields only: `{"status": {"before": "draft", "after": "approved"}}` |
| `httpPath` | Without the query string |
| `source` | `web`, `api`, `job` |
| `version` | The app's version, not a row version |

- **It is in the `public` schema**, in every project, even when the domains have schemas of their own,
  so the model stays outside every `namespace` block
- **Append only.** The app's database role may insert and select, never update or delete. The
  grant is `rawSql` in the migration
- `occurred_date` and `occurred_time` are generated from `occurred_at` in UTC. Prisma can't declare
  that, so the first migration creates them with `rawSql`, and the app never writes them
- No relations: an event outlives the row and the user it names
- Only `data/audit-events.ts` writes it. A business change and its event share one
  `db.transaction`. A failed or denied event is written outside it, so a rollback doesn't erase it
- Never a password, token, key or full card number. A secret field in `changes` is recorded as
  changed, without its values

## 8. Suggested Tables and Schemas

The tables of this project are designed in `docs/erd/database-design.dbml`, at the root of the
repository, grouped by domain. The `database-design` skill makes it, with the reasons beside it in
`database-design.md`.

- **It may not exist yet.** Until it does, the list below is the design. Its absence stops nothing
- **Once it exists, it decides** the project's tables, columns and relations, and the list below only
  names them. The rules in this file still apply to it; where the two disagree, ask me
- A table changes there first, then in the contract, then in a migration
- When a separate API owns the data, there is no DBML here: only the zod schemas are listed

<!-- open: grouped by domain, one row per resource, from docs/erd/database-design.dbml when it exists, otherwise from the product requirements — its domain, name (the Prisma model and the zod schemas share it), its key fields with their limits, which of read / create / update / filters it needs, and its relations -->
_To be defined._

| Domain | Resource | Key fields | Schemas | Relations |
|---|---|---|---|---|

The suggested tables and schemas are a starting point. When one changes, update the DBML and
this table in the same change. The naming, one schema per domain, normalization, index and transaction rules, field types and `audit_events` above are not open for change.
