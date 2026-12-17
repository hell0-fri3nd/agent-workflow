# Schema

PostgreSQL, through SQLModel tables and Alembic revisions. A table changes only through a
revision; nobody edits the database by hand.

## Naming

| Thing | Rule | Example |
|-------|------|---------|
| Table | Plural noun, `snake_case` | `purchase_orders` |
| Join table | Both tables, alphabetical | `roles_users` |
| Column | Singular noun, `snake_case` | `unit_price` |
| Primary key | `id`, UUID | `id` |
| Foreign key | `<singular table>_id` | `purchase_order_id` |
| Boolean | `is_` or `has_` | `is_active` |
| Time | `<verb>_at`, `timestamptz`, stored in UTC | `approved_at` |
| Date | `<noun>_date`, `date` | `due_date` |
| Money | `numeric(19, 4)` with a `currency` column — never `float` | `amount` |
| Status | `text` with a `CHECK` constraint, or a lookup table | `status` |
| Index | `ix_<table>_<columns>` | `ix_purchase_orders_status` |
| Unique | `uq_<table>_<columns>` | `uq_users_email` |
| Foreign key constraint | `fk_<table>_<column>_<referenced table>` | `fk_purchase_orders_supplier_id_suppliers` |
| Check | `ck_<table>_<rule>` | `ck_purchase_orders_amount_positive` |

Rules:

1. No abbreviations a new reader would have to guess: `quantity`, not `qty`
2. No reserved words as names: `user`, `order` and `group` are always plural, `users`
3. Every foreign key has an index
4. `NOT NULL` unless absence means something

## Audit columns (every table, non-negotiable)

Every table carries these, by inheriting `AuditBase` in `core/models.py`:

| Column | Type | Rule |
|--------|------|------|
| `id` | `uuid` | Primary key, generated |
| `created_at` | `timestamptz` | Set on insert, never changed |
| `created_by` | `uuid` | The user who created it, from the token. Never from the request body |
| `updated_at` | `timestamptz` | Set on every update |
| `updated_by` | `uuid` | The user who last changed it |
| `deleted_at` | `timestamptz`, nullable | Set on soft delete; queries exclude it by default |
| `deleted_by` | `uuid`, nullable | The user who deleted it |
| `version` | `integer` | Optimistic lock; a stale update returns `409` |

## Platform tables (every project, non-negotiable)

Following OWASP logging guidance: record who did what, when, from where, and whether it
succeeded — and never record secrets.

### `audit_logs` — every change to business data

| Column | Type | Rule |
|--------|------|------|
| `id` | `uuid` | Primary key |
| `occurred_at` | `timestamptz` | When it happened |
| `actor_id` | `uuid`, nullable | Who did it; null for the system |
| `action` | `text` | `create`, `update`, `delete`, or a named action such as `approve` |
| `entity` | `text` | The table name |
| `entity_id` | `uuid` | The row |
| `before` | `jsonb`, nullable | The row before; null on create |
| `after` | `jsonb`, nullable | The row after; null on delete |
| `request_id` | `text` | Matches `X-Request-ID` |
| `ip_address` | `inet`, nullable | Where the request came from |

### `system_logs` — security events

| Column | Type | Rule |
|--------|------|------|
| `id` | `uuid` | Primary key |
| `occurred_at` | `timestamptz` | When it happened |
| `level` | `text` | `info`, `warning`, `error`, `critical` |
| `event` | `text` | `access_denied`, `validation_failed`, `error` |
| `actor_id` | `uuid`, nullable | Who, when known |
| `request_id` | `text` | Matches `X-Request-ID` |
| `ip_address` | `inet`, nullable | Where from |
| `user_agent` | `text`, nullable | The client |
| `message` | `text` | What happened, in plain words |
| `context` | `jsonb`, nullable | Extra detail — never a password, token, or secret |

Both tables are **append only**: the application role may insert and select, never update or
delete. They do not inherit `AuditBase`.

### Identity

None by default. The BFF owns users, sign-in and tokens; the API knows a user only by the
token's `sub` and `roles` claims — see [02-architecture.md](02-architecture.md) —
Authentication. A project that keeps its own user data records it under Project-specific
decisions in [02-architecture.md](02-architecture.md).

## Suggested tables
<!-- open: one table per entity from the product requirements — name, purpose, key columns and relations; audit columns are implied -->
_To be defined._

| Table | Purpose | Key columns | Relations |
|-------|---------|-------------|-----------|

## Open for change

The suggested tables are a starting point, not a contract. Change them through a revision
and update this file in the same change. The naming rules, the audit columns, and the
platform tables are not open for change.
