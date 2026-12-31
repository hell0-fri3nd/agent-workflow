# Interview

The interview writes two files: `context/00-project-overview.md` and
`context/01-product-requirements.md`. Every later context file is derived from these two, so
an answer missing here is a gap everywhere.

One open question first, then probing questions until every item on the checklist below is
satisfied. **There is no question limit.** The interview ends only when the checklist is
complete, or when the developer explicitly leaves an item open.

## 1. The opening question

Ask this once, as your first message (skip it if a brief was given — read the brief instead):

> Tell me about the project, in your own words, as much as you can: what problem it solves
> and for whom, who will use it and what they do, the main things it keeps track of, what
> happens step by step in the most important flow, and anything already decided about how
> it is built or where it runs. Long and messy is fine — I'll ask about the gaps.

## 2. The loop

After every answer:

1. **Map** the answer onto the checklist. An item is **satisfied** only when you could write
   it down without guessing — concrete names, roles, states, numbers. A mention is not enough
2. **Pick the biggest gap** — the first unsatisfied item in checklist order, unless the last
   answer opened a thread worth pulling now. Items for a file the developer kept are not asked
3. **Ask one probing question** about it. One question per message
4. **Show progress** on one line above the question:
   `Overview 3/3 · Requirements 3/13`

A later answer can reopen an item — a new role, a new rule, a contradiction. Go back and probe
it until it is satisfied again.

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
| Uses a vague verb — "manage", "handle", "process", "track" | "What exactly does a user do when they manage X? Walk me through one time." |
| Has no example | "Give me one real case, start to finish." |
| Says "users" or "admins" without detail | "Who is that person in real life, and what may they do that others may not?" |
| Ends in "etc." or "and so on" | "Name the rest, or tell me the list is complete." |
| Has no number where one matters | "Roughly how many — per day, in total, at peak?" |
| Describes only the happy path | "What happens when it is rejected, cancelled, late, or duplicated?" |
| Sounds like everything is in scope | "If the first release could only ship three of these, which three?" |
| Is "I'm not sure" | Offer two or three concrete options with their trade-off and ask which fits |
| Contradicts an earlier answer | Quote both and ask which is right |

For the data (P8), propose instead of asking from a blank page: "From what you described I
see these entities: … What is missing, and what is not really a thing of its own?"

## 4. The checklist

### Project overview → `context/00-project-overview.md`

| # | Satisfied when you know |
|---|-------------------------|
| O1 | The project's name, the problem, and who has it |
| O2 | Every role: who they are in real life, and what they may do that others may not |
| O3 | The most important flow, step by step |

### Product requirements → `context/01-product-requirements.md`

| # | Satisfied when you know |
|---|-------------------------|
| P1 | What the first release delivers |
| P2 | What is out of scope |
| P3 | The modules — the business areas, such as `procurement` or `billing` — each with the domains inside it and what it is responsible for. They fill the Module and Domain columns of the functional requirements |
| P4 | Every functional requirement behind the in-scope list: the module, the domain, what can be done in plain words, who may use it (Access: "Public", "All" signed-in users, or named roles such as "Admin only" or "Admin, Staff"), and how to tell it is done, including when it is rejected or invalid |
| P5 | The business rules: limits, approvals, states and who moves them |
| P6 | Load and data: users, peak requests, records per year — rough numbers |
| P7 | Response-time or uptime targets, and how long data must be kept, including anything that must be hard-deleted |
| P8 | The data: every entity, confirmed by the developer; how entities relate and whether a child can exist alone; the money, quantities and dates a rule depends on |
| P9 | For each entity: what must be unique and within what, and who may see a given row — everyone, its owner, a team, an organisation |
| P10 | Every outside system it calls, what for, and what happens when it is down — or that there is none |
| P11 | Work outside a request (scheduled jobs, email, imports, reports), file storage (what, how large, who may see it), and caching or live updates — or that there is none |
| P12 | Where it runs and how many instances, and any tool or decision already fixed by the developer or their organisation |
| P13 | Sign-in: the BFF that signs people in, with its issuer, the API's audience and the public-keys URL per environment |

This API has no screens of its own. Do not ask about screens or the look.

The stack, Poetry and the layers are fixed — do not ask about them. Setup choices the developer does not
raise (Python version, local database, ORM) take the defaults in `derive.md`; do not ask
about those either. The ORM is SQLAlchemy unless the developer chooses SQLModel; the playback
shows it so they can change it.

## 5. Playback

When the checklist is done, play back both files in one message:

- **Overview** — project, roles table, main flow
- **Requirements** — in scope, out of scope, the functional requirements table, business rules, non-functional numbers,
  data, sign-in and accounts, integrations and background work, constraints and decisions
- **Modules** — the modules with their domains, as derive will write them in `02` — Modules
- **ORM** — "SQLAlchemy (default). Say so if you want SQLModel instead." A choice of SQLModel is
  written under Constraints and decisions
- **Left open** — every item the developer chose to leave open

Write the playback at the length the files will have: each context file has a token budget,
fixed text included (see `SKILL.md`, Step 6).

Ask: "Is this right, and is anything missing?" A correction is a new answer: map it, and
probe again if it opens a gap. Write the files only after the developer confirms.
