# Development startup and login

The Convex CLI selects a backend deployment; Better Auth owns application users. Selecting a backend does not sign anyone into the app.

## First setup

1. Install dependencies without writing a starter lockfile, rename the package (see [docs/services.md](../docs/services.md#rename-the-destination)), and write `bun.lock` under the new package name using the pinned Bun version and matching patches:
   - `bun install --no-save`
   - `bun run init:rename <new-package-name>`
   - `bun install`
2. Run `bun run codegen:auth`, then `bun run codegen:confect`, before the first Convex startup. Neither requires an existing deployment.
3. Choose one development mode:
   - **Cloud dev:** Run `bun run dev:convex` to create/select a `dev:` deployment, stop that watcher, set `SITE_URL` (`http://localhost:3000`) and `BETTER_AUTH_SECRET` on the Convex backend, then run `bun run dev:cloud`.
   - **Anonymous local:** Create `.env.local` with `SITE_URL=http://localhost:3000` and `BETTER_AUTH_SECRET=<secret>` (no Convex account needed), then run `bun run dev:anonymous`.
4. Sign up in the app for a normal user account. Keep secrets out of public Vite prefixes (`VITE_`, `PUBLIC_`, `NEXT_`; `NEXT_PUBLIC_` is banned) and evidence.

## Start a configured development session

Inspect existing watchers first; stop them before running an aggregate command, or start only the missing individual process (`dev:convex`, `dev:confect`, `dev`).

- `bun run dev:all`: validates the active `dev:`, `local:`, or `anonymous:` target, checks ports and origins, runs `codegen:auth` -> `codegen:confect`, starts Convex, waits for `/version`, seeds local targets, then starts Confect and Vite.
- `bun run dev:cloud`: pulls app variables from the selected cloud `dev:` deployment into `.env.local` and `.env.cloud.local`, then runs the aggregate.
- `bun run dev:anonymous`: preserves primary `.env.local`, seeds an owned local anonymous backend (default API port 3210, site port 3211), and restores `.env.local` on exit or failure.
- Supported flags for local/anonymous targets: `--local-backend-version <version>`, `--local-cloud-port <port>`, `--local-site-port <port>`, and `--verbose` (`-v`).
- Required app variables are defined in `scripts/environment/catalog.mjs` (`SITE_URL`, `BETTER_AUTH_SECRET`); extend that list for destination requirements.
- Stopping the aggregate kills only its owned child processes. Local seeding clears omitted `ENV` or `CLOUD_AGENT_AUTH_SECRET` so old dev-agent settings do not linger.

## Development agent login

`bun run agent:login` signs in `cloud-agent@localhost` through the dev-only guard, grants `admin` and `system:access: true`, fetches a real Convex token, and verifies identity via `whoAmI`. The admin panel stays read-only.

Configure these prerequisites intentionally:

| Location | Setting | Requirement |
| --- | --- | --- |
| Backend | `ENV` | `dev` |
| Backend | `SITE_URL` | HTTP loopback frontend origin matching `PORT` (no path/query) |
| Backend | `BETTER_AUTH_SECRET` | Private auth secret |
| Backend + agent process | `CLOUD_AGENT_AUTH_SECRET` | Matching nonempty private secret |
| Agent process | `PORT` | Frontend port (default `3000`) |
| Agent process | `CONVEX_AGENT_MODE` | Unset |

- **Local/anonymous:** `CONVEX_DEPLOYMENT` starts with `local:` or `anonymous:`; `VITE_CONVEX_URL` and `VITE_CONVEX_SITE_URL` are HTTP loopback origins; `CONVEX_DEPLOY_KEY` unset.
- **Hosted dev:** `CONVEX_DEPLOYMENT` starts with `dev:`; `VITE_CONVEX_URL` matches `https://<deployment>.convex.cloud`. The backend guard still requires `ENV=dev` and a loopback `SITE_URL` so the bypass cannot run in production.

The CLI prints the verified origin, email, role, and private temp credential/browser-state paths (never cookies or tokens). Import that state into your browser harness, exercise the admin panel, and delete the temp files afterward. Follow [verifications/features/development-startup.md](../verifications/features/development-startup.md) to record live evidence.
