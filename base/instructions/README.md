# Agent jobs

Repeatable project operations live here. Each job names its prerequisites, entry command, expected result, and recovery path.

- **First setup, dev startup, and guarded agent login:** [development.md](development.md).
- **TesterArmy Chromium E2E:** [e2e.md](e2e.md).
- **Verification recipes:** [verifications/README.md](../verifications/README.md) (local evidence in `.verifications/`).
- **Accepted tests:** [tests/README.md](../tests/README.md).
- **Replaceable services:** [docs/services.md](../docs/services.md).

When importing a Parts module, read its README, merge its package fragment and patches, connect its public entry points, regenerate destination outputs, and verify the live behavior. A copied folder alone is not an integration.

## Add a translated page

Follow the existing [index route](../src/routes/index.tsx), [English registry](../src/i18n/catalogs/en.server.ts), [request module](../src/i18n/requests/index.ts), and [type augmentation](../src/i18n/types.d.ts):

1. Create `locales/en/<route-owner>/page.json` with a distinct namespace (preserving route groups and literal `$parameter` names, for example `(app)/projects/$projectId`). Add matching files/keys for any other installed locale.
2. Import the JSON in `src/i18n/catalogs/en.server.ts` (and each installed locale's `.server.ts` registry) under the `<route-owner>` key.
3. Add `src/i18n/requests/<route-owner>.ts` exporting a GET `createServerFn` calling `loadCatalog("<route-owner>")` with a fixed scope (never accept a client-selected scope).
4. Extend `AppConfig.Messages` in `src/i18n/types.d.ts` with `& (typeof english)["<route-owner>"]` using a type-only import.
5. Call the request function in the route loader, build metadata with `createTranslator` and the shared time zone from `src/i18n/config.ts`, merge parent and page messages in `I18nProvider`, and render the page below it.
6. Run `bun run check` and verify SSR, hydration, and scoped payload boundaries with [verifications/features/localization.md](../verifications/features/localization.md).

Translate all user-facing copy, including backend-derived errors (return structured codes/keys from the backend and translate at presentation).
