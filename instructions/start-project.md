# Start a project from Parts

Agent workflow to initialize a new project, merge selected Parts into an existing repo, or start an already configured project.

## Invoke

```text
Follow <path-to-Parts>/instructions/start-project.md.
Start a project in <destination-path>. Ask me which Parts I need, explain
the tradeoffs, then set up and verify the choices I make. Do not publish it.
```

For an existing repo, replace line 2 with `Add the Parts I choose to this project, preserving its existing stack and work.` To start an installed project, say `Start this project's development environment using its existing selection.`

## Agent contract

- Inspect before asking; reuse already stated choices and repo facts.
- Ask concrete questions with a recommendation and reason. Never treat silence or a default as an answer.
- Settle choices before copying, installing, or creating deployments. Once answered, execute without adding a redundant approval round.
- Keep secrets out of chat, logs, and source; ask the user to configure secrets privately.
- Report adaptation references and planned modules honestly; never claim an unverified integration is complete.
- Never commit, push, publish, or deploy unless explicitly authorized.

## 1. Inspect source and destination

Read the destination's files, `package.json`, and Git state, plus [base/README.md](../base/README.md), [docs/importing.md](../docs/importing.md), and each selected module's README.

- **New project:** settle name, destination (never inside Parts), purpose, and whether to keep the todo starter or replace `/` with a specific first screen.
- **Existing project:** inspect stack and conflicts; recommend only compatible imports and never overwrite a working app.
- **Start only:** read the project's development guide, reuse its active target and running watchers, and start only missing processes.

State once what `base/` already includes (TanStack Start, React, Convex, Confect, Effect, Better Auth email/password, permissions, fake demo billing, themed shader, English `use-intl`, strict tooling, 3 accepted service tests, model-free TesterArmy E2E) so you do not ask about included features.

## 2. Grill missing choices

Ask for missing project context first (`What should this project do, what should it be called, and where should I create it?`), then batch unresolved module choices:

```markdown
## Questions
Reply like: 1a 2a 3a 4a 5a 6a 7a

1. Where should development data live?
   - a) Anonymous local Convex, no Convex account needed, recommended for a local first run.
   - b) Cloud Convex dev, requires your own account and selected development project.

2. What billing should the starting app use?
   - a) Keep the visibly fake demo billing, no real charges, recommended until payments are needed.
   - b) Integrate real Stripe in test mode, including checkout and webhook entitlement handling.

3. Which languages should the app support?
   - a) English only, already included, recommended unless French is needed.
   - b) English and French, with the French catalogs and language switcher.

4. Which application targets do you need?
   - a) Browser app only, recommended for the simplest start.
   - b) Add Tauri 2 and name the desktop/mobile platforms. Its starter shell uses the hosted app server.

5. Which hosting adapter should I prepare?
   - a) Decide later, recommended when the host is not selected.
   - b) Vercel SSR.
   - c) Cloudflare Workers SSR.

6. Should I include the cookie banner UI part?
   - a) Leave it out, recommended unless the app needs consent UI.
   - b) Include it with blank policy links and connect the app's consent/settings behavior.

7. Should I enable guarded development-agent login?
   - a) Leave it disabled; report the bundled login E2E as unrun, recommended unless agent access is wanted.
   - b) Enable it on the selected development backend and run the model-free login E2E.
```

Ask dependent follow-ups only when selected (Stripe plans, Tauri platforms/server URL, consent owner). WorkOS, OpenRouter, and shadcn are separate implementation work, not ready modules. Propose specific backend test cases before adopting [plugins/testing/convex/](../plugins/testing/convex/README.md).

When a visual direction is requested, offer [DitherCN styling](../ui/dithercn/README.md) (optional upstream reference requiring shadcn setup and source adaptation, not bundled in `base/`).

When choices settle, post a `Locked in (tell me if this is wrong)` summary (destination/name, new vs merge, first screen, dev mode, included/excluded parts, agent access, private setup, completion checks) and proceed.

## 3. Create or merge the base

For selected imports into an existing repo, keep its package manager, stack, and scripts, and skip to section 4.

For a full-base destination:

1. Copy `base/` (including dotfiles and patches; excluding lockfiles, generated files, private env, and `.verifications/`) into the destination root. Initialize Git only if absent.
2. Install without writing a starter lockfile, rename the package, and write `bun.lock` under the new package name:
   - `bun install --no-save` (installs dependencies without writing `bun.lock` under the starter name)
   - `bun run init:rename <new-package-name>`
   - `bun install` (writes `bun.lock` with `<new-package-name>`)
3. Adapt app copy in `locales/en/index/page.json` and `locales/en/__root/`, and brand tokens in `src/styles.css`.
4. Follow [base/instructions/development.md](../base/instructions/development.md): run `bun run codegen:auth` -> `bun run codegen:confect` before first Convex startup, then run the selected branch (`dev:anonymous`, `dev:cloud`, or `dev:all` with existing watchers stopped). Never silently switch branches on failure or substitute mock auth for missing secrets.
5. Enable guarded dev agent login only when selected, following [development-agent-login](../base/instructions/development.md#development-agent-login).

## 4. Add selected parts

| Selection | Action |
| --- | --- |
| Auth / permissions / agent login | Already wired in `base/`; use [plugins/auth/](../plugins/auth/README.md) only for partial imports into existing repos |
| WorkOS | Implement real session/auth adapters behind `SessionSource` (not yet in Parts) |
| Stripe | Merge [plugins/stripe/](../plugins/stripe/README.md), define catalog, register mirrors, adapt `reference/` to destination services |
| French | Follow [plugins/locales/fr/](../plugins/locales/fr/README.md); copy catalog, register `fr`, optionally add switcher + POST setter |
| Convex tests | Follow [plugins/testing/convex/](../plugins/testing/convex/README.md) only when accepted backend cases need it |
| Tauri | Follow [base/src-tauri/](../base/src-tauri/README.md); merge fragment, supply icons, keep hosted-server dependency explicit |
| Vercel / Cloudflare | Follow [deployment-vercel](../plugins/deployment-vercel/README.md) or [deployment-cloudflare](../plugins/deployment-cloudflare/README.md) |
| Cookie banner | Follow [ui/cookie-banner/](../ui/cookie-banner/README.md); keep policy links blank and wire real consent/analytics owner |
| DitherCN styling | Follow [ui/dithercn/](../ui/dithercn/README.md); configure shadcn if needed, install selected upstream items, and adapt to theme and structure rules |

Merge each module's `package.fragment.json`, `patches/`, and real Knip entries. Keep `reference/` code out of the app until adapted.

## 5. Verify and hand off

1. Run `bun run build`, `bun run check`, and `bun run test` (or the existing repo's configured commands). Do not add unrequested tests or weaken rules.
2. If guarded agent access was enabled, run `bun run test:e2e` ([base/instructions/e2e.md](../base/instructions/e2e.md)); otherwise record it as intentionally unrun.
3. Specialize `verifications/README.md`, drive the affected live recipes ([starter](../base/verifications/features/starter.md), [development-startup](../base/verifications/features/development-startup.md), [theme-and-transitions](../base/verifications/features/theme-and-transitions.md), [localization](../base/verifications/features/localization.md)), and save local evidence in `.verifications/`. Stop only processes started by this run and delete temp login files.
4. Report destination path, imported/adapted parts, check results, next command, live URL (if running), remaining private setup, and any unverified or planned gaps.
