# Development guide

Notes for working on Forms Lite: setup on a new machine, conventions, how to change the API, the UI style
guide and gotchas that are already solved. For what the project is and how to run it, see the
[README](../README.md).

## Setting up on a new machine (macOS / Linux / Windows)

```bash
git clone https://github.com/F-Andersen/google-forms-lite.git && cd google-forms-lite
git checkout develop
pnpm install               # never copy node_modules between OSes: esbuild ships per-platform binaries
pnpm check                 # lint + typecheck + tests
pnpm dev                   # http://localhost:5173 (client) + http://localhost:4000/graphql (API)
```

Line endings are normalized to LF via `.gitattributes`.

## Workflow conventions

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

## How to change the API

1. Edit the SDL in `shared/src/schema.ts` (and `shared/src/validation/*` if rules change).
2. Client operations live in `client/src/api/graphql/*.graphql`; each named operation becomes an RTK Query
   endpoint + hook (`query Forms` → `useFormsQuery`).
3. `pnpm codegen`, then fix what `pnpm typecheck` reports: resolvers in `server/src/resolvers`, logic in
   `server/src/services`, cache tags and hook re-exports in `client/src/api/formsApi.ts`.
4. Add tests: API in `server/src/app.test.ts`, UI in `client/src/pages/*.test.tsx`
   (`renderApp` from `client/src/test/renderApp.tsx`, `mockGraphql` from `client/src/test/mockGraphql.ts`).

## UI style guide (keep it consistent)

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

## Screenshots

The images in `docs/screenshots/` show the app with demo data at 1280 px (desktop) and 390 px (phone) wide,
captured at 2× pixel density. Retake them after visible UI changes so the README stays accurate.

## Gotchas already solved (don't undo)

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
- **RTK batches store notifications** (`autoBatchEnhancer`), so after a mutation settles the DOM can lag behind the
  store in tests. `settleMutations` in `client/src/test/renderApp.tsx` waits for running mutations and then
  flushes the batch.

## Ideas for later

Touch-friendly drag-and-drop (pointer events), editing/deleting forms, persistence (SQLite/Postgres behind the
existing repository classes), CSV export of responses, e2e tests (Playwright).
