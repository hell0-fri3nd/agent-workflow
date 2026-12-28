# Project overview

What this app is, who uses it, and what they do with it. It describes only what the project
owner has stated: nothing here is invented, and nothing outside it is built.

## Project
<!-- open: project name, and in one or two sentences what problem the app solves and for whom -->
_To be defined._

## Users and roles
<!-- open: one row per role — who they are in real life, and what they may see or do that others may not -->
_To be defined._

| Role | Who | May |
|------|-----|-----|

## Main flow
<!-- open: the most important flow, as numbered steps — who acts, on which screen, what they see next, and what happens when a step is rejected, cancelled or fails -->
_To be defined._

## Screens
<!-- open: one row per screen — its route, who reaches it ("public" when no sign-in is needed), and the single primary action on it. A domain's screen starts with the domain: /procurement/purchase-orders -->
_To be defined._

| Route | Who | Primary action |
|-------|-----|----------------|

## In scope
<!-- open: what the first release delivers, as short bullets -->
_To be defined._

## Out of scope
<!-- open: what this app will not do, so nobody builds it by accident -->
_To be defined._

## Domains
<!-- open: one row per domain — its folder in app/(protected)/(portal)/, a real name in kebab-case such as procurement, which is also its PostgreSQL schema (in snake_case), and what it is responsible for. Sign-in screens are in (auth) -->
_To be defined._

| Domain | Responsible for |
|--------|-----------------|

## Where to read next

- [01-product-requirements.md](01-product-requirements.md) — functional and non-functional
  requirements, business rules, data, backend and sign-in, constraints, look and feel
- [02-architecture.md](02-architecture.md) — stack, folders, data flow, configuration
- [03-coding-rules.md](03-coding-rules.md) — how the TypeScript and TSX are written
- [04-design-system.md](04-design-system.md) — tokens, type, states, accessibility, copy
- [05-schema.md](05-schema.md) — Prisma tables, zod schemas, field types, naming
- [06-security.md](06-security.md) — OWASP Top 10:2025, sessions, headers, secrets
