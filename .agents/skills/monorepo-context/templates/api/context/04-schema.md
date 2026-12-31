# Schema

PostgreSQL, through SQLAlchemy models and Alembic revisions. A table changes only through a
revision; nobody edits the database by hand.

## Naming

Every name is lowercase `snake_case`, never quoted, at most 63 bytes.

| Object | Pattern | Example |
|--------|---------|---------|
| Database | The product's name | `clinic` |
| Schema | The module's name | `auth`, `procurement` |
| Table | Plural noun | `purchase_orders` |
| Junction table | Both tables, alphabetical | `roles_users` |
| Primary key | `id`, UUID | `users.id` |
| Foreign key | `<singular table>_id`, with the role in front when needed | `user_id`, `parent_category_id` |
| Column | Singular, descriptive | `unit_price` |
| Boolean | `is_`, `has_`, `can_` | `is_active`, `can_edit` |
| Timestamp | `_at`, `timestamptz`, UTC | `approved_at` |
| Date | `_on` or `_date`, `date` | `expires_on`, `due_date` |
| Money | `numeric(19, 4)` with a `currency` column — never `float` | `amount` |
| Status | `text` with a `CHECK` constraint, or a lookup table | `status` |
| Primary key constraint | `pk_<table>` | `pk_users` |
| Foreign key constraint | `fk_<source>_<target>`; add the column when two point at the same table | `fk_orders_users`, `fk_orders_users_approved_by` |
| Unique | `uq_<table>_<columns>` | `uq_users_email` |
| Check | `ck_<table>_<column>` | `ck_products_price` |
| Index | `ix_<table>_<columns>` | `ix_orders_user_id_created_at` |
| View | `vw_<description>` | `vw_active_subscriptions` |
| Function | `fn_<action>` | `fn_calculate_tax` |
| Trigger | `tr_<table>_<timing>_<event>` | `tr_orders_after_insert` |

1. No abbreviations a new reader would have to guess: `quantity`, not `qty`
2. No reserved words as names: `user`, `order` and `group` are always plural, `users`
3. `NOT NULL` unless absence means something
4. The constraint and index names come from `naming_convention` on `Base.metadata` in
   `core/models.py`. A second foreign key to the same table is named by hand
5. Views, functions and triggers are created in an Alembic revision

```python
NAMING_CONVENTION = {
    "pk": "pk_%(table_name)s",
    "fk": "fk_%(table_name)s_%(referred_table_name)s",
    "uq": "uq_%(table_name)s_%(column_0_N_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "ix": "ix_%(table_name)s_%(column_0_N_name)s",
}
```

A `CheckConstraint` is given the column as its name — `name="price"` — and becomes `ck_products_price`.

## One schema per module

Tables are designed and grouped by module. Each module is one PostgreSQL schema with the module's
name, the same as its folder in `app/`. Only the module's own code writes its tables:

```
auth                    procurement
├── users               ├── suppliers
├── roles               ├── purchase_orders
├── roles_users         └── audit_events
└── audit_events
```

- A table belongs to the one module whose rules change it, and is always written `<module>.<table>`.
- Every module has its own `audit_events` (below). `public` holds only the migration tool's own table. There is no `common` or `shared` schema
- A model names its schema last in `__table_args__`: `{"schema": "procurement"}`. A foreign key names
  it too: `ForeignKey("auth.users.id")`. It may cross modules; code still goes through the other
  module's service
- Alembic does not create schemas by itself. The revision with a module's first table starts with
  `op.execute("CREATE SCHEMA IF NOT EXISTS procurement")` and grants the application role `USAGE`
- `alembic/env.py` sets `include_schemas=True`, with an `include_name` that accepts our modules and
  `None`, which is `public`

## Normalization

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
- One place keeps the copy right: the same transaction in the service, a generated column or a materialized view
- The copy, its source and the reason are in Project-specific decisions in [01-architecture.md](01-architecture.md)

A snapshot is not denormalization: the price on an order line, or who the actor was in an
audit event, is a fact about that moment. Store it.

## Indexes

1. Every foreign key has an index, unless it is already the first column of another one
2. Other indexes answer a real query: a filter, join or sort an endpoint uses
3. Composite order: columns compared with `=` first, then the range or sort column
4. An index on `(a, b)` already serves `a`. Don't add `(a)`
5. Primary keys and unique constraints have their own index. Don't add a second
6. A column with few values (status, boolean) isn't indexed alone. Use it in a composite or a partial index
7. Unique among live rows is a partial unique index `where deleted_at is null`, so a deleted value can be used again
8. B-tree by default. GIN for `jsonb`, arrays, full-text and trigram search (`ilike '%…%'`)
9. Every index slows writes. Prove a new one with `explain (analyze, buffers)`, and drop unused ones
10. On a large live table, build it with `create index concurrently`

## Transactions

Every write is ACID:

1. **Atomic.** Writes that belong together, and their audit event, are one transaction. The service
   commits once per use case
2. **Consistent.** A rule the database can hold is a constraint, even when the code checks it too. A
   violated one becomes a `409` or `422`, never a `500`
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

## Audit columns (every table, non-negotiable)

Every table except `audit_events`, `refresh_tokens` and `roles_users` carries these, by inheriting `AuditBase` in `core/models.py`:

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

## Default table: `audit_events` (every module, non-negotiable)

Every module's schema has its own `audit_events`: every change to that module's data and every
security event in it, with when, where, who and what, following the OWASP Logging Cheat Sheet and
OWASP Top 10:2025 A09. An event goes to the module it happened in: a denied request to the module
whose route was called, a sign-in or sign-out to `auth`. The columns are in `core/models.py`; each module's `models.py`
declares its own table:

```python
class AuditEventBase(Base):
    __abstract__ = True
    __tablename__ = "audit_events"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    occurred_date: Mapped[date | None] = mapped_column(Computed("(occurred_at AT TIME ZONE 'UTC')::date"))
    occurred_time: Mapped[time | None] = mapped_column(Computed("(occurred_at AT TIME ZONE 'UTC')::time"))
    action: Mapped[str] = mapped_column(String(48))
    outcome: Mapped[str] = mapped_column(String(16))
    severity: Mapped[str] = mapped_column(String(16))
    reason: Mapped[str | None] = mapped_column(Text)
    actor_type: Mapped[str] = mapped_column(String(16))
    actor_id: Mapped[UUID | None]
    actor_email: Mapped[str | None] = mapped_column(String(320))
    actor_role: Mapped[str | None] = mapped_column(String(32))
    session_hash: Mapped[str | None] = mapped_column(CHAR(64))
    target_type: Mapped[str | None] = mapped_column(String(48))
    target_id: Mapped[UUID | None]
    target_label: Mapped[str | None] = mapped_column(Text)
    changes: Mapped[dict[str, Any] | None] = mapped_column(JSONB(none_as_null=True))
    source_ip: Mapped[str | None] = mapped_column(INET)
    geo_country: Mapped[str | None] = mapped_column(String(64))
    geo_city: Mapped[str | None] = mapped_column(String(128))
    user_agent: Mapped[str | None] = mapped_column(Text)
    request_id: Mapped[UUID | None]
    http_method: Mapped[str | None] = mapped_column(String(8))
    http_path: Mapped[str | None] = mapped_column(Text)
    http_status: Mapped[int | None]
    page_path: Mapped[str | None] = mapped_column(Text)
    service: Mapped[str] = mapped_column(String(32))
    source: Mapped[str | None] = mapped_column(String(16))
    version: Mapped[str | None] = mapped_column(String(32))
    environment: Mapped[str | None] = mapped_column(String(16))



def audit_event_args(schema: str) -> tuple:
    return (
        Index(None, "occurred_at"),
        Index(None, "occurred_date"),
        Index(None, "request_id"),
        Index(None, "action", "occurred_at"),
        Index(None, "actor_id", "occurred_at"),
        Index(None, "target_type", "target_id", "occurred_at"),
        {"schema": schema},
    )


# app/procurement/models.py
class AuditEvent(AuditEventBase):
    __table_args__ = audit_event_args("procurement")
```

| Column | Values |
|--------|--------|
| `action` | `<resource>.<verb>`: `invoice.approve`, `access.denied` |
| `outcome` | `success`, `failure`, `denied` |
| `severity` | `info`, `warning`, `error`, `critical` |
| `actor_type` | `user`, `service`, `system`, `anonymous` |
| `actor_id`, `actor_email` | The token's `sub`; the email when the token has it |
| `session_hash` | SHA-256 of the token's `sid`, never the id or a token |
| `target_type`, `target_label` | The table name; what a person calls the row: `INV-0042` |
| `changes` | Changed fields only: `{"status": {"before": "draft", "after": "approved"}}` |
| `source_ip` | The client's address, from a trusted proxy only |
| `request_id` | Matches `X-Request-ID` |
| `http_path` | Without the query string |
| `source` | `web`, `api`, `job` |
| `version` | The application's version, not a row version |

- **It is in the `public` schema**, in every project, even when the modules have schemas of their own.
  The model names no schema, because `public` is PostgreSQL's default
- **Append only.** The application role may insert and select, never update or delete. The
  grant is `op.execute` in the Alembic revision. The table inherits `Base`, not `AuditBase`
- `occurred_date` and `occurred_time` are generated by PostgreSQL in UTC; the application never
  writes them
- No foreign keys: an event outlives the row and the user it names
- Only `core/audit.py` writes it. A business change and its event commit in the same
  transaction. A failed or denied event is committed on its own, so a rollback does not erase it
- Never a password, token, key or full card number, in any column. A secret field in
  `changes` is recorded as changed, without its values

## Identity tables (every project, non-negotiable)

They belong to the `auth` module, in the `auth` schema. `users` and `roles` inherit `AuditBase`; the user who
registers alone is their own `created_by`.

| Table | Key columns |
|-------|-------------|
| `users` | `email` `varchar(320)`, lowercase, unique among live rows; `name`; `password_hash` `text`; `is_active`; `password_changed_at` |
| `roles` | `name` `varchar(32)`, unique |
| `roles_users` | `role_id`, `user_id`, unique together |
| `refresh_tokens` | `user_id`; `family_id` `uuid`, one per sign-in; `token_hash` `char(64)`, unique; `created_at`; `expires_at`; `used_at` and `revoked_at`, nullable |

`refresh_tokens` inherits `Base`, not `AuditBase`, and is indexed on `user_id` and `family_id`.
A daily job deletes rows expired for more than 30 days. How the tokens work is in
[01-architecture.md](01-architecture.md) — Authentication.

## Suggested tables

The tables of this project are designed in `docs/erd/database-design.dbml`, at the root of the
repository, grouped by module. The `database-design` skill makes it, with the reasons beside it in
`database-design.md`.

- **It may not exist yet.** Until it does, the list below is the design. Its absence stops nothing
- **Once it exists, it decides** the project's tables, columns and relations, and the list below only
  names them. The rules in this file still apply to it; where the two disagree, ask me
- A table changes there first, then in the model, then in a revision

<!-- open: grouped by module, one table per entity from docs/erd/database-design.dbml when it exists, otherwise from the product requirements — module, name, purpose, key columns and relations; audit columns are implied -->
_To be defined._

| Module | Table | Purpose | Key columns | Relations |
|--------|-------|---------|-------------|-----------|

## Open for change

The suggested tables are a starting point, not a contract. Change them through a revision, and
update the DBML and this file in the same change. The naming, one schema per module,
normalization, index and transaction rules, the audit columns, `audit_events` and the identity tables are
not open for change.
