# 03 — Design System & UI/UX Guidelines

Follow this file whenever you design, build or review a page or a component. Structure is in `01-architecture.md`, and coding style is in `02-coding-rules.md`.

- The tokens in `app/globals.css` are the source of truth for color and fonts. If this file and `globals.css` disagree, fix this file.
- The project's own rules (§15) override the sections above it, except accessibility (§5).
- Laws are heuristics, not specifications. Use them to find likely problems and to explain decisions. Real user evidence wins when it disagrees with a heuristic.
- Breaking a rule on purpose? Say which rule and why in the PR description, never in a code comment (02 §10).

## 1. Workflow (every screen or component)

1. **User and goal.** Who is using it, and what task are they finishing? What is the single primary action? What do they expect from similar apps?
2. **Structure.** Apply the decision rules (§4).
3. **Every state.** Design all the states in §13.
4. **Document.** Note any intentional rule break and what it traded away.

## 2. Principles

- **shadcn/ui first.** A `custom-` component exists only where shadcn has nothing that fits, and it's built from shadcn parts where they exist.
- **lucide-react only** for icons. A status icon always sits next to a word, never alone.
- **Color is never the only cue.** Status uses shape + word, with color third.
- **One primary action per view.** Things that need the user come first, then what's happening now, then settings.
- **Nothing floats over the content** the user is reading or acting on.
- **The system absorbs complexity.** The app does the work, and the user confirms.
- **Tokens only.** No raw hex, no palette classes, no arbitrary sizes.

## 3. UX Laws

| Law | Rule |
|---|---|
| Hick's | Show the common filters and put advanced ones in a Popover. Long flows are steps, not one long form. |
| Miller's | Groups and visible options start at 5–7. Past that, group them under headings. |
| Tesler's | Prefill and use smart defaults. The user can still edit before confirming. |
| Fitts' | Primary actions are 44 px tall. Keep destructive actions away from the primary one. |
| Jakob's | The logo goes home, Esc/✕ closes, search sits at the top of lists. Keep standard shadcn behavior. |
| Serial Position | The most important nav item is first. |
| Von Restorff | Only the primary action uses solid `--primary`, at most two per view. Destructive actions never use the accent. |
| Goal Gradient / Zeigarnik | Multi-step flows show "Step X of Y". Unfinished work shows where to continue. |
| Peak-End | Success states offer the next step. Error recovery always offers an action. |
| Postel's | Trim whitespace and accept loose input. Show consistent formats (dates, times, units). |
| Gestalt | Spacing between groups is 2–3× the spacing within one. Don't nest cards in cards. |

Also: offer Undo, Cancel and Back, prevent errors before they happen, and show options instead of asking the user to remember.

## 4. Decision Rules

**Navigation**

- Primary nav has about 5–7 items. Past 7, group with dividers.
- In-page navigation uses Tabs for 3–5 views.

**Forms**

- Up to ~5 fields: one page. 6–12: one page with labeled sections. 13 or more, or fields that depend on earlier answers: multi-step with progress, keeping earlier input when going back.
- Every input has a visible label. A placeholder is not a label.
- Validate on blur or submit, then re-validate on change once a field has an error.
- Use the correct `type`, `inputMode` and `autocomplete`.
- The submit button shows a pending state and is disabled against double submit.

**Response time**

| Operation | Target | Pattern |
|---|---|---|
| Click/tap acknowledgement | < 100 ms | Pressed/active state |
| Navigation or data fetch | < 400 ms, or show a placeholder | `loading.tsx` / `<Suspense>` skeleton |
| Submit | < 1 s | Button pending + disabled, label says what's happening ("Saving…") |
| > 3 s or bulk work | n/a | Determinate progress, and cancel where possible |

Use optimistic UI only when the action almost always succeeds and can be rolled back. On failure, revert and say so. Never show success before the server confirms.

**Data display**

- Tables show 5–7 default columns. The identifying column is on the left and row actions on the right.
- Tables of 5+ columns show as cards below 1024 px.
- No horizontal page scroll, ever. Every grid declares its columns (`grid-cols-1` / `grid-cols-[minmax(0,1fr)_auto]`, never a bare `grid`), and flex children that hold long rows get `min-w-0`.

**Mobile**

- Frequent actions sit within thumb reach.
- Use full-width primary buttons, stacked forms and 16 px inputs (`text-base md:text-sm`) so iOS doesn't zoom.

## 5. Accessibility Baseline (WCAG 2.2 AA)

- **Target size:** at least 24×24 px. Touch-primary controls are 44×44 px (`min-h-11`), with at least 8 px between them.
- **Contrast:** text 4.5:1; large text, UI components and focus rings 3:1.
- **Keyboard:** everything works by keyboard, in a logical order, with a visible focus ring (`--ring`, set globally in `globals.css`). Hover behavior also happens on focus.
- **Semantic HTML before ARIA.** Every input has a label. Errors link with `aria-describedby`.
- Decorative glyphs and images are `aria-hidden` (or `alt=""`).
- Tooltips work on hover and focus, and never hold essential information.
- Respect `prefers-reduced-motion` (`motion-reduce:transition-none`).
- No drag-only interactions. Every drag has a click/tap alternative.
- Live updates don't announce every tick, only changes that matter.

## 6. Color

Values live in `app/globals.css`. Read it when you need one.

**Themes**
<!-- open: which themes ship (light, dark, both, follows the system) and which is the default -->
_To be defined._

| Token | Use |
|---|---|
| `--background` / `--foreground` | page ground / text |
| `--card`, `--popover` | surfaces, the active row |
| `--muted`, `--accent` | hover and pressed ground |
| `--muted-foreground` | secondary text |
| `--border` | dividers |
| `--primary` / `--primary-foreground` | primary action and active item / text on it |
| `--ring` | focus ring |
| `--destructive` | destructive actions, errors |

**Project tokens**
<!-- open: the brand color behind --primary, and one row per extra token (status, category, chart) — its name and what it means -->
_To be defined._

- Add a token in `globals.css` (`:root` + `@theme inline`, and every theme block) before you use a new color. Check its contrast in every theme when you add it.
- `--warning`, `--success` and `--info` are added on first use, not before.
- Components use semantic classes only (`bg-primary`, `text-muted-foreground`).

## 7. Typography

Fonts are loaded once with `next/font` in `app/layout.tsx`.

**Fonts and type roles**
<!-- open: one row per font — its name, its class (font-sans, font-display, font-mono) and what it is for; then one row per role (page title, section title, item name, body, muted line) with its classes -->
_To be defined._

| Font | Class | Use |
|---|---|---|

| Role | Classes |
|---|---|

- Body text is `text-sm`; inputs are `text-base md:text-sm`.
- Sizes are Tailwind steps only. No arbitrary sizes.
- A display font is for short labels. Never set a sentence or a paragraph in it.
- Numbers that change or line up use `tabular-nums`.

## 8. Space, Shape, Motion

| Concern | Rule |
|---|---|
| Space scale | 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 px |
| Grouping | within a group 8–16, between groups 24–32 |
| Control height | 44 default (`min-h-11`), 36 compact (hit area still ≥ 24) |
| Page gutters | `px-4 md:px-8` |
| Motion | 160–240 ms, on transform / opacity / color only, with `motion-reduce:` respected |
| Sliding | Anything that slides — a sheet, drawer, sidebar, collapsible, carousel, toast — always moves with a smooth transition or animation (`transition-transform duration-200 ease-out`, or the shadcn component's own animation). It never jumps into place |

**Shape and look**
<!-- open: corner radius, shadows and borders, page width (full or a max width), and the overall look — and anything that must not be mixed in -->
_To be defined._

**App layout**
<!-- open: the shell of each kind of screen — sign-in, the signed-in app (navigation, header, content), dashboard, list, detail, form — and how it changes on a phone -->
_To be defined._

**Screens**
<!-- open: one row per screen, derived from the domains in Modules, the functional requirements (Requirement, Access), Users and roles, and the Main flow — its route, who reaches it ("public" when no sign-in is needed), and the single primary action on it. A domain's screen starts with the domain, never the module: /purchase-orders. Onboarding only when a requirement has it -->
_To be defined._

| Route | Who | Primary action |
|-------|-----|----------------|

## 9. Icons: lucide-react

- 2 px stroke, 18 px in controls and 15 px in small buttons. Import by name.
- One icon per meaning. Icon-only buttons need an `aria-label` and a tooltip.

## 10. Art and Assets

- Anything the user clicks or reads is HTML, never part of an image.
- No words in images. Names, statuses and labels are HTML, so they stay readable, translatable and accessible.
- Raster art is PNG or WebP, shown with `<Image />`. SVG is only for real vector shapes, never a traced bitmap.
- An image that carries meaning has `alt` text saying what it shows. A decorative one has `alt=""`.
- Nothing blinks. Anything that moves, blinks or scrolls for more than 5 s needs a pause control (WCAG 2.2.2).
- An animation that loops stops on its first frame under `prefers-reduced-motion`.

**Project art**
<!-- open: the art style (illustrations, photos, pixel art, none), where the files live under public/, their sizes and formats, and any rules of their own -->
_To be defined._

## 11. Components

- **Where they live:** a component starts in its domain's `_components/` folder. When another domain in the same module needs it, move it to the module's `_components/`; when another module needs it, to `components/custom/` (01 §4). shadcn primitives live in `components/ui/` and aren't hand-edited.
- **Naming:** anything that isn't a shadcn primitive is `custom-<name>.tsx`, exporting `Custom<Name>`.
- **Same thing, same component.** Before you write a new one, check whether one already does the job.

**Component inventory**
<!-- open: where the list of shared components and what each does is kept (for example docs/components.md), or the list itself -->
_To be defined._

## 12. Feedback & Confirmation

The cost of being wrong decides the pattern. Reversible actions run at once and offer Undo. Anything that can't be undone asks first.

| Action | Before | After |
|---|---|---|
| Reversible (save, toggle, dismiss) | Nothing | Toast, with Undo where it makes sense |
| Can't be undone, or affects something outside the app | AlertDialog naming the object | Toast after the server confirms |
| Work the system proposes on the user's behalf | A preview of what it will do and why, then the user approves or rejects | Toast, and the item's status updates |

- **Toasts (sonner):** success and info close after ~5 s, and errors stay until dismissed. At most 3 visible. The title names what happened, and the description gives the next step.
- **AlertDialog copy:** the title names the object. The body says what happens. The confirm button repeats the verb. Initial focus goes on Cancel.

## 13. States (design all of them)

| State | Rule |
|---|---|
| Default / hover / focus / active | Visible focus ring. Pressed state within 100 ms. |
| Disabled | Faded, still visible, with the reason nearby. Don't hide an unavailable control. |
| Loading | Skeletons keep the page's shape. Buttons keep their width and change the label ("Saving…"). |
| Long work (> 3 s) | Progress, and cancel where possible. |
| Empty | Icon, one-line title, a hint for how to fill it, one action. |
| No results | The same, with Clear filters. |
| Error | Plain cause + fix + action. Field errors sit under the field. |
| Partial | Show what loaded and mark what failed. One failed part ≠ the whole page failing. |
| Success | A clear end state, with the next step ready. |
| Long text | Truncate with a tooltip, or wrap. Never break the layout. |
| Slow / offline | Show the last-updated time. Disable actions that can't work, with a reason. |

## 14. Copy

- Titles name the thing.
- The line under a title reports state ("3 invoices waiting for approval. Last synced 2 minutes ago."), never a description of the page.
- Buttons are verb + object, naming the outcome: "Approve invoice", "Export report".
- Plain words. No internal names or jargon. Errors say what to do.

## 15. Project UI/UX Rules
<!-- open: rules from docs/ui-ux/ that add to or replace the sections above, one line each with a link to the file that has the detail — or "None: standard admin layout" -->
_To be defined._
