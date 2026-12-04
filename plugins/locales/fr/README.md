# French locale

Opt-in French (`fr`) catalogs and language switcher for the English-default base.

## Import

1. Copy `locales/fr/` and `src/i18n/catalogs/fr.server.ts` into the destination, and translate any English catalogs added since copying the starter.
2. Update `src/i18n/config.ts` to `const locales = ["en", "fr"] as const;` (keep `en` as default).
3. Register `fr` in `src/i18n/catalogs/catalogs.server.ts` (`const catalogs: Record<Locale, typeof english> = { en: english, fr: french };`).
4. Optionally copy both `src/i18n/set-locale.ts` and `src/components/language/language-select.tsx` together and render `<LanguageSelect />` (calls a validated POST server function to set the `NEXT_LOCALE` cookie and invalidates the router).
5. Run `bun run check` (`lint:i18n` checks key parity, namespace ownership, and size budgets).

## Verify

Switch EN <-> FR, confirm translated copy, title, and `<html lang="fr">`, reload to confirm persistence, confirm unsupported cookie values fall back to `en` without hydration warnings, and confirm inactive-route catalogs stay out of homepage HTML/bundles.
