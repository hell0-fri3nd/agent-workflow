# Interview

The interview writes two files, `context/00-project-overview.md` and
`context/01-product-requirements.md`, and the look sections of `context/04-design-system.md`
(Themes, Project tokens, Fonts and type roles, Shape and look, Project art). Every later context file is derived from these two, so
an answer missing here is a gap everywhere.

One open question first, then probing questions until every item on the checklist below is
satisfied. **There is no question limit.** The interview ends only when the checklist is
complete, or when the developer explicitly leaves an item open.

## Before the first question

Check whether `docs/ui-ux/` exists in the project root. If it does, read every file in it:
items P14 to P17 are satisfied by what it says. What it does not cover, or the whole look when
there is no folder, takes the standard admin layout in `derive.md`. Do not ask about P14 to P17
unless two files disagree or the developer brings up the look; then their answer wins.

## 1. The opening question

Ask this once, as your first message (skip it if a brief was given — read the brief instead):

> Tell me about the app, in your own words, as much as you can: what problem it solves
> and for whom, who will use it and what they do, the main screens, what happens step by
> step in the most important flow, what it talks to behind the scenes, how it should look
> and feel, and anything already decided about how it is built or where it runs. Long and
> messy is fine — I'll ask about the gaps.

## 2. The loop

After every answer:

1. **Map** the answer onto the checklist. An item is **satisfied** only when you could write
   it down without guessing — concrete names, roles, screens, colors, numbers. A mention is
   not enough
2. **Pick the biggest gap** — the first unsatisfied item in checklist order, unless the last
   answer opened a thread worth pulling now. Items for a file the developer kept are not asked
3. **Ask one probing question** about it. One question per message
4. **Show progress** on one line above the question:
   `Overview 3/3 · Requirements 3/17`

A later answer can reopen an item — a new role, a new screen, a contradiction. Go back and
probe it until it is satisfied again.

Repeat until every item is satisfied or left open by the developer. Then go to Playback.

Ask about the same item again — as many times as it takes — while the answer stays vague.
Change the angle each time (an example, a number, an edge case, options to choose from);
never repeat the same question word for word.

An item is **left open** only when the developer says so ("don't know yet", "skip", "leave
it open"). Then it stays `_To be defined._`, and you move on. Your own sense that
you have asked enough is not a reason to stop.

## 3. How to probe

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

For screens, propose instead of asking from a blank page: "From what you described I
see these screens: … What is missing, and what is not really a screen of its own?"

## 4. The checklist

### Project overview → `context/00-project-overview.md`

| # | Satisfied when you know |
|---|-------------------------|
| O1 | The project's name, the problem, and who has it |
| O2 | Every role: who they are in real life, and what they may see or do that others may not |
| O3 | The most important flow, step by step, screen by screen |

### Product requirements → `context/01-product-requirements.md`

| # | Satisfied when you know |
|---|-------------------------|
| P1 | What the first release delivers |
| P2 | What is out of scope |
| P3 | The modules — the business areas, such as `procurement` or `billing` — each with what it is responsible for. Then the domains in each module, such as `purchase-orders` or `suppliers`; a domain name is used once in the whole app. They fill the Module and Domain columns of the functional requirements |
| P4 | Who may use each requirement: "Public", "All" signed-in users, or named roles such as "Admin only" or "Admin, Staff". Whether there is onboarding (what it asks for, who must finish it) — or that there is none. They fill the Access column of the functional requirements |
| P5 | Every functional requirement behind the in-scope list: the module, the domain, what can be done in plain words (no route or screen name), its access, and how to tell it is done, including what the user sees when it is empty, rejected or fails |
| P6 | The business rules the screens must show or enforce: limits, approvals, states and who moves them |
| P7 | Users and devices: how many, desktop or phone first, browsers, languages |
| P8 | Response-time targets, and whether slow networks or offline matter |
| P9 | The data: every entity the screens show or change, its key fields and their limits, how entities relate, what must be unique, who may see it, who may change it, and whether any of it is personal or regulated |
| P10 | Where the data lives: the app's own PostgreSQL through Prisma (the default), or an API (whose, its base URL per environment) — and what the user sees when it is down |
| P11 | Sign-in: who signs in, how (own form, SSO, a provider), and how long a session lasts; who creates accounts, who gives a role, and how a forgotten password is reset. If the backend is an API built with `api-context`, this app is its BFF: it signs the user in, issues the 15-minute RS256 access token and the 7-day refresh token, and publishes its public keys — record the issuer, the API's audience and the keys URL per environment |
| P12 | Outside services that call the app — webhooks, sign-in callbacks — and for what; live updates, file uploads, analytics — each, or that there is none |
| P13 | Where it is hosted and how many instances, and any tool or decision already fixed by the developer or their organisation |
| P14 | Themes and color: light, dark, both, or following the system, and the default; the brand color, and every extra meaning that needs its own color (statuses, categories, charts) |
| P15 | The fonts: one or two, and each one's job |
| P16 | Shape and look: corner radius, shadows, borders, full width or a max width, and what must not be mixed in |
| P17 | The art: illustrations, photos, pixel art or none — style, size and format |

P14 to P17 are written in `04-design-system.md`, not in `01`.

The stack, folders, the route groups, data flow, security rules, UX laws and accessibility are fixed — do not
ask about them. Setup choices the developer does not raise (Node version, package manager,
type-role classes, where the component list lives) take the defaults in `derive.md`; do not
ask about those either.

The look has three sources, in this order: what the developer says, `docs/ui-ux/` if it
exists, the standard admin layout. Never invent a color or font outside them. When the
developer wants something else but is unsure what, offer two or three concrete options and
write only the one they choose.

## 5. Playback

When the checklist is done, play back both files in one message:

- **Overview** — project, roles table, main flow
- **Requirements** — in scope, out of scope, the functional requirements table, business rules, users, devices and
  targets, the data table, sign-in and accounts, integrations and background work, constraints and decisions
- **Modules and screens** — the modules with their domains, and the screens, as derive will write
  them in `02` — Modules and `04` — Screens
- **Database** — "PostgreSQL through Prisma (default). Say so if an API owns the data instead."
- **Look** — what the developer said for P14 to P17, written in `04-design-system.md`; for the rest, "From `docs/ui-ux/`: <files>", or "Standard admin layout (default). Say so if you want another look."
- **Left open** — every item the developer chose to leave open

Write the playback at the length the files will have: each context file has a token budget,
fixed text included (see `SKILL.md`, Step 6).

Ask: "Is this right, and is anything missing?" A correction is a new answer: map it, and
probe again if it opens a gap. Write the files only after the developer confirms.
