# Forms Lite

A simplified Google Forms clone: build a form, fill it in, review the responses.

A pnpm monorepo with a **React + Redux Toolkit (RTK Query)** client, a **GraphQL** server with an in-memory
store, and a shared, fully typed contract between them, generated from one schema.

![Forms register: three forms with their response counts and links to fill them in or review responses](docs/screenshots/home.png)

## Features

| Page           | Route                  | What it does                                                                  |
| -------------- | ---------------------- | ----------------------------------------------------------------------------- |
| Forms register | `/`                    | All forms (title, description, response count) with _View form_ / _Responses_ |
| Form builder   | `/forms/new`           | Title, description, questions of 4 types, options, reordering, save           |
| Form filler    | `/forms/:id/fill`      | Inputs per question type, validation, submit with success / error feedback    |
| Form responses | `/forms/:id/responses` | Per-question summary (counts, shares, answer lists) and one-by-one view       |

- **Builder:** text, multiple choice, checkboxes and date questions; add, rename and remove options; required
  flag; duplicate, delete and reorder questions by drag-and-drop or with the ↑ ↓ buttons. The draft survives
  navigation until it is saved or discarded.
- **Filler:** the matching input for every question type, instant validation with the same rules the server
  applies, clear success and error feedback, and no duplicate submissions even if the page is left and reopened
  while the request is in flight.
- **Responses:** a summary per question (option counts and shares, lists of text and date answers) and a
  one-by-one view where every answer is shown next to its question.
- Every page has loading, error with retry, empty and not-found states; layouts work from 320 px wide.

## Screenshots

**Form builder** — a draft with three question types, reordering controls and the save bar.

![Form builder with a text question, a multiple-choice question with three options and a checkbox question](docs/screenshots/builder.png)

**Filling in a form** — required questions are checked before anything is sent; here the multiple-choice
question was left empty.

![Form filler showing a "This question is required" error on an unanswered multiple-choice question](docs/screenshots/fill.png)

**Responses** — the per-question summary and the one-by-one view.

![Responses summary with answer lists and option counts with share bars](docs/screenshots/responses.png)

![A single response with every answer listed next to its question and a pager](docs/screenshots/response-detail.png)

**On a phone** — the register table turns into stacked cards, and forms stay readable at 390 px.

<p>
  <img src="docs/screenshots/mobile-home.png" alt="Forms register on a phone, one card per form" width="300">
  &nbsp;
  <img src="docs/screenshots/mobile-fill.png" alt="A form being filled in on a phone" width="300">
</p>

## Tech stack

| Area     | Choice                                                                                                                                  |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Client   | React 19, TypeScript, Redux Toolkit 2 with RTK Query, React Router 8, CSS Modules, Vite 8                                               |
| Server   | Node.js, graphql-yoga 6, graphql 16, in-memory repositories (`Map`)                                                                     |
| Contract | GraphQL SDL in `shared`, GraphQL Code Generator (`typescript`, `typescript-resolvers`, `typescript-operations`, `typescript-rtk-query`) |
| Quality  | Vitest 5, Testing Library with jsdom, ESLint 9 with strict typescript-eslint, Prettier                                                  |
| Monorepo | pnpm workspaces (`shared`, `server`, `client`), `concurrently` for development                                                          |

## Getting started

**Requirements:** Node.js 22.22.2+ within 22.x, 24.15.0+ within 24.x, or 26 and newer, and pnpm 10.33.0.
With Corepack installed, `corepack enable` provides the pnpm version pinned in `package.json`.

```bash
git clone https://github.com/F-Andersen/google-forms-lite.git
cd google-forms-lite
pnpm install
pnpm dev
```

`pnpm dev` regenerates the GraphQL types, then starts both apps together:

- client — http://localhost:5173 (Vite proxies `/graphql` to the API, so no CORS setup is needed);
- server — http://localhost:4000/graphql (GraphiQL opens at the same URL in a browser).

The server starts with one demo form and two responses; set `SEED=false` to start empty. Data lives in memory
and is lost when the server restarts, as the task allows.

To run only one side, use `pnpm dev:server` or `pnpm dev:client`. To try the production build:

```bash
pnpm build                                # server/dist and client/dist
pnpm start                                # the built API on http://localhost:4000/graphql
pnpm --filter @forms/client preview       # the built client on http://localhost:4173, proxying /graphql
```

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

## Project structure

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
├── client/                  @forms/client — React 19 + RTK + React Router
│   └── src/
│       ├── api/             base query, generated RTK Query endpoints, cache tags, errors
│       ├── app/             store, typed hooks, router, layout, paths
│       ├── features/
│       │   ├── forms/       home page register
│       │   ├── formBuilder/ slice + selectors + mappers + hooks + components
│       │   ├── formFiller/  slice + hooks + components
│       │   └── responses/   view-mode slice + view models + hooks + components
│       ├── pages/           route-level composition only
│       └── shared/          UI kit and small libs (format, drag-and-drop, focus)
└── docs/                    screenshots and the development guide
```

## Design decisions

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
  instead, because it loads the form anyway; repeating each question inside every answer would only inflate the
  payload.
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
  it. Other clients change the forms list and the responses, so both refetch whenever their page opens (the
  cached data shows meanwhile), and responses also on window focus.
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
- One `graphqlBaseQuery` turns every failure (network, HTTP, GraphQL `errors`, or a result without the field the
  operation asked for) into a typed `ApiError`, so every screen shows the same loading / error + retry / empty /
  not-found states, and a mutation never reports success for a malformed result.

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
  fields; a late response does not clear another form; drag handle arming; lists refreshed when their page
  opens again; a result without the operation's field fails instead of hanging or confirming.

## Known limitations

- In-memory store: no persistence, no authentication, no editing or deleting forms (not required).
- Drag-and-drop uses the native HTML5 API, which does not work with touch; on phones use the ↑ ↓ buttons.

## Development

Workflow conventions, a checklist for changing the API, the UI style guide and gotchas that are already solved
are in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
