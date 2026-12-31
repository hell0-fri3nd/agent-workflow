# Product requirements

What the project must do, precisely enough to build and check. The
project, its roles and its main flow are in [00-project-overview.md](00-project-overview.md);
how it is built and how it looks are listed there under Where to read next. Only what the project owner has
stated is here: nothing is invented.

## In scope
<!-- open: what the first release delivers, as short bullets -->
_To be defined._

## Out of scope
<!-- open: what this project will not do, so nobody builds it by accident -->
_To be defined._

## Functional requirements
<!-- open: one row per requirement, grouped by module — a stable id (FR-1, FR-2, never reused), the module (a business area, snake_case, such as procurement), the domain (a smaller part of it, such as purchase_orders), what can be done, in plain words with no route or screen name, who may use it (Access: "Public" without sign-in, "All" for every signed-in user, or the roles from Users and roles, such as "Admin only" or "Admin, Staff"), and how to tell it is done, including what the user sees or gets back when it is empty, rejected, invalid or fails -->
_To be defined._

| Id | Module | Domain | Requirement | Access | Done when |
|----|--------|--------|-------------|--------|-----------|

## Business rules
<!-- open: rules that hold across a module or between modules — limits, approvals, states and who moves them. The backend enforces every one; the screens show them -->
_To be defined._

## Non-functional requirements
<!-- open: users, peak requests, records per year, devices (desktop, phone, tablet), browsers, languages, response time, availability, offline or slow-network needs, how long data is kept and what must be hard-deleted — with numbers where known -->
_To be defined._

## Data
<!-- open: one row per entity — what it is and its key fields with their limits, what it relates to and whether it can exist alone, what must be unique and within what, who may see a given row, who may change it, and whether it is personal or regulated -->
_To be defined._

| Entity | What it is, key fields | Relates to | Unique | Visible to | Changed by |
|--------|------------------------|------------|--------|------------|------------|

## Sign-in and accounts
<!-- open: who signs in and how (own form, SSO, an outside identity provider), how long a session lasts, and which app signs people in and issues the tokens (with its issuer, the API's audience and the public-keys URL per environment when another app does); how an account is created (an administrator, an invitation, self-registration), who gives a role, who the first administrator is, how a forgotten password is reset, and what onboarding asks for and who must finish it — or "None" for each -->
_To be defined._

## Integrations and background work
<!-- open: outside systems it calls, what for, and what happens when each is down; services that call it (webhooks, sign-in callbacks) and for what; scheduled jobs, email, imports, reports; file uploads (what, how large, who may see them); caching; live updates (which screen, after which change, who sees it); analytics — or "None" for each -->
_To be defined._

## Constraints and decisions
<!-- open: where each part runs and how many instances, its URL per environment; where the data lives (the project's own PostgreSQL, the default, or an outside API with its base URL per environment, and what the user sees when it is down); and anything already fixed by the owner or their organisation, such as the ORM -->
_To be defined._
