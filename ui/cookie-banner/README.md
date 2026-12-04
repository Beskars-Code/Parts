# Cookie banner

React cookie banner adapted from Apollo Predictions (floating bottom panel, equal Reject all / Accept all actions, Manage cookies, semantic theme tokens with CSS fallbacks, zero framework/analytics dependencies).

## Copy and wire

1. Copy `cookie-banner.tsx` and `cookie-banner.css` into the destination (for example `src/components/cookie-banner/`).
2. Copy `locales/en/__root/cookie-banner.json`, import and merge it into `english.__root` in `src/i18n/catalogs/en.server.ts`, and pass `useTranslations("cookieBanner")` labels to `CookieBanner`.
3. Mount once in the persistent shell outside `PageTransition`, only while consent is unsettled.

## Integration caveats

- `privacyPolicyHref` defaults to `""` (renders inactive text, never an empty link or invented policy page). Supply a real URL only when the destination has one.
- The destination owns persistence, settings UI, failure recovery, and analytics gating. Rendering this component does not block tracking; keep analytics off until consent is granted and never wire no-op handlers to visible actions.
- **Verify:** Check 390px and desktop layout, 44px targets, keyboard focus, light/dark tokens, reduced motion, disabled state, blank vs real privacy link, and real persistence/analytics gating.
