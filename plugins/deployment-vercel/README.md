# Vercel SSR deployment

Static TanStack Start SSR adapter using Nitro's `vercel` preset and Node 24 functions (not a static export). Provider builds and live runtime must be verified in the destination (not run on the Parts host).

## Import

1. Copy `deployment/vercel/` and `patches/` into the destination.
2. Merge `package.fragment.json` (`nitro@3.0.260903-beta`, `vercel@59.11.7`, and the matching `nitro` patch in `patchedDependencies`) and `knip.fragment.json`, keeping all base entries and patches.
3. Install with Bun and retain the destination's own lockfile. Use Node 24 for the Vercel runtime.

**Patch caveat:** The pinned Nitro Vite plugin loads dotenv files even when Vite sets `envDir: false`. Keep the included `nitro@3.0.260903-beta.patch` so local dotenv files cannot leak into Convex-authoritative builds.

## Commands and caveats

Shared build/deploy behavior lives in [base/scripts/deployment/README.md](../../base/scripts/deployment/README.md).

```sh
bun run build:vercel
bun run deploy:vercel --target staging --env-file .env.staging
bun run deploy:vercel --target production --env-file .env.production
```

- Publishing requires private CI `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, and `VERCEL_ORG_ID` (never inferred from a linked project).
- `staging` maps to Preview; `production` maps to Production. The wrapper upserts fetched app keys via the Vercel API, then runs prebuilt deploy from `.vercel/output`. A Git/dashboard build alone does not run this runtime upsert step.
- **Verify:** Run a dev provider build, confirm `.vercel/output` has SSR + client assets and missing Convex vars fail early, and verify SSR, auth, and runtime env on the deployed app.
