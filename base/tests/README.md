# Test ownership

Tests mirror the route or source owner they protect (`tests/routes/<route>/`, `tests/convex/<concern>/`, `tests/components/<concern>/`, `tests/services/<concern>/`, `tests/tooling/`, `tests/support/<concern>/`). Preserve route groups and literal `$parameter` names (for example `tests/routes/(app)/projects/$projectId/`), and normalize flat routes (`settings.profile.tsx` -> `tests/routes/settings/profile/`). Keep unit and integration cases together under their owner (`structure/no-type-test-dirs` bans top-level `tests/unit/`, `tests/integration/`, and `tests/e2e/`).

Add or extend a test only after the user accepts that specific behavior.

## Runners

- **Vitest (`bun run test`):** runs `tests/**/*.test.{ts,tsx}` in Node ([vitest.config.ts](../vitest.config.ts)). The starter includes accepted service, structure, and init-rename cases; they do not prove browser login or deployed Convex behavior. Removing all cases and getting "No test files found" is missing coverage, not a pass (use `--passWithNoTests` only for explicit scaffold discovery checks). Adopt `plugins/testing/convex/` only when accepted backend cases need `convex-test` and edge-runtime.
- **TesterArmy (`bun run test:e2e`):** runs `tests/**/*.e2e.ts` in Chromium against a real dev session ([instructions/e2e.md](../instructions/e2e.md)).
- **Live recipes:** maintain manual/agent verification runbooks in [verifications/README.md](../verifications/README.md).
