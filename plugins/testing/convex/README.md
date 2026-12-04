# Convex test environment

Optional `convex-test` (`0.0.61`) and `@edge-runtime/vm` (`5.0.0`) setup for [base/tests/README.md](../../../base/tests/README.md). Adopt only when accepted backend cases exercise destination Convex functions or components.

## Import

1. Merge [package.fragment.json](package.fragment.json) into devDependencies and install with Bun.
2. Replace `test` in `vitest.config.ts` with disjoint `node` and `convex` projects (preserving `defineConfig` and `resolve.tsconfigPaths`):

```ts
test: {
	projects: [
		{ test: { name: "node", environment: "node", include: ["tests/**/*.test.{ts,tsx}"], exclude: ["tests/convex/**"] } },
		{ test: { name: "convex", environment: "edge-runtime", include: ["tests/convex/**/*.test.{ts,tsx}"], server: { deps: { inline: ["convex-test"] } } } },
	],
}
```

3. Place accepted backend cases under `tests/convex/<owner>/` and run `bun run test --project convex`. A mock backend test does not replace live verification in `verifications/`.
