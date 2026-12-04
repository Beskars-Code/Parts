# Stripe catalog and billing references

Code-owned Stripe catalog convergence scripts, Convex mirrors, webhook reconciliation, and Apollo checkout/subscription adaptation references.

## Import

1. Copy `scripts/`, `confect/`, and `patches/` into the destination and merge `package.fragment.json`. Share one copy of `scripts/development/read-environment.mjs` and the `@confect/core` patch with the auth module.
2. Register the imported tables and internal spec/impl functions, then regenerate Confect/Convex outputs. Keep product, price, and event admin functions internal.
3. Populate `confect/services/billing/catalog.ts` with real project products and prices (it starts empty and setup/check refuse to run until populated).
4. Configure `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` on the backend (never under `VITE_`). API version is pinned in `confect/stripe/provider/apiversion.ts`.

## Commands and caveats

- `bun run stripe:check` / `stripe:setup`: check drift or converge Stripe products/prices and Convex mirrors by lookup key. Setup retires unlisted active prices on configured products, so those products must be owned exclusively by this catalog.
- `bun run stripe:webhook:check` / `stripe:webhook`: check or reconcile the `/stripe/webhook` endpoint and signing secret. Register and wire the HTTP `/stripe/webhook` route and internal sync/event functions first, and configure `VITE_CONVEX_SITE_URL` or backend `CONVEX_SITE_URL` (public URLs may be frontend-readable; secrets must never use a `VITE_` prefix).
- Test keys are required by default; pass `--allow-live` only for explicitly authorized production runs.

## Adaptation references (`reference/`)

`reference/` holds Apollo's checkout, portal, subscription sync, and webhook source for adaptation only (never copy directly). Replace Apollo user profiles, lookup keys, entitlements, and telemetry with the destination's services.

**Production caveats before shipping:** The reference code lacks idempotency keys on customer/checkout creation and does not serialize concurrent duplicate webhook deliveries. Add an authoritative retry and concurrency contract at the destination's billing boundary, and verify checkout, portal, signed/invalid webhooks, replay, and entitlements in Stripe test mode.
