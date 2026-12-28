# Probing

## Size

Ask this first. Offer the options that are realistic for the project, with the reason from its requirements:

| Size | Fits when | What is designed |
|------|-----------|------------------|
| No database | Nothing must be remembered between visits, or another system already keeps it: a landing page, a calculator, a front end over someone else's API | Nothing. Say where the data lives instead: files in the repository, the other system, the browser |
| Basic | A few entities, simple create, read, update and delete, one kind of user or simple roles, no money or approvals | One or two domains and only the core tables. No history, pending-message or staging tables |
| Full | Several domains, money, stock, approvals, bookings, history to keep, or outside systems | Every domain, with snapshots, transactions, retention and imports where a requirement needs them |

- Basic is smaller, not looser: the schema file's rules, its non-negotiable tables and ACID still apply
- For basic, ask only the checklist items its tables raise. The growth, import and retention ones usually have a plain answer in the context
- When an answer later shows the size is wrong (a "simple list" that takes payments), say so and ask again
- When the developer picks a size that drops a requirement, name the requirement before going on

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
| D8 | Money, quantities and dates: currency, precision, range, time zone | Column types |
| D9 | What can happen twice at once, or arrive twice: double booking, double payment, stock, a repeated webhook | Exclusion or unique constraint, lock, idempotency key |

For the whole database:

| # | Satisfied when you know | What it decides |
|---|-------------------------|-----------------|
| D10 | Who owns user accounts: this database or another system | Identity tables |
| D11 | Whether one database serves several organisations or branches | Tenant column on each main table; a child takes it from its parent |
| D12 | Rough rows per year for the largest tables, when old rows can be archived, and the main lists and searches | Indexes, partitioning, retention |
| D13 | Which writes must succeed or fail together, and what is left when an outside call beside them fails | Transaction boundaries, a table for pending messages |
| D14 | What is imported or fed from outside: its own id, what counts as a duplicate, what happens to a bad row | Source columns, unique constraint, staging table |

## Overlap

Look for these once the tables are listed:

| Sign | Likely answer |
|------|---------------|
| Two tables with mostly the same columns and the same rules (`customers`, `clients`) | Merge, with a `type` or `status` column if they differ in kind |
| Two tables always one-to-one, created and read together | Merge, unless one part is optional, private, or large and rarely read |
| The same fact stored in two tables | Keep it in one and join, unless it is a snapshot |
| One table per status, year or branch | One table with a column |
| Several small lookup tables with only a name | A `CHECK` when the list is fixed; a table each when users edit them. Never one table for every lookup |
| One wide table where groups of columns are empty for many rows, or repeat (`item_1`, `item_2`) | Split by entity, or into a child table |
| One table that serves two things with different rules or owners | Split |

Similar columns alone are not redundancy: tables with different rules, owners or lifetimes stay apart.

> **`sales.customers` and `support.clients` both hold name, email and phone. Are they the same people?**
> 1. Merge into `sales.customers` (Recommended) — one record per person; support links to it
> 2. Keep both — only if a client can exist who never buys; the same email may then differ in two places
> 3. One `people` table, with a table each for what differs — fits both, but adds a join

## How to ask

Use the question UI, one to four related questions per round. Each question has:

- **The gap**, in one or two sentences that make sense alone, because the developer may see only the question
- **Two to four options** that are real designs for this project, not "yes" and "no". Each says what it changes in the tables and what it costs
- **Your recommendation**, first in the list and marked "(Recommended)"

> **The requirements say refunds "are handled", but not how. How is a payment refunded?**
> 1. In parts (Recommended) — a `billing.refunds` table, many per payment. One more table to keep right
> 2. Always in full — a `refunded_at` column on the payment. Simpler, but no partial refund later
> 3. Outside this system — nothing is stored here, so reports cannot show refunds

The developer can always answer in their own words. Read that answer as written: it may change
the question, not pick an option. When the options would only be guesses, ask for one real case first,
in plain text.

| The context... | Ask |
|----------------|-----|
| Uses a vague verb: "manage", "handle", "track" | "What is recorded when someone does X? Give me one real case." |
| Shows only the happy path | "What happens to the row when it is cancelled, rejected or late?" |
| Names an entity without its relations | "Can one A have several B? Can a B exist without an A?" |
| Contradicts itself | Quote both lines and ask which is right |
