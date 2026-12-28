# Product requirements

What the product must do, precisely enough to build and check. The project, its roles,
screens, scope and domains are in [00-project-overview.md](00-project-overview.md); how each
side is built starts at [the API's architecture](../api/context/01-architecture.md) and
[the web app's architecture](../web/context/01-architecture.md). Only what the project owner
has stated is here: nothing is invented.

## Functional requirements
<!-- open: one row per requirement, grouped by domain — a stable id (FR-1, FR-2, never reused), the domain, the screen's route or "none", which role can do what, and how to tell it is done, including what the user sees when it is empty, rejected or fails -->
_To be defined._

| Id | Domain | Screen | Requirement | Done when |
|----|--------|--------|-------------|-----------|

## Business rules
<!-- open: limits, approvals, states and who moves them. The API enforces every one; the web app shows them -->
_To be defined._

## Non-functional requirements
<!-- open: users, peak requests, records per year, devices, browsers, languages, response time, availability, how long data is kept — with numbers where known -->
_To be defined._

## Data
<!-- open: one row per entity — what it is and its key fields with their limits, what it relates to and whether it can exist alone, what must be unique and within what, who may see a given row, who may change it, and whether it is personal or regulated -->
_To be defined._

| Entity | What it is, key fields | Relates to | Unique | Visible to | Changed by |
|--------|------------------------|------------|--------|------------|------------|

## Sign-in and accounts
<!-- open: how an account is created (an administrator, an invitation, self-registration), who gives a role, how a forgotten password is reset, what onboarding asks for and who must finish it, or "None", and an outside identity provider or "None" -->
_To be defined._

## Integrations and background work
<!-- open: outside systems, what for and what happens when each is down; services that call us (webhooks); scheduled jobs, email, imports, reports; file uploads; live updates (which screen, after which change, who sees it); analytics — or "None" for each -->
_To be defined._

## Constraints and decisions
<!-- open: where each side runs and how many instances, their URLs per environment, and anything already fixed by the owner or their organisation -->
_To be defined._

## Look and feel
<!-- open: where the look comes from (docs/ui-ux/, the owner, or the standard admin layout); themes and the default; the brand color and every extra meaning that needs its own color; the fonts; corners, shadows, page width; the art, or none -->
_To be defined._
