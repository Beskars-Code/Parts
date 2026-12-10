# Project instructions

Use Bun and the scripts in `package.json`. Keep the real auth, permission, and Effect service boundaries when replacing the starter todo app.

## Read first

- [docs/architecture.md](docs/architecture.md): ownership boundaries and backend/frontend contracts.
- [docs/design.md](docs/design.md): product UI and UX rules.
- [docs/services.md](docs/services.md): replaceable Effect services and provider swaps.
- [instructions/README.md](instructions/README.md): repeatable agent jobs.
- [instructions/development.md](instructions/development.md): first setup, dev startup, and guarded agent login.
- [instructions/e2e.md](instructions/e2e.md): TesterArmy Chromium E2E runner.
- [verifications/README.md](verifications/README.md): plain Markdown verification recipes.
- [tests/README.md](tests/README.md): owner-based test placement.

## Judgment calls

- Run `bun run check` (structure, i18n, Oxlint, ESLint, Effect diagnostics, TypeScript, Knip) and fix findings without weakening rules.
- Keep domain rules in their owning service under `services/`. Public backend functions enforce identity, role, permission, and ownership; UI guards are feedback only.
- Use `src/styles.css` semantic theme tokens and `useThemeTransition` for Light/Dark/System choices. Keep persistent chrome and `ShaderBackground` outside `PageTransition`.
- Translate all user-facing copy, including backend-derived errors (return structured codes or keys from the backend and translate in the UI; review imported data/helper output at presentation boundaries). Keep the shared formatting time zone in `src/i18n/config.ts`.
- No new tests without user acceptance; existing tests may be run. Removing the starter cases and getting "No test files found" is missing coverage, not a pass.
- Inspect running frontend and Convex terminals before launching duplicate watchers. Vite forwards browser console logs and unhandled errors to the dev terminal; inspect them during verification.
- Run `bun run check`, `bun run test`, and `bun run test:e2e` (against a real dev session, never a mock), and follow `verifications/README.md` for affected live flows.
- Do not commit, push, or publish unless authorized by the user.
