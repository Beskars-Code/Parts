# Build and deployment commands

Plain `build` produces Vite server/client output without publishing. Optional hosting modules (`plugins/deployment-vercel/`, `plugins/deployment-cloudflare/`) add SSR adapters and explicit publishing commands. Provider builds and hosted runtime behavior must be verified in the destination.

## Build

```sh
bun run build
bun run build:vercel
bun run build:cloudflare
```

Reads `.env.local` (or `--env-file <path>`), fetches required app variables (`SITE_URL`, `BETTER_AUTH_SECRET`) from the selected Convex deployment, computes `VITE_CONVEX_URL` and `VITE_CONVEX_SITE_URL`, and runs `codegen:auth` -> `codegen:confect` -> read-only Convex codegen -> Vite with `envDir: false` and `--no-env-file` child isolation. Missing remote required variables fail before compilation; old local values never fill gaps.

## Publish an explicitly selected target

```sh
bun run deploy:vercel --target staging --env-file .env.staging
bun run deploy:cloudflare --target production --env-file .env.production
```

- **No default target:** `production` requires a Convex `prod` deployment; `staging` accepts an explicit `prod`, `dev`, or concrete `preview` deployment with its matching scoped `CONVEX_DEPLOY_KEY` (project-scoped preview tokens and auto-preview creation are unsupported).
- **Order:** validate deployment, fetched app variables, provider credentials, and config -> build -> `convex deploy --yes` -> upload provider runtime bindings/secrets and deploy artifacts.
- **Non-transactional caveat:** Convex and the hosting provider do not share a transaction. A failure after `convex deploy` can leave backend or provider settings updated; fix the prerequisite and rerun against the same explicit target.
- **Secret isolation:** Provider credentials live only in the private CI process environment, never in Convex app variables, public Vite prefixes (`VITE_`, `PUBLIC_`, `NEXT_`; `NEXT_PUBLIC_` is banned; see [instructions/development.md](../../instructions/development.md#first-setup)), command arguments, or logs. Cloudflare refuses more than 100 bindings before backend deployment.
- **Adapters:** `provider-registry.mjs` accepts only `deployment/vercel/vite.config.ts` and `deployment/cloudflare/vite.config.ts`. Follow each provider module's README for pinned dependencies, patches, and Knip fragments.
