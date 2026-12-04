import { symlinkSync } from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import lintStructure from "../../tooling/lint/structure/scan.mjs";
import { createTempFixtureScope } from "../support/temp-fixture";

const fixtures = createTempFixtureScope("parts-structure-");
const forbiddenEnv = `${["NEXT", "PUBLIC"].join("_")}_API_URL`;

afterEach(() => {
	fixtures.cleanup();
});

describe("lintStructure", () => {
	it("passes on a clean project layout including route-owned tests and ordinary JS/TS strings or CSS", () => {
		const root = fixtures.createProject();
		fixtures.writeFixture(root, "src/features/billing/plan.ts", `// Never read process.env.${forbiddenEnv}\nexport const label = "${forbiddenEnv}";\n`);
		fixtures.writeFixture(root, "src/styles/banner.css", `.banner::after { content: "${forbiddenEnv}"; }\n`);
		fixtures.writeFixture(root, ".env.example", `# ${forbiddenEnv} is forbidden\nVITE_SITE_URL=http://localhost:3000\n`);
		fixtures.writeFixture(root, "tests/routes/tools/tests/unit/page.test.ts", "export const ok = true;\n");
		fixtures.writeFixture(root, "verifications/features/billing.md", "# Billing\n");
		expect(lintStructure(root)).toEqual([]);
	});

	it("rejects docs/verification.md (including symlinks), top-level type test dirs, dump names, and forbidden env/JSON keys", () => {
		const root = fixtures.createProject();
		const target = fixtures.writeFixture(root, "verifications/readme.md", "# Real recipe\n");
		fixtures.writeFixture(root, "docs/keep.md", "# Keep\n");
		symlinkSync(target, path.join(root, "docs", "verification.md"));
		fixtures.writeFixture(root, "tests/unit/sample.test.ts", "export const ok = true;\n");
		fixtures.writeFixture(root, "src/utils.ts", "export const value = 1;\n");
		fixtures.writeFixture(root, "src/helpers/format.ts", "export const value = 1;\n");
		fixtures.writeFixture(root, ".env.local", `${forbiddenEnv}=https://example.com\n`);
		fixtures.writeFixture(root, ".envrc", `export ${["NEXT", "PUBLIC"].join("_")}_foo=https://example.com\n`);
		fixtures.writeFixture(root, "wrangler.json", `{"vars": {"${forbiddenEnv}": "https://example.com"}}\n`);

		const diagnostics = lintStructure(root);
		expect(diagnostics.some((line) => line.includes("structure/no-docs-verification"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/no-type-test-dirs"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/no-dump-names") && line.includes("utils.ts"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/no-dump-names") && line.includes("helpers"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/no-next-public-env") && line.includes(".env.local"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/no-next-public-env") && line.includes(".envrc"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/no-next-public-env") && line.includes("wrangler.json"))).toBe(true);
	});

	it("runs template hygiene only when templateRoot is explicitly enabled and bans generated dirs, *.gen.ts, and src-tauri/gen", () => {
		const root = fixtures.createProject();
		fixtures.writeFixture(root, "base/package.json", JSON.stringify({ name: "parts-project" }));
		fixtures.writeFixture(root, "docs/design.md", "# Duplicate\n");
		fixtures.writeFixture(root, "base/bun.lock", "# lockfile\n");
		fixtures.writeFixture(root, "plugins/stripe/pnpm-lock.yaml", "# lockfile\n");
		fixtures.writeFixture(root, "plugins/stripe/confect/_generated/api.ts", "export const a = 1;\n");
		fixtures.writeFixture(root, "base/generated/client.ts", "export const g = 1;\n");
		fixtures.writeFixture(root, "base/src-tauri/gen/android.ts", "export const t = 1;\n");
		fixtures.writeFixture(root, "ui/cookie-banner/widget.generated.ts", "export const b = 1;\n");
		fixtures.writeFixture(root, "base/src/custom.gen.ts", "export const c = 1;\n");

		expect(lintStructure(root).some((line) => line.includes("structure/template-hygiene"))).toBe(false);

		const diagnostics = lintStructure(root, { templateRoot: true });
		expect(diagnostics.some((line) => line.includes("structure/template-hygiene") && line.includes("docs/design.md"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/template-hygiene") && line.includes("base/bun.lock"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/template-hygiene") && line.includes("plugins/stripe/pnpm-lock.yaml"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/template-hygiene") && line.includes("plugins/stripe/confect/_generated"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/template-hygiene") && line.includes("base/generated"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/template-hygiene") && line.includes("base/src-tauri/gen"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/template-hygiene") && line.includes("ui/cookie-banner/widget.generated.ts"))).toBe(true);
		expect(diagnostics.some((line) => line.includes("structure/template-hygiene") && line.includes("base/src/custom.gen.ts"))).toBe(true);
	});
});
