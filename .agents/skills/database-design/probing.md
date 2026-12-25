# Probing

## Checklist

An item is **satisfied** only when you could write the column or constraint without guessing.
For each entity in the requirements:

| # | Satisfied when you know | What it decides |
|---|-------------------------|-----------------|
| D1 | Which domain owns it, and that it is a thing of its own | Schema, table |
| D2 | How many of each side relate, and whether a child can exist alone | Foreign key, junction table, `on delete` |
| D3 | Every status, who moves it, and which moves are not allowed | `CHECK`, timestamps |
| D4 | What is unique, and within what: everywhere, per organisation, per parent | Unique constraint |
| D5 | Which past values must stay as they were: prices, names, addresses | Snapshot columns, history table |
| D6 | Who may see a row: everyone, its owner, a team, an organisation | Owner or tenant column |
| D7 | What happens on delete, and what must be erased or kept, and for how long | Soft or hard delete |
| D8 | Money, quantities and dates: currency, precision, time zone | Column types |
| D9 | What can happen twice at once: double booking, double payment, stock | Exclusion or unique constraint, lock |

For the whole database:

| # | Satisfied when you know | What it decides |
|---|-------------------------|-----------------|
| D10 | Who owns user accounts: this database or another system | Identity tables |
| D11 | Whether one database serves several organisations or branches | Tenant column on each main table; a child takes it from its parent |
| D12 | Rough rows per year for the largest tables, and the main lists and searches | Indexes, partitioning |

## How to ask

Give the gap, your recommendation, and what it changes:

> The requirements say refunds "are handled", but not how. I recommend a `billing.refunds`
> table, because a payment can then be refunded in parts. If a refund is always the full
> payment, a `refunded_at` column is enough. Which one is it?

| The context... | Ask |
|----------------|-----|
| Uses a vague verb: "manage", "handle", "track" | "What is recorded when someone does X? Give me one real case." |
| Shows only the happy path | "What happens to the row when it is cancelled, rejected or late?" |
| Names an entity without its relations | "Can one A have several B? Can a B exist without an A?" |
| Contradicts itself | Quote both lines and ask which is right |
