# Parts

Reusable project foundation: stack, structure, strict tooling, and optional modules an agent can bring into a new or existing repository. Parts itself is a catalog, not a runnable app.

## Start here

Copy and paste this prompt into your coding agent to run the [project-start guide](instructions/start-project.md):

```text
Use https://github.com/Beskars-Code/Parts to initialize my project.
Read its README.md, AGENTS.md, and instructions/start-project.md.
Ask me for any missing project name, destination, and Parts choices.
Explain the tradeoffs and confirm my choices before changing files.
Then set up the agreed base and parts, following their READMEs, and verify
the result. Preserve existing work and the stack of an existing project.
Use a separate source checkout; do not create the app inside Parts.
If you cannot access the repo, ask me for access or a local checkout first.
Do not commit, push, publish, or deploy unless I explicitly ask.
```

## Catalog

| Part | Purpose |
| --- | --- |
| [base/](base/README.md) | TanStack Start, React, TypeScript, Convex, Confect, Effect, Better Auth todo starter, strict tooling, patches, and docs |
| [plugins/auth/](plugins/auth/README.md) | Better Auth/Confect integration, roles/permissions middleware, and guarded dev agent login |
| [plugins/stripe/](plugins/stripe/README.md) | Code-owned Stripe catalog scripts, Convex mirrors, and billing adaptation references |
| [plugins/locales/fr/](plugins/locales/fr/README.md) | Opt-in French catalog and language switcher (`en` stays default) |
| [ui/](ui/README.md) | Copyable UI parts ([cookie-banner](ui/cookie-banner/README.md)) and optional [DitherCN](ui/dithercn/README.md) styling reference |
| [base/src-tauri/](base/src-tauri/README.md) | Optional Tauri 2 hosted-app shell template and dependency fragment |
| [plugins/deployment-vercel/](plugins/deployment-vercel/README.md) | Optional Vercel SSR adapter (Nitro + Node 24) and explicit deploy wrapper |
| [plugins/deployment-cloudflare/](plugins/deployment-cloudflare/README.md) | Optional Cloudflare Workers SSR adapter and secret-bundling deploy wrapper |
| [plugins/testing/convex/](plugins/testing/convex/README.md) | Optional `convex-test` and edge-runtime Vitest project |
| [base/tests/](base/tests/README.md) | Owner-based Vitest layout and accepted starter service cases |
| [base/instructions/e2e.md](base/instructions/e2e.md) | Model-free TesterArmy Chromium E2E runner |
| [base/verifications/](base/verifications/README.md) | Plain Markdown verification runbook and feature recipes |
| [docs/importing.md](docs/importing.md) | Selection, merge, adaptation, and verification contract |
| [instructions/start-project.md](instructions/start-project.md) | Interactive agent workflow to scaffold or extend a project |
| [docs/sources.md](docs/sources.md) | Upstream provenance, adaptations, and current limits |

## Stack and boundaries

- **Included in `base/`:** Bun, TanStack Start, React 19, TypeScript, Tailwind CSS, Convex, Confect, Effect, Better Auth (email/password), `use-intl` (English default), Vitest, TesterArmy E2E, Oxlint + ESLint + Knip + structure/i18n checks, themed WebGL shader, and visibly fake demo billing.
- **Opt-in or planned:** Real Stripe billing (adaptation references in `plugins/stripe/`), WorkOS auth (planned; replace `SessionSource` and auth adapters), OpenRouter AI workflows (planned), shadcn components (opt-in, reuse `base/src/styles.css` tokens), and Tauri 2 native builds.
- **Authority:** Protected backend functions enforce identity, role, permission, and ownership on the server. Guarded development agent login creates a real admin session in dev only and never bypasses backend permissions.

## Using and maintaining Parts

1. Inspect the destination first, select only needed parts, and merge code, package fragments, and matching patches.
2. Run `bun run init:rename <new-package-name>` to rename `package.json` and Effect service identifiers together, then regenerate destination schemas and routes.
3. Verify the integrated app (`bun run check`, `bun run test`, and live flows in `verifications/README.md`) and report any unverified or planned gaps honestly.
4. Keep reusable improvements in Parts; keep product rules, credentials, lockfiles, and generated files in the destination.
