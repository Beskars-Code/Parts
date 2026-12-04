# Architecture

## Ownership

Routes connect the shell to features. Features (`src/features/`) own UI and orchestration. Shared components (`src/components/`) own presentation. Services (`services/`) own framework-independent domain rules behind small public APIs. Features and components call service public APIs, never `convex/`, `confect/`, `better-auth`, or `src/services/*/adapters/` directly (enforced by ESLint).

Convex (`convex/`, `confect/`) owns authoritative backend state and public function registration. Root `components/` owns native Convex components; `src/components/` owns UI components. Generated files belong to the destination and are never imported from Parts.

```text
src/
  routes/                  TanStack file routes
  features/<feature>/      Feature UI and orchestration
  components/              Shared UI (theme, page-transition, shader, opt-in shadcn)
  i18n/                    Locale config, server catalogs/, route requests/, types
  pages/<page>/            Page UI below its loader-delivered I18nProvider
  services/                Frontend Effect runtime and auth adapters
convex/                    Convex config and registered functions
services/<domain>/         Framework-independent Effect services and dependency tags
confect/                   Typed backend contracts, adapters, middleware, tables
components/<component>/    Optional native Convex components
locales/<locale>/<route>/  Route-owned JSON catalogs (enforced by lint:i18n)
tests/                     Accepted cases mirroring route and source owners
docs/                      Product, architecture, service, and UI decisions
instructions/              Repeatable agent jobs
verifications/             Plain Markdown verification recipes (.verifications/ for local evidence)
```

Create a folder only when it has code. Run `bun run check` to enforce file/folder budgets, layer boundaries, i18n rules, and strict TypeScript/Effect checks.

## Backend boundaries

- **Queries** are deterministic, indexed, bounded reads. **Mutations** enforce authority and own atomic state changes. **Actions** own external I/O and call authorized data operations.
- **Identity and authority:** `SessionSource` resolves `Principal | null`; `AccessService` enforces signed-in, exact-role, and strict `permission === true` checks. Public mutations derive the owner from the caller; never accept a caller-supplied owner ID.
- **Atomic task counts:** `TodoStore` and `AccountStore` share one Convex mutation for task writes and stored account counts. Any replacement persistent store must preserve that atomicity.
- **Billing:** Stripe credentials, prices, customer ownership, and entitlements stay server-owned. The starter ships `MockBillingProviderLive` (`mode: "mock"`). Replacing it with real Stripe requires authoritative checkout, signed webhooks, and truthful `mode: "live"` plan reads together. See [services.md](services.md).

## Theme, transitions, and locale boundaries

- **Locale loading:** Route server functions (`src/i18n/requests/`) resolve `NEXT_LOCALE` and load scoped server catalogs (`src/i18n/catalogs/*.server.ts`). Client components receive `{ locale, messages }` from loader data and share the explicit UTC time zone in `src/i18n/config.ts`. Product services do not own language detection.
- **Theme and transitions:** `ThemeProvider` and `useThemeTransition` own persisted Light/Dark/System selection and typed `theme` transitions. `PageTransition` wraps `<Outlet />` for TanStack's native `defaultViewTransition: true`; keep persistent chrome and `ShaderBackground` outside `PageTransition`.

## Extending the foundation

Add an adapter only where a provider actually varies, keeping the public domain operation stable. Keep tests mirroring their route or source owner under [tests/README.md](../tests/README.md).
