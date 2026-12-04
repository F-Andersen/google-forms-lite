# Forms Lite — Google Forms Lite clone

A simplified Google Forms: build a form, fill it in, review the responses.
pnpm monorepo with a React + Redux Toolkit client, a GraphQL server and a shared, typed contract between them.

| Page           | Route                  | What it does                                                                  |
| -------------- | ---------------------- | ----------------------------------------------------------------------------- |
| Forms register | `/`                    | All forms (title, description, response count) with _View form_ / _Responses_ |
| Form builder   | `/forms/new`           | Title, description, questions of 4 types, options, reordering, save           |
| Form filler    | `/forms/:id/fill`      | Inputs per question type, validation, submit with success / error feedback    |
| Form responses | `/forms/:id/responses` | Per-question summary (counts, shares, answer lists) and one-by-one view       |

---

## Quick start

Use Node.js 22.22.2+ within 22.x, 24.15.0+ within 24.x, or 26 and newer, with pnpm 10.33.0.
If Corepack is installed, `corepack enable` picks the pnpm version pinned in `package.json`.

```bash
pnpm install
pnpm dev
```

`pnpm dev` regenerates GraphQL types, then starts both apps concurrently:

- client — http://localhost:5173 (Vite; proxies `/graphql` to the API, so no CORS setup is needed)
- server — http://localhost:4000/graphql (GraphiQL is available at the same URL in a browser)

The server starts with one demo form and two responses; set `SEED=false` to start empty.
Data lives in memory and is lost when the server restarts — by design of the task.

### Scripts (run from the repository root)

| Script            | Description                                                            |
| ----------------- | ---------------------------------------------------------------------- |
| `pnpm dev`        | Codegen, then server (`tsx watch`) + client (Vite) together            |
| `pnpm dev:server` | API only                                                               |
| `pnpm dev:client` | Client only                                                            |
| `pnpm codegen`    | Regenerate types from the schema and the client's `.graphql` documents |
| `pnpm test`       | Vitest in every package (shared rules, API, slices, pages)             |
| `pnpm typecheck`  | `tsc` in every package                                                 |
| `pnpm lint`       | ESLint (`no-explicit-any` is an error)                                 |
| `pnpm check`      | lint + typecheck + test                                                |
| `pnpm build`      | Server bundle (`server/dist`) and client bundle (`client/dist`)        |
| `pnpm start`      | Run the built server                                                   |

### Environment variables

| Variable           | Where  | Default                      | Purpose                                                      |
| ------------------ | ------ | ---------------------------- | ------------------------------------------------------------ |
| `API_PORT`         | server | `4000`                       | API port (not `PORT`: dev tools often set it for the client) |
| `SEED`             | server | `true`                       | `false` disables the demo form                               |
| `API_PROXY_TARGET` | client | `http://localhost:$API_PORT` | Where Vite proxies `/graphql`                                |
| `VITE_GRAPHQL_URL` | client | `/graphql`                   | GraphQL endpoint used by the browser                         |

---

## Repository layout

```
.
├── codegen.ts               one schema -> three typed outputs (see below)
├── shared/                  @forms/shared — the contract
│   └── src/
│       ├── schema.ts        GraphQL SDL (single source of truth)
│       ├── generated/       base types: enums, object & input types
│       ├── constants.ts     limits, question type labels, error codes
│       └── validation/      form & answer rules used by BOTH client and server
├── server/                  @forms/server — graphql-yoga
│   └── src/
│       ├── app.ts           composition root (repositories -> services -> schema)
│       ├── resolvers/       thin resolvers + DateTime scalar
│       ├── services/        business logic (validation, mapping, ordering)
│       ├── store/           in-memory repositories (Map-based)
│       ├── generated/       typed resolver signatures
│       └── app.test.ts      API tests through yoga.fetch
└── client/                  @forms/client — React 19 + RTK + React Router
    └── src/
        ├── api/             base query, generated RTK Query endpoints, cache tags, errors
        ├── app/             store, typed hooks, router, layout, paths
        ├── features/
        │   ├── forms/       home page register
        │   ├── formBuilder/ slice + selectors + mappers + hooks + components
        │   ├── formFiller/  slice + hooks + components
        │   └── responses/   view-mode slice + view models + hooks + components
        ├── pages/           route-level composition only
        └── shared/          UI kit and small libs (format, drag-and-drop, focus)
```

---

## Decisions and why

### Shared types: schema-first + GraphQL Code Generator

The SDL lives in `shared/src/schema.ts` (a `/* GraphQL */` template literal, so the server imports it as
plain TS and codegen reads it with its code-file loader). `codegen.ts` produces:

1. `shared/src/generated/graphql.ts` — base types (`Form`, `QuestionInput`, `QuestionType` …) used by both apps;
2. `server/src/generated/resolvers.ts` — `Resolvers` typed against the shared types and the server's own
   storage records (mappers), so a resolver returning the wrong shape fails `tsc`;
3. `client/src/api/generated.ts` — operation types plus RTK Query endpoints and hooks
   (`typescript-rtk-query` plugin, as recommended by the RTK docs). Input types and enums are imported from
   `@forms/shared` (`importSchemaTypesFrom`), not declared again.

Types are never written twice; changing the schema and running `pnpm codegen` surfaces every place that
must change, on both sides.

`shared` also holds the **validation rules**. The builder and the filler run exactly the same functions the
server runs, so the user sees errors instantly, and the server still stays the authority. Server field errors
use the same keys, so both the builder and the filler map them back onto fields as a fallback, for as long as the
input is exactly what the server rejected.

### GraphQL schema

The queries and mutations from the task are all there, with a few deliberate tightenings:

- **Non-null lists and items** (`[QuestionInput!]`, `[AnswerInput!]!`, `[Response!]!`): a `null` question or
  answer means nothing, so the schema rejects it instead of every consumer checking for it.
- **Mutations return non-null** (`Form!`, `Response!`). Failures are GraphQL errors with
  `extensions.code` (`BAD_USER_INPUT`, `NOT_FOUND`) and, for validation, `extensions.fieldErrors`.
  A `null` result would carry no reason.
- **`Option { id, label }`** instead of bare strings. Answers store option **ids**, so duplicated labels or a
  future label rename never corrupt stored answers.
- **`Answer.values: [String!]!`** — one shape for every type (text → 1 value, date → `YYYY-MM-DD`,
  multiple choice → 1 option id, checkboxes → n option ids), validated per question type on the server.
- **`Answer.question`** resolves the linked question. The responses page does the join on the client
  instead, because it loads the form anyway; repeating each question inside every answer would only inflate the payload.
- **`Form.responseCount`** for the register (resolved on demand) and `createdAt` / `submittedAt`
  as a validated `DateTime` scalar.
- `form(id)` returns `null` for an unknown id (normal "not found" for a nullable lookup), while
  `responses(formId)` / `submitResponse` fail with `NOT_FOUND`, because the operation cannot happen.

### Server

graphql-yoga (small, spec-compliant, and its `fetch` API makes tests simple) with three layers:
**resolvers** only pass arguments → **services** validate, normalize (trim, drop empty answers,
order answers by question) and build records → **repositories** keep `Map`s (responses are indexed by form id,
so counting and listing per form costs one lookup). `createApp()` builds an isolated instance, so every
test gets a fresh store with predictable ids and clock.

### Client state

- **Server state** (forms list, current form, responses) lives only in the **RTK Query cache**. Cache tags are
  added on top of the generated endpoints in `api/formsApi.ts`, and mutations invalidate only when they succeed:
  creating a form refreshes the list; submitting a response refreshes that form's responses and its list row
  (`responseCount`). The single-form query holds only the definition, which never changes, so nothing refetches
  it. Responses also refetch on window focus.
- **Client state** lives in slices: `formBuilder` (the draft — survives navigation until saved or discarded),
  `formFiller` (answers being typed, reset when another form is opened) and `responsesView` (summary/individual
  mode and the current response).
- **Save and submit state lives next to the draft.** The builder tracks the pending save, and the filler tracks
  pending submissions by form ID across navigation. Fields stay disabled while their request is pending.
  The builder clears a saved draft. The filler clears answers only when the submitted form is still current.
  The outcome (confirmation or error) is stored there too, so a page reopened mid-request still shows it;
  a new visit starts without the outcome of an earlier one.
- **Components hold almost no logic.** Each feature has `model/` (slice, memoized selectors, pure mappers and view
  models), `hooks/` (connect store + API and hand the UI ready values and callbacks) and `components/` (markup).
  Pages only compose features.
- One `graphqlBaseQuery` turns every failure (network, HTTP, GraphQL `errors`) into a typed `ApiError`, so
  every screen shows the same loading / error + retry / empty / not-found states.

### Typing

TypeScript uses `strict`, `noUncheckedIndexedAccess`, and `verbatimModuleSyntax`. ESLint rejects explicit `any`
in source and generated files. During `pnpm codegen`, the ESLint rule replaces explicit `any` emitted by
the upstream templates with `unknown`. Type guards narrow parsed JSON and GraphQL error payloads.

### UI

Own design, "technical document" style: IBM Plex Sans / Condensed / Mono, square corners, separator lines
instead of cards and shadows, colour only for meaning (green success, brick-red error). Accessibility: real labels
and fieldsets, `aria-invalid` / `aria-describedby` on errors, focus moves to the first invalid field, a visible
2 px focus ring, a skip link, keyboard reordering (↑ ↓) next to drag-and-drop, and layouts that work from 320 px
without horizontal scrolling (the register table turns into stacked rows).

---

## Tests

`pnpm test` runs the suites in all three packages.

- `shared` — validation rules (dates, form definitions, answers per question type);
- `server` — the API end to end through `yoga.fetch`: create / list / get, field errors, `NOT_FOUND`,
  answer normalization and ordering, `Answer.question`, `responseCount`, seeding;
- `client` — base query error mapping, cache tags after successful and failed mutations, builder and filler
  slices with their selectors (including the question and option limits), response view models, and page-level
  tests that render the real router + store against a stubbed `fetch`: register; build → validate → save;
  fill → validate → submit → success; responses summary and paging; no second save or submission after
  reopening a page mid-request, with its outcome shown there; a fresh visit afterwards; server field errors on
  fields; a late response does not clear another form; drag handle arming.

## Known limitations

- In-memory store: no persistence, no authentication, no editing or deleting forms (not required).
- Drag-and-drop uses the native HTML5 API, which does not work with touch; on phones use the ↑ ↓ buttons.

---

## Development notes (handoff)

Everything needed to continue work on another machine or in a new AI-assistant session.

### Current state

- All features from the task are done and merged into `develop`. The main form workflow was verified
  in the browser, including at 375 px width.
- Repository: https://github.com/F-Andersen/google-forms-lite (`main` and `develop` are pushed).
- Released **v1.0.0**: `release/1.0.0` merged into `main` (tag `v1.0.0`) and back into `develop`.
- New work starts from `develop` on a `feature/*` branch.

### Setting up on a new machine (macOS / Linux / Windows)

```bash
git clone <repo-url> && cd <repo>
git checkout develop
pnpm install               # never copy node_modules between OSes: esbuild ships per-platform binaries
pnpm check                 # lint + typecheck + tests
pnpm dev                   # http://localhost:5173 (client) + http://localhost:4000/graphql (API)
```

Line endings are normalized to LF via `.gitattributes`.

### Workflow conventions

- **Git Flow:** `main` — releases only (never commit directly); `develop` — integration;
  `feature/<name>` and `bugfix/<name>` from `develop`, merged back with `git merge --no-ff`, then deleted
  locally; `release/<version>` and `hotfix/<name>` as usual. Merging into `main`, tags and releases only
  with the repository owner's approval.
- **Commits:** one logical change per commit, [Conventional Commits](https://www.conventionalcommits.org)
  (`feat(client): …`, `fix: …`, `docs: …`, `chore: …`), in English. Run `pnpm check` before committing.
  The owner is the only author: no `Co-Authored-By` trailers or "generated with" signatures in commits or PRs.
- **Code rules:** no `any` (ESLint error); no type assertions in app code — narrow `unknown` with type guards;
  business logic in `model/` (slices, selectors, pure mappers) and `hooks/`, components only render;
  pages only compose features; features talk to the API only through hooks from `client/src/api/formsApi.ts`.
- **Generated files are committed** (`shared/src/generated`, `server/src/generated`, `client/src/api/generated.ts`).
  Never edit them by hand — run `pnpm codegen` (also done by `pnpm dev`).

### How to change the API

1. Edit the SDL in `shared/src/schema.ts` (and `shared/src/validation/*` if rules change).
2. Client operations live in `client/src/api/graphql/*.graphql`; each named operation becomes an RTK Query
   endpoint + hook (`query Forms` → `useFormsQuery`).
3. `pnpm codegen`, then fix what `pnpm typecheck` reports: resolvers in `server/src/resolvers`, logic in
   `server/src/services`, cache tags and hook re-exports in `client/src/api/formsApi.ts`.
4. Add tests: API in `server/src/app.test.ts`, UI in `client/src/pages/*.test.tsx`
   (`renderApp` from `client/src/test/renderApp.tsx`, `mockGraphql` from `client/src/test/mockGraphql.ts`).

### UI style guide (keep it consistent)

"Technical document" look; tokens are in `client/src/styles/global.css`.

- Palette: ink `#16161a`, paper background `#efeee9`, panel surface `#fafaf7`, lines `#c9c8c1` / `#e2e1db`.
  Colour only for meaning, as text + border, never fills: success `#2c5a3b`, warning `#7a5a12`, error `#9c3320`.
- Fonts: IBM Plex Sans (text), IBM Plex Sans Condensed (headings, uppercase, letter-spacing ~0.05em),
  IBM Plex Mono (numbers, field labels, statuses, table headers).
- Square corners everywhere; panels = 2px dark top border + 1px dividers; no shadows, gradients, blur,
  pill badges, emoji or purple/blue palettes. Section numbers in mono ("01", "Q01").
- Buttons: primary = dark fill; secondary = dark border, inverts on hover. Key figures in one row split by
  vertical rules (`Metrics`), not cards.
- Visible 2px focus outline, keyboard operable, works from 320 px wide without horizontal scroll.
- Reuse the kit in `client/src/shared/ui` (`Button`, `TextField`, `SelectField`, `Choice`, `Panel`,
  `PageHeader`, `Metrics`, `StatusMessage`, `LoadingState` / `ErrorState` / `EmptyState`).

### Gotchas already solved (don't undo)

- **`API_PORT`, not `PORT`:** tools that set `PORT` for the front-end made the API take the client's port.
- **`server/vitest.config.ts` aliases `graphql`** to its CommonJS build. graphql@16 has dual CJS/ESM builds;
  without the alias `GraphQLError` fails `instanceof` inside Yoga and every error becomes `INTERNAL_SERVER_ERROR`
  in tests.
- **Codegen:** the `import-types` preset did not emit the namespace import, so the server output uses the `add`
  plugin (`import type * as Types from '@forms/shared'`) + `namespacedImportName`. The client output uses
  `importSchemaTypesFrom: '~@forms/shared'` instead: without it `typescript-operations` v7 redeclares input types
  and enums locally; the `~` keeps the package specifier from being resolved as a relative path.
- **Pinned versions:** TypeScript `~5.9` (typescript-eslint supports `< 6.1`, TS 7 is out of range), ESLint 9.
- The draft mapper returns the shared `MutationCreateFormArgs` type — the generated variables type also allows a
  single object instead of a list (GraphQL list coercion), which the shared validator does not accept.
- jsdom has no `scrollIntoView`; focusing the first invalid field relies on `focus()` scrolling it into view.

### Ideas for later

Touch-friendly drag-and-drop (pointer events), editing/deleting forms, persistence (SQLite/Postgres behind the
existing repository classes), CSV export of responses, e2e tests (Playwright).
