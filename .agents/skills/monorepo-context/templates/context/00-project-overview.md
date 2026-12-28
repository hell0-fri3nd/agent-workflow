# Project overview

What this product is, who uses it, and what they do with it. It covers both `api/` and
`web/`, and describes only what the project owner has stated: nothing here is invented, and
nothing outside it is built.

## Project
<!-- open: project name, and in one or two sentences what problem it solves and for whom -->
_To be defined._

## Users and roles
<!-- open: one row per role — who they are in real life, and what they may see or do that others may not -->
_To be defined._

| Role | Who | May |
|------|-----|-----|

## Main flow
<!-- open: the most important flow, as numbered steps — who acts, on which screen, what the system does, and what happens when a step is rejected, cancelled or late -->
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
<!-- open: what this product will not do, so nobody builds it by accident -->
_To be defined._

## Domains
<!-- open: one row per domain — its name in api/ (snake_case), which is also its PostgreSQL schema, its folder in web/ (the same name in kebab-case, or "none"), and what it is responsible for. auth is always there; its sign-in screens are in (auth) -->
_To be defined._

| Domain in `api/` | Folder in `web/` | Responsible for |
|------------------|------------------|-----------------|

## Where to read next

- [01-product-requirements.md](01-product-requirements.md) — functional and non-functional
  requirements, business rules, data, sign-in, integrations, look and feel
- [../api/context/](../api/context/) — architecture, coding rules, API design, schema, security
- [../web/context/](../web/context/) — architecture, coding rules, design system, security
