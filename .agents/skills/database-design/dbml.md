# DBML

The file must work when pasted whole into https://dbdiagram.io/d.

## Shape

```dbml
Project clinic {
  database_type: 'PostgreSQL'
  Note: 'Draft. The reasons are in database-design.md'
}

TablePartial audit_columns {
  id uuid [pk, default: `gen_random_uuid()`]
  created_at timestamptz [not null, default: `now()`]
  created_by uuid [not null]
  updated_at timestamptz [not null, default: `now()`]
  updated_by uuid [not null]
  deleted_at timestamptz
  deleted_by uuid
  version integer [not null, default: 1]
}

Table billing.invoices {
  ~audit_columns
  appointment_id uuid [not null]
  number varchar(32) [not null]
  status text [not null, default: 'draft']
  amount numeric(19,4) [not null]
  currency char(3) [not null]

  checks {
    `status in ('draft', 'issued', 'paid')` [name: 'ck_invoices_status']
    `amount >= 0` [name: 'ck_invoices_amount']
  }
  indexes {
    number [unique, name: 'uq_invoices_number', note: 'where deleted_at is null']
    appointment_id [name: 'ix_invoices_appointment_id']
  }
  Note: 'A bill for one completed appointment'
}

Ref fk_invoices_appointments: billing.invoices.appointment_id > scheduling.appointments.id [delete: restrict]

TableGroup billing {
  billing.invoices
}
```

## Rules

The schema file decides names, types and audit columns. The example above only shows the syntax.

1. Every table is `<module>.<table>`, in `Table`, `Ref` and `TableGroup`. Without the prefix DBML puts it in `public`
2. One `TableGroup` per module, so the diagram is grouped the way the plan is
3. Foreign keys are named `Ref` lines after the tables, not inline: an inline ref cannot carry a name or `delete`. Always write the table holding the foreign key first, with `>`, even for one-to-one: `-` can put the key on the wrong table. The unique index makes it one-to-one
4. The audit columns are one `TablePartial`, matching the schema file. A table that does not carry them writes its own columns
5. Copy [templates/audit-events.dbml](templates/audit-events.dbml) once per module, with `<module>` replaced by its name, into that module's `TableGroup`. If the schema file differs, change the copy to match the schema file
6. DBML has no partial index, exclusion constraint or generated column. Put them in a `note`, as above, and in full in `database-design.md`

## Check that it parses

From a temporary folder outside the project, because a failure leaves a `dbml-error.log` behind:

```bash
npx -y -p @dbml/cli dbml2sql <path to database-design.dbml> --postgres
```

**Read the output, not the exit code:** it exits 0 even when it fails. It worked when it
prints `CREATE TABLE` statements and no `ERROR:`. The SQL is only a check. Do not save it: it
turns a partial unique index into a full one.
