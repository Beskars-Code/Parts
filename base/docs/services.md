# Replaceable services

Framework-independent domain logic lives in `services/`. Backend Confect handlers (`confect/services/`) and frontend adapters (`src/services/application/`) implement the external dependency tags.

## Rename the destination

Run `bun run init:rename <new-package-name>` (use `--dry-run` to preview). It updates `package.json.name` and every `parts-project/` Effect service identifier prefix under `services/`, `src/services/`, and `confect/` so `@effect/language-service`'s `deterministicKeys` check stays green. Run `bun run check` afterward.

## Core boundaries

- `services/auth/access.ts`: `SessionSource` -> `AccessServiceLive` (signed-in, exact role, strict `permission === true`).
- `services/todos/store.ts` & `service.ts`: `TodoStore` -> `TodoServiceLive` (title validation, caller ownership, plan cap).
- `services/billing/account-store.ts`, `provider.ts`, `service.ts`: `AccountStore` + `BillingProvider` -> `BillingServiceLive` (`MockBillingProviderLive` is deterministic and makes no payment calls).

Feature callers depend on `TodoService`, `BillingService`, and `AdminService`. Swap a provider or inject a mock by supplying a different Layer for the external tag (`SessionSource`, `TodoStore`, `AccountStore`, `BillingProvider`).

`AccountStore` and `TodoStore` do not provide cross-store transactions on their own; the Convex mutation supplies that atomic boundary. Any replacement persistent store must preserve atomic task and count updates.

## Frontend runtime

`ApplicationProvider` (`src/services/application/application-provider.tsx`) accepts `client`, `initialToken`, and optional `layers` (`auth`, `todos`, `billing`, `admin`, `session`).

- **Partial override:** Keep `client` and `initialToken` and override one Layer (for example `layers={{ billing }}`). Presentation overrides do not grant backend entitlements; writes through the real backend still enforce stored state.
- **Backend-free preview:** Supply all five Layers with `client={null}` and `initialToken={null}`. Keep injected Layers stable across renders and mock state scoped to the scenario. Never use a preview Layer as a silent fallback for missing live configuration.

## Provider swaps

- **WorkOS:** Replace `SessionSource` and browser/server auth adapters while preserving `Principal` and server permission checks (not implemented in this starter).
- **Real Stripe:** Replace `MockBillingProviderLive` and `BillingServiceLive`'s `mock` plan reads together so checkout, signed webhooks, entitlement sync, and `mode: "live"` plan reads agree. Treat `plugins/stripe/reference/` in Parts as adaptation evidence, not a drop-in adapter.
- **Dev agent login:** Guarded admin sign-in is owned by [instructions/development.md](../instructions/development.md#development-agent-login).
