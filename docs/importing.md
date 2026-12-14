# Importing Parts

## 1. Select

Inspect the destination first. Read [base/README.md](../base/README.md) and each selected module's README. Use the full base for a new app, or merge only compatible owners into an existing repo without overwriting its framework or unrelated work.

## 2. Bring over

- Copy `base/` (excluding lockfiles, generated files, credentials, and `.verifications/`) into the destination root, and merge selected `plugins/<name>/` and [ui/](../ui/README.md) files into their documented paths.
- Merge `package.fragment.json` (`scripts`, dependencies, devDependencies, `patchedDependencies`) and matching `patches/` together; resolve version conflicts explicitly.
- Run `bun run init:rename <new-package-name>` to rename `package.json` and all Effect service identifier prefixes together (see [base/docs/services.md](../base/docs/services.md#rename-the-destination)).
- Keep `reference/` directories out of the destination until their product dependencies are replaced. Never copy generated code, Apollo product data, credentials, or another app's lockfile.
- Add [French](../plugins/locales/fr/README.md) or [Convex testing](../plugins/testing/convex/README.md) only when requested.
- Treat [DitherCN styling](../ui/dithercn/README.md) as an optional upstream integration reference (not bundled): when selected, follow its shadcn prerequisites, install only needed items, and adapt to theme and structure rules.

## 3. Connect and verify

1. Follow [base/instructions/development.md](../base/instructions/development.md): run `bun run codegen:auth`, then `bun run codegen:confect`, before the first Convex startup, then connect the destination's own deployment.
2. Wire chosen backend components, schemas, and public functions through shared authority middleware; never replace real auth/storage with a mock fallback.
3. Run `bun run check` and `bun run test`, resolving findings without weakening policy.
4. Specialize `verifications/README.md` and `verifications/features/` for the destination, drive the real imported flows, and store local evidence in `.verifications/`.
5. Report copied/adapted paths, provider choices, verified checks, and remaining gaps honestly. A copied directory is not a completed integration.
