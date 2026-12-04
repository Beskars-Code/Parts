# Auth, permissions, and agent login

Better Auth + Confect integration extracted from Apollo. Use for partial imports into existing repos (`base/` already ships this wired with email/password). WorkOS remains a separate destination adapter (not implemented here).

## Import and connect

1. Copy `confect/`, `components/`, `scripts/`, and `patches/` into the destination, merging `package.fragment.json` (never replace the destination manifest).
2. Register the Better Auth component in Convex, generate `components/betterAuth/generatedSchema.ts`, and regenerate Confect/Convex code.
3. Wire `confect/auth.ts` and register Better Auth HTTP routes in Convex. Expose `/api/auth/cloud-agent-sign-in` and `/api/auth/convex/token` through the destination's TanStack Start auth proxy (Apollo's Next.js route is not copied).
4. Replace or configure the Google login provider retained in `confect/services/auth/component.ts` for the destination's chosen providers.
5. Expose an authenticated `api.auth.whoAmI` query returning email and role (used by `agent-login.mjs` to verify its token).
6. Compose `RequireUser` before `RequirePermission`, apply `RequireAdmin` to admin functions, and enforce row/tenant ownership in the owning service. Add registered Confect/component entries to Knip.

## Contracts and caveats

- **Permissions:** Stored as a JSON string map with `input: false` (server-owned). `hasPermission(user, permission)` requires the exact value `true`; missing keys, nulls, or malformed JSON deny access. `admin` role does not imply every permission (`RequireAdmin` checks role, `RequirePermission` checks a specific key).
- **Agent login:** Dev-only sign-in path (`ENV=dev`, HTTP loopback `SITE_URL`, matching bearer `CLOUD_AGENT_AUTH_SECRET`, `dev:` `CONVEX_DEPLOY_KEY`, `CONVEX_AGENT_MODE` unset). Provisions `cloud-agent@localhost` as admin and returns a real Better Auth session; does not bypass backend permissions. `bun run agent:login` prints paths to private temp credential/browser-state files (never cookies/tokens); delete them after use.
- **Verify:** Prove admin sign-in, a real admin operation, denial of wrong/missing secrets and non-dev deployments, unauthorized-caller rejection, and permission-map checks in the destination (`verifications/`).
