# Interview

One interview for the whole product. It writes two files, `context/00-project-overview.md` and
`context/01-product-requirements.md`, plus the look in `web/context/03-design-system.md`
(Themes, Project tokens, Fonts and type roles, Shape and look and Project art). Everything else in `api/context/` and `web/context/` is
derived from them. An answer missing here is a gap on both sides.

One open question first, then probing questions until every item on the checklist below is
satisfied. **There is no question limit.** The interview ends only when the checklist is
complete, or when the developer explicitly leaves an item open.

## Before the first question

Check whether `docs/ui-ux/` exists in the root, or `web/docs/ui-ux/`. If one does, read every
file in it: P18 is satisfied by what it says. Otherwise P18 is satisfied by the standard admin
layout. Do not ask about the look unless two files disagree or the developer brings it up; then
their answer wins.

## The opening question

Ask this once, as your first message (skip it if a brief was given — read the brief instead):

> Tell me about the product, in your own words, as much as you can: what problem it solves and
> for whom, who will use it and what they do, the main screens, what happens step by step in the
> most important flow, what information it keeps, what other systems it talks to, and anything
> already decided about how it is built or where it runs. Long and messy is fine — I'll ask
> about the gaps.

## The loop

After every answer:

1. **Map** the answer onto the checklist. An item is **satisfied** only when you could write
   it down without guessing — concrete names, roles, screens, colors, numbers. A mention is
   not enough
2. **Pick the biggest gap** — the first unsatisfied item in checklist order, unless the last
   answer opened a thread worth pulling now. Items for a file the developer kept are not asked
3. **Ask one probing question** about it. One question per message
4. **Show progress** on one line above the question:
   `Overview 3/3 · Requirements 3/18`

A later answer can reopen an item — a new role, a new screen, a contradiction. Go back and
probe it until it is satisfied again.

Repeat until every item is satisfied or left open by the developer. Then go to Playback.

Ask about the same item again — as many times as it takes — while the answer stays vague.
Change the angle each time (an example, a number, an edge case, options to choose from);
never repeat the same question word for word.

An item is **left open** only when the developer says so ("don't know yet", "skip", "leave
it open"). Then it stays `_To be defined._`, and you move on. Your own sense that
you have asked enough is not a reason to stop.

## How to probe

| The answer... | Probe with |
|---------------|------------|
| Uses a vague verb — "manage", "handle", "process", "track" | "What exactly does a user do when they manage X? Walk me through one time, screen by screen." |
| Has no example | "Give me one real case, start to finish." |
| Says "users" or "admins" without detail | "Who is that person in real life, and what may they see or do that others may not?" |
| Ends in "etc." or "and so on" | "Name the rest, or tell me the list is complete." |
| Has no number where one matters | "Roughly how many — users, items on a screen, per day?" |
| Describes only the happy path | "What does the user see when it is rejected, cancelled, empty, slow, or fails?" |
| Sounds like everything is in scope | "If the first release could only ship three of these screens, which three?" |
| Describes a look in one word — "clean", "modern", "simple", "fun" | "Name one app or site that already looks the way you mean, and what about it — the colors, the type, the spacing, the corners?" |
| Says "like <product>" | "What exactly do you want from it, and what do you not want?" |
| Is "I'm not sure" | Offer two or three concrete options with their trade-off and ask which fits |
| Contradicts an earlier answer | Quote both and ask which is right |

## The checklist

### Project overview → `context/00-project-overview.md`

| # | Satisfied when you know |
|---|-------------------------|
| O1 | The project's name, the problem, and who has it |
| O2 | Every role: who they are in real life, and what they may see or do that others may not |
| O3 | The most important flow, step by step, screen by screen, including what the system does |

### Product requirements → `context/01-product-requirements.md`

| # | Satisfied when you know |
|---|-------------------------|
| P1 | What the first release delivers |
| P2 | What is out of scope |
| P3 | The modules — the business areas, such as `procurement` — each with what it is responsible for, then the domains in each, such as `purchase_orders`. One list for both sides: the names in `api/`, and the same names in `web/` — the module as a route group, each domain as a folder — or "none". Written in the Module and Domain columns of the functional requirements |
| P4 | Who may use each requirement: "Public", "All" signed-in users, or named roles such as "Admin only" or "Admin, Staff". Whether there is onboarding — or that there is none. Written in the Access column of the functional requirements |
| P5 | Every functional requirement behind the in-scope list: the module, the domain, what can be done in plain words (no route or screen name), its access, and how to tell it is done, including what the user sees when it is empty, rejected or fails |
| P6 | The business rules: limits, approvals, states and who moves them |
| P7 | Users and load: how many, peak requests, records per year — rough numbers |
| P8 | Devices, browsers and languages; desktop or phone first |
| P9 | Response-time or uptime targets, and how long data must be kept, including anything that must be hard-deleted |
| P10 | The data: every entity, confirmed by the developer; its key fields and their limits; how entities relate and whether a child can exist alone |
| P11 | For each entity: what must be unique and within what, who may see a given row, who may change it, and whether it is personal or regulated |
| P12 | Accounts: who creates them (an administrator, an invitation, self-registration), who gives a role, who the first administrator is, and how a forgotten password is reset. With onboarding: what it asks for and who must finish it |
| P13 | Whether an outside identity provider signs people in — or that there is none |
| P14 | Every outside system it calls and what happens when it is down, and every service that calls it — or that there is none |
| P15 | Work outside a request (scheduled jobs, email, imports, reports) — or that there is none |
| P16 | File uploads (what, how large, who may see them), live updates (which screen, after which change, who sees it) and analytics — each, or that there is none |
| P17 | Where each side runs and how many instances, its URL per environment, and any tool or decision already fixed by the developer or their organisation |
| P18 | The look: themes, colors, fonts, shape and art — written in `web/context/03-design-system.md`, not in `01` |

For entities and screens, propose instead of asking from a blank page: "From what you described
I see these screens: … and these entities: … What is missing, and what is not really a thing of
its own?"

**Fixed, so do not ask:** the stacks, Poetry, layers, folders, the route groups, SSE as
the way to update live, endpoints, tables, that the API issues the tokens and the web app keeps
them in `HttpOnly` cookies, and their lifetimes (15 minutes and 7 days). When a screen seems to
need a route group that is not `(auth)`, `(protected)`, `(portal)` or a module's, ask. When the developer says one of these must differ, record it
under Constraints and decisions; it then overrides the fixed rule through Project-specific
decisions on the side it belongs to.

## Playback

When the checklist is done, play back both files in one message:

- **Overview** — project, roles, main flow
- **Requirements** — in scope, out of scope, functional requirements, business rules,
  non-functional numbers, data, sign-in and accounts, integrations and background work,
  constraints and decisions
- **Modules and screens** — as derive will write them in `api/context/01-architecture.md` —
  Modules and `web/context/03-design-system.md` — Screens
- **Look** — what the developer said, written in `web/context/03-design-system.md`; for the rest,
  "From `docs/ui-ux/`: <files>", or "Standard admin layout (default). Say so if you want another look."
- **Defaults** — "Poetry and SQLAlchemy for the API. Say so if you want SQLModel instead."
- **Left open** — every item the developer chose to leave open

Write it at the length the files will have: each has a token budget of 3,000, fixed text included.

Ask: "Is this right, and is anything missing?" A correction is a new answer: map it, and probe
again if it opens a gap. Write the files only after the developer confirms.
