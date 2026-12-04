# Cloudflare Workers SSR deployment

Static TanStack Start SSR adapter for Cloudflare Workers (not a Pages static export). Provider builds and live Worker runtime must be verified in the destination (not run on the Parts host).

## Import

1. Copy `deployment/cloudflare/` into the destination's `deployment/cloudflare/`.
2. Merge `package.fragment.json` (`@cloudflare/vite-plugin@1.63.1`, `wrangler@4.149.0`) and `knip.fragment.json`, keeping all base entries and patches. Install with Bun and retain the destination's own lockfile.
3. Replace all `configure-parts-worker*` placeholders in `deployment/cloudflare/wrangler.json` with destination-owned Worker names (publishing rejects unchanged placeholders).

## Commands and caveats

Shared build/deploy behavior lives in [base/scripts/deployment/README.md](../../base/scripts/deployment/README.md).

```sh
bun run build:cloudflare
bun run deploy:cloudflare --target staging --env-file .env.staging
bun run deploy:cloudflare --target production --env-file .env.production
```

- Requires private CI `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- `nodejs_compat` and compatibility date > `2025-04-01` expose bindings on `process.env`. Remote bindings stay disabled during build.
- Vite flattens `CLOUDFLARE_ENV` during build and writes `.wrangler/deploy/config.json`; the wrapper deploys that generated config directly (never add `wrangler deploy --env`).
- Runtime variables upload via `wrangler deploy --secrets-file` from a mode-0600 temp file (max 100 bindings, checked before backend deploy).
- **Verify:** Run a dev provider build, confirm missing required Convex vars and unchanged placeholders fail, and verify SSR, auth, and runtime bindings on the deployed Worker.
