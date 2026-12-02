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

**Requirements:** Node.js ≥ 20.19 and pnpm 10 (`corepack enable` picks the version pinned in `package.json`).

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
   (`typescript-rtk-query` plugin, as recommended by the RTK docs).

Types are never written twice; changing the schema and running `pnpm codegen` surfaces every place that
must change, on both sides.

`shared` also holds the **validation rules**. The builder and the filler run exactly the same functions the
server runs, so the user sees errors instantly, and the server still stays the authority. Server field errors
use the same keys, so they map back onto fields without translation.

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
  added on top of the generated endpoints in `api/formsApi.ts`: creating a form refreshes the list; submitting a
  response refreshes that form's responses and the list's counts. Responses also refetch on window focus.
- **Client state** lives in slices: `formBuilder` (the draft — survives navigation until saved or discarded),
  `formFiller` (answers being typed, reset when another form is opened) and `responsesView` (summary/individual
  mode and the current response).
- **Components hold almost no logic.** Each feature has `model/` (slice, memoized selectors, pure mappers and view
  models), `hooks/` (connect store + API and hand the UI ready values and callbacks) and `components/` (markup).
  Pages only compose features.
- One `graphqlBaseQuery` turns every failure (network, HTTP, GraphQL `errors`) into a typed `ApiError`, so
  every screen shows the same loading / error + retry / empty / not-found states.

### Typing

`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`; ESLint `no-explicit-any` as an error. No `any`
in hand-written code, and no type assertions in application code: parsed JSON and GraphQL error payloads are
narrowed with type guards (the one cast is the JSON helper in the server's API test). The only `any` lives in
codegen output (`generated*`), which is excluded from linting.

### UI

Own design, "technical document" style: IBM Plex Sans / Condensed / Mono, square corners, separator lines
instead of cards and shadows, colour only for meaning (green success, brick-red error). Accessibility: real labels
and fieldsets, `aria-invalid` / `aria-describedby` on errors, focus moves to the first invalid field, a visible
2 px focus ring, a skip link, keyboard reordering (↑ ↓) next to drag-and-drop, and layouts that work from 320 px
without horizontal scrolling (the register table turns into stacked rows).

---

## Tests

`pnpm test` runs 45 tests:

- `shared` — validation rules (dates, form definitions, answers per question type);
- `server` — the API end to end through `yoga.fetch`: create / list / get, field errors, `NOT_FOUND`,
  answer normalization and ordering, `Answer.question`, `responseCount`, seeding;
- `client` — base query error mapping, builder and filler slices with their selectors, response view models,
  and page-level tests that render the real router + store against a stubbed `fetch`
  (register, fill → validate → submit → success, responses summary and paging).

## Known limitations

- In-memory store: no persistence, no authentication, no editing or deleting forms (not required).
- Drag-and-drop uses the native HTML5 API, which does not work with touch; on phones use the ↑ ↓ buttons.
