# Working in Parts

Parts is a catalog of templates and optional modules for other repositories, not a runnable app. Read [README.md](README.md) and each selected module's README before editing or importing.

- Copy `base/` into a destination root; never create a destination app inside Parts.
- `plugins/<name>/` owns its source, package fragment, patches, and integration steps; `reference/` inside a plugin is adaptation evidence only, never copy it wholesale.
- Never copy generated files, credentials, Apollo product data, or lockfiles from another application.
- Import module dependencies and their matching patches together, then regenerate destination schemas and references.
- Run `node base/tooling/lint/structure/check.mjs --template-root` from the Parts root to verify template hygiene and structure rules; run `bun run check` inside `base/` or a destination.
- Keep verification runbooks in `verifications/` (local evidence in `.verifications/`), and keep accepted tests mirroring their owners under `tests/`.
- Report what is implemented, what is an adaptation reference, and what is still planned. Verify imported behavior in the destination before calling it complete.
