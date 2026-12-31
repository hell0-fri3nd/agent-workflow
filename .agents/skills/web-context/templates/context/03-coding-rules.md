# 03 — Coding Rules

How code is written. Structure and data flow are in `02-architecture.md`, and UI is in `04-design-system.md`.

ESLint runs only the Next.js presets, so **most rules here aren't checked for you**.

## 1. Functions and Exports

Every function is an arrow function assigned to a `const`: components, handlers, hooks, actions, helpers. No `function` declarations and no `React.FC`. shadcn files in `components/ui/` stay as generated.

```tsx
type CustomStatCardProps = {
  label: string;
  value?: number;
};

const CustomStatCard = ({ label, value }: CustomStatCardProps) => (
  <Card>
    <CardTitle>{label}</CardTitle>
    <CardContent>{value?.toFixed(1) ?? '—'}</CardContent>
  </Card>
);

export default CustomStatCard;
```

- Components and Next.js files (`page`, `layout`, `loading`, `error`, `not-found`, `proxy`) use `export default`, one component per file.
- `route.ts` is the exception: only named exports, one per HTTP method (`GET`, `POST`).
- Next.js config exports are named, next to the default export: `metadata`, `generateMetadata`, `generateStaticParams`.
- Everything else (`data/`, `actions/`, `lib/`, `types/`, `stores/`) uses named exports.

## 2. Naming

| Thing | Rule | Example |
|---|---|---|
| Files and folders | kebab-case | `note-filters.ts` |
| Our own component | `custom-<name>.tsx` → `Custom<Name>` | `custom-status-badge.tsx` → `CustomStatusBadge` |
| Props type | `<Component>Props` | `CustomStatusBadgeProps` |
| Hook | `use<Name>` | `useNow` |
| Event handler | `handle<Event>`; as a prop, `on<Event>` | `handleSelect`, `onSelect` |
| Server Action | camelCase verb | `createNote` |
| DAL object | `<domain>Data` with verb keys | `purchaseOrderData.list(filters)` |
| zod schema and its type | `<name>Schema` → PascalCase | `noteSchema` → `Note` |
| zustand hook | `use<Name>Store` | `useUiStore` |
| Constant | UPPER_SNAKE_CASE | `MAX_UPLOAD_MB` |
| Boolean | `is` / `has` / `can` / `should` | `isLoading` |
| Image or art file | kebab-case, named for what it shows | `empty-inbox.png` |

## 3. TypeScript

- **All code is TypeScript**: `.ts`, or `.tsx` when it has JSX. No `.js` or `.jsx` files. Only config files a tool generates as `.mjs` stay that way.
- `strict: true` stays on in `tsconfig.json`. No `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`: fix the type.
- Props, and the parameters and return types of exported functions in `data/`, `actions/` and `lib/`, are typed explicitly. Everything else is inferred.
- Data from outside (an API, a form, the URL) gets its type from its zod schema with `z.infer`, never a second hand-written type.
- `type`, not `interface`. `as const` objects or `z.enum`, not `enum`.
- No `any`, no `!`, no `as SomeType` casts. Use `unknown` + zod, `satisfies`, or a guard.
- **zod is the only validator.** No hand-written checks. A live checklist (e.g. password rules) reuses the form's schemas.
- Guard clauses with an early `return`, not nested `if`s or nested ternaries.
- A typed map (`as const satisfies Record<Status, Variant>`), not a `switch` from status to label.
- Discriminated unions for results, not boolean flags.
- `async` / `await`, with `try` / `catch` at the boundary. `redirect()` and `notFound()` work by throwing: call them outside the `try`, or the `catch` swallows them.
- `cn('a', isOn && 'b')` for conditional classes.
- Don't be clever. If a one-liner needs a second read, split it.

### zod schemas

One file per domain: `types/<module>/<domain>.ts`.

| Schema | Name | Used by |
|---|---|---|
| What a screen receives | `noteSchema` → `Note` | `data/`: the shape it returns, and the parser for an API's response |
| Input to create / change | `createNoteSchema`, `updateNoteSchema` | the form and its Server Action |
| Filters in the URL | `noteFiltersSchema` → `NoteFilters` | the page, to parse `searchParams` |

- **Separate schemas for reading and writing.** An input schema never holds a server-owned field: `id`, audit fields, owner, role, or a status only the backend may set.
- **One schema per input, used twice:** by the form in the browser and again by the action on the server.
- **Field names match the Prisma model's, or the API's.** Another shape for a screen is mapped in `data/`, after parsing.
- **A failed parse of an API response is an error,** not a warning: log it on the server and show the error state. Never fall back to the raw response.
- **Every string has a maximum, and every list and number has limits,** the same as the database's or the API's. Messages tell the user what to do, in plain words.
- Ids are UUID strings, never built in the browser. Date and time is an ISO 8601 string in UTC, formatted only when displayed; a date only is `YYYY-MM-DD`, never through `new Date()`. Money is a decimal string with a currency code, never a float. A status is one `z.enum([...])`, reused everywhere. `.nullable()` when the value can be `null`, `.optional()` when the key can be missing, not both by habit.

## 4. State

| State | Lives in |
|---|---|
| Can be computed from props or state | Nowhere. Compute it during render, never in `useState` |
| Data from the server | Server Components, through `data/`. Never copied into zustand |
| Search, filters, sorting, page, active tab | The URL search params, so links and the back button work |
| UI state shared across components: panels, multi-step drafts | A zustand store in `stores/` |
| UI state of one component | `useState` |
| Rarely changes: theme, locale | React Context. Never for values that update often |

- Select one field from a store, never the whole store: `useUiStore((s) => s.isSidebarOpen)`.
- To reset a component when a prop changes, give it a `key`.
- A client query library (TanStack Query, SWR) only when it is in the stack table of `02-architecture.md`.

## 5. Hooks and Effects

- No `useEffect` to fetch data, derive a value or sync state with a prop.
- `useEffect` only inside a custom hook that connects to something outside React (WebSocket, `ResizeObserver`, timer, third-party widget), always with a cleanup function.
- What a user action causes (submit, toast, analytics) runs in its event handler, not in an effect.
- `useMemo` / `useCallback` only for a bottleneck the profiler shows.
- No `useLayoutEffect` in shared components. Solve layout with CSS: grid, flexbox, `:has()`, container queries.

## 6. The Next.js Way

| Need | Use | Not |
|---|---|---|
| Navigation | `<Link>`, `redirect()`, `next/navigation` | `window.location`, `next/router` |
| Images | `<Image />` with `width` and `height`, or `fill` and `sizes` | `<img>` |
| Fonts, titles | `next/font`, `metadata` | `<link>`, `<title>` in JSX |
| Reads | Server Component + `data/` | `useEffect` + `fetch` |
| Writes | Server Action, then refresh what changed (below) | a route handler and client `fetch` |
| Heavy browser-only library (editor, chart, canvas) | `next/dynamic` with `{ ssr: false }`, called in a Client Component | a static import |

- `params` and `searchParams` are Promises: `await` them, then parse with zod. Type them with the global `PageProps` and `LayoutProps`, which need no import:

```tsx
const NotePage = async ({ params }: PageProps<'/notes/[id]'>) => {
  const { id } = noteParamsSchema.parse(await params);
  const note = await noteData.get(id);

  return <CustomNoteDetail note={note} />;
};

export default NotePage;
```

- After a write, `revalidatePath` when one route shows the data. `updateTag` when the data is cached under a tag (`cacheTag`) that several routes read; it works only in Server Actions.
- Server Components by default. `'use client'` goes on the smallest leaf that needs it.
- Pass Server Components into a Client Component as `children` or slots; don't turn the whole tree into client code.
- Independent reads run together with `Promise.all` or in separate `<Suspense>` boundaries, never one `await` after another.
- A slow section gets its own `<Suspense>` with a skeleton. One `loading.tsx` must not hold back the whole route.

## 7. Server Code

The full rules are in `06-security.md`. While writing code:

- `import 'server-only'` tops every module we write that reaches the database, a backend or a secret.
- Server Action arguments, route params and search params are `unknown` until a zod schema parses them on the server.
- Permission checks and queries live in `data/`, never in a page or layout.
- No token or key in `localStorage`, `sessionStorage`, a store or props.

## 8. Components

- Write a `custom-` component only where shadcn has nothing that fits, and build it from shadcn parts.
- One job per component. Past ~150 lines, or doing two things, it gets split: logic into a hook, UI into smaller components.
- Props pass through at most two layers that don't use them. Beyond that, compose with `children`.
- Components, hooks and helpers stay in their domain's folder until another domain needs them: then the module's folder, or `components/custom/` and `lib/` when another module needs them.
- List keys are stable ids, never the array index.

## 9. Imports

- `@/` for global folders, relative paths inside the same module. Use `import type` for types.
- Order: React/Next → third-party → `@/` → relative, with a blank line between groups.

## 10. Comments

**No comments at all.** The code itself is the comment: no `//`, `/* */`, `{/* */}` or JSDoc, no TODOs and no commented-out code.

- Code that needs explaining gets renamed, extracted or split until it doesn't.
- A reason the code can't show goes in the commit message or the PR description.
- Generated files stay as generated.

## 11. Before You Finish

The checks are `npm run lint` and `npx next typegen && npx tsc --noEmit`, and both must pass
before the change is done. `next typegen` generates `PageProps` and `LayoutProps`. Don't run them until you're told to (see `AGENTS.md`): list them as the checks
to run, and stop.
