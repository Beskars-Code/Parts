# Base project template

Copy `base/` into a new project root, run `bun install --no-save`, `bun run init:rename <new-package-name>`, and `bun install`, then follow [instructions/development.md](instructions/development.md) to connect a destination backend.

## Included

- Connected todo starter: TanStack Start, React, TypeScript, Convex, Confect, Effect, Better Auth (email/password), Tailwind CSS, and `use-intl` (English default).
- Owner-scoped tasks (5 free, 25 Pro; completed tasks count until deleted), visibly fake demo billing (`MockBillingProviderLive`), and a read-only admin panel requiring both `admin` role and `system:access === true`.
- Replaceable Effect services (`services/`) with Convex adapters (`confect/services/`) and injectable frontend Layers (`src/services/application/`). See [docs/services.md](docs/services.md).
- Editable shadcn-compatible theme tokens in [src/styles.css](src/styles.css), persisted Light/Dark/System picker, native TanStack page transitions, typed theme transitions, and a palette-derived `ShaderBackground`.
- Strict static checks (`bun run check`), accepted starter service tests (`bun run test`), and model-free TesterArmy E2E (`bun run test:e2e`).
- Vite forwards browser console logs and unhandled errors to the dev terminal; fail-fast strict port 3000.

## Destination setup

1. Copy `base/` (excluding lockfiles, generated files, and private env), then install without writing a starter lockfile, rename, and write the destination lockfile:
   - `bun install --no-save` (installs dependencies without writing `bun.lock` under the starter name)
   - `bun run init:rename <new-package-name>`
   - `bun install` (writes `bun.lock` with `<new-package-name>`)
2. Run `bun run codegen:auth`, then `bun run codegen:confect`, before the first Convex startup. Neither requires an existing deployment.
3. Select or create the destination's own Convex deployment (see [instructions/development.md](instructions/development.md)). Convex CLI accounts and Better Auth app users are separate identities.
4. Start with `bun run dev:cloud`, `bun run dev:anonymous`, or `bun run dev:all` (only when existing watchers are stopped).
5. Run `bun run check`, `bun run test`, and follow [verifications/features/starter.md](verifications/features/starter.md).

New sign-ups get the `user` role and no admin permission. Grant `admin` and `system:access: true` only through a trusted backend path or the dev-only [agent login](instructions/development.md#development-agent-login).

## Key commands

See `package.json` for the full script list:

- `bun run init:rename <name>`: rename `package.json` and all Effect service identifier prefixes (supports `--dry-run`).
- `bun run codegen:auth` / `bun run codegen:confect`: generate Better Auth schema and Confect contracts before first Convex startup.
- `bun run dev:all` / `bun run dev:cloud` / `bun run dev:anonymous`: generate schemas and run Convex, Confect, and Vite together.
- `bun run check`: run structure lint, i18n lint, Oxlint, ESLint, Effect diagnostics, TypeScript, and Knip.
- `bun run test` / `bun run test:e2e`: run accepted Vitest cases and the Chromium agent-login E2E.
- `bun run build`: validated Convex-sourced build (never publishes; see [scripts/deployment/README.md](scripts/deployment/README.md)).

## Key conventions

- **Theme and transitions:** Edit `:root` and `@variant dark` in [src/styles.css](src/styles.css). Keep persistent chrome and `ShaderBackground` outside `PageTransition`. Use `useThemeTransition` instead of mutating root classes directly.
- **Localization:** Put route copy in `locales/<locale>/<route-owner>/`, keep runtime imports server-only (delivered via route loaders), and follow [instructions/README.md#add-a-translated-page](instructions/README.md#add-a-translated-page). English is the default; add French via `plugins/locales/fr/` only when requested.
- **Tests and verification:** Mirror route/source owners under [tests/README.md](tests/README.md). Keep maintained recipes in [verifications/README.md](verifications/README.md) and local evidence in `.verifications/`.
- **Knip entries:** Add only real registered routes, Confect specs/impls, schemas, and components; never exempt ordinary services.
