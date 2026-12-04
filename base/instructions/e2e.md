# TesterArmy E2E

The base ships [TesterArmy e2e](https://github.com/tester-army/e2e) with a Chromium target (`e2e.config.ts`) and one deterministic `agent-login` case (`tests/routes/index/agent-login.e2e.ts`) using exact locators and no model configuration.

## Run

1. Requires Node 24.8+ (or Node 22.22.3+) on `PATH` in the same environment as the running app (WSL on Windows).
2. Intentionally enable [development agent login](development.md#development-agent-login) on a development backend.
3. Start the app (`bun run dev:cloud`, `bun run dev:anonymous`, or `bun run dev:all`). The E2E runner attaches to the running app; it does not start servers.
4. Run `bun run test:e2e`. Chromium downloads automatically on first run if absent.

## Extending and evidence

- Add user-accepted browser cases under their route or source owner as `*.e2e.ts`. Reuse `authenticateAgent(browser)` from `tests/support/auth/agent-login.ts` (it invokes `agent:login`, imports cookies, and cleans up temp session files).
- Reports write to ignored `.verifications/e2e/` (trace/video/cache off). Treat reports as private local evidence; never publish session files, cookies, tokens, or unreviewed screenshots.
- A broken server, rejected guard, or failed browser session must fail the run; never replace the flow with a mock. Record live results following [verifications/README.md](../verifications/README.md).
