import path from "node:path";

import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const baseRoot = path.resolve(import.meta.dirname, "../..");
const eslint = new ESLint({ cwd: baseRoot });
const forbiddenEnv = `${["NEXT", "PUBLIC"].join("_")}_API_URL`;

async function lintRuleIds(relativePath: string, code: string): Promise<string[]> {
	const [result] = await eslint.lintText(code, { filePath: path.join(baseRoot, relativePath) });
	return (result?.messages ?? []).map((message) => message.ruleId ?? "");
}

describe("ESLint standards/no-react-view-transition", () => {
	it("blocks named ViewTransition imports and React namespace/default member access", async () => {
		const named = await lintRuleIds("src/components/sample-view-transition.jsx", "import { ViewTransition } from \"react\";\nexport const component = ViewTransition;\n");
		const unstable = await lintRuleIds("src/components/sample-view-transition.jsx", "import { unstable_ViewTransition } from \"react\";\nexport const component = unstable_ViewTransition;\n");
		const namespaceMember = await lintRuleIds("src/components/sample-view-transition.jsx", "import * as React from \"react\";\nexport const component = React.ViewTransition;\n");
		const jsxMember = await lintRuleIds("src/components/sample-view-transition.jsx", "import React from \"react\";\nexport function Sample() { return <React.ViewTransition />; }\n");
		const unstableJsxMember = await lintRuleIds("src/components/sample-view-transition.jsx", "import * as React from \"react\";\nexport function Sample() { return <React.unstable_ViewTransition />; }\n");
		const templateBracket = await lintRuleIds("src/components/sample-view-transition.jsx", "import * as React from \"react\";\nexport const component = React[`ViewTransition`];\n");
		const assignDestructure = await lintRuleIds("src/components/sample-view-transition.jsx", "import * as React from \"react\";\nlet ViewTransition;\n({ ViewTransition } = React);\nexport const component = ViewTransition;\n");

		expect(named).toContain("standards/no-react-view-transition");
		expect(unstable).toContain("standards/no-react-view-transition");
		expect(namespaceMember).toContain("standards/no-react-view-transition");
		expect(jsxMember).toContain("standards/no-react-view-transition");
		expect(unstableJsxMember).toContain("standards/no-react-view-transition");
		expect(templateBracket).toContain("standards/no-react-view-transition");
		expect(assignDestructure).toContain("standards/no-react-view-transition");
	}, 30_000);

	it("allows namespace React imports for standard hooks and dynamic computed keys", async () => {
		const hookRules = await lintRuleIds(
			"src/components/sample-counter.jsx",
			"import * as React from \"react\";\nexport function SampleCounter() { const [count] = React.useState(0); return <span>{count}</span>; }\n",
		);
		const computedAssignRules = await lintRuleIds(
			"src/components/sample-dynamic-key.jsx",
			"import * as React from \"react\";\nconst ViewTransition = \"useMemo\";\nlet hook;\n({ [ViewTransition]: hook } = React);\nexport const selected = [hook, React[ViewTransition]];\n",
		);
		expect(hookRules).not.toContain("standards/no-react-view-transition");
		expect(computedAssignRules).not.toContain("standards/no-react-view-transition");
	});
});

describe("ESLint standards/no-next-public-env", () => {
	it("blocks member, bracket, destructuring, and Effect Config reads of NEXT_PUBLIC_ env vars", async () => {
		const cases: readonly string[] = [
			`export const url = process.env.${forbiddenEnv};\n`,
			`export const url = import.meta.env.${forbiddenEnv};\n`,
			`export const url = process.env["${forbiddenEnv}"];\n`,
			`export const url = import.meta.env["${forbiddenEnv}"];\n`,
			`export const url = import.meta["env"]["${forbiddenEnv}"];\n`,
			`export const url = import.meta[\`env\`].${forbiddenEnv};\n`,
			`const env = import.meta.env;\nexport const url = env["${forbiddenEnv}"];\n`,
			`const { env } = import.meta;\nexport const url = env.${forbiddenEnv};\n`,
			`const { env: metaEnv } = import.meta;\nconst { ${forbiddenEnv} } = metaEnv;\nexport const url = ${forbiddenEnv};\n`,
			`const { env } = process;\nexport const url = env.${forbiddenEnv};\n`,
			`const { ${forbiddenEnv} } = import.meta.env;\nexport const url = ${forbiddenEnv};\n`,
			`const { ${forbiddenEnv}: apiUrl } = process.env;\nexport const url = apiUrl;\n`,
			`import * as Cfg from "effect/Config";\nexport const url = Cfg.string("${forbiddenEnv}");\n`,
			`import * as Fx from "effect";\nexport const url = Fx.Config.string("${forbiddenEnv}");\n`,
		];

		for (const code of cases) {
			const rules = await lintRuleIds("src/services/sample-env.js", code);
			expect(rules, `Expected standards/no-next-public-env for: ${code}`).toContain("standards/no-next-public-env");
		}
	});

	it("allows ordinary quoted strings and VITE_ env reads without false positives", async () => {
		const code = [
			`export const doc = "Never use process.env.${forbiddenEnv} or import.meta.env.${forbiddenEnv}";`,
			`export const label = "${forbiddenEnv}";`,
			"export const viteUrl = import.meta.env.VITE_SITE_URL;",
		].join("\n");
		const rules = await lintRuleIds("src/services/sample-env.js", code);
		expect(rules).not.toContain("standards/no-next-public-env");
	});
});

describe("ESLint service boundaries for product UI", () => {
	it("blocks backend transports and private service internals from src/pages, src/features, and src/components", async () => {
		const cases: readonly (readonly [string, string])[] = [
			["src/pages/home/sample-page.jsx", "import { useQuery } from \"convex/react\";\nexport const q = useQuery;\n"],
			["src/pages/home/sample-page.jsx", "import { QueryResult } from \"@confect/react\";\nexport const q = QueryResult;\n"],
			["src/features/auth/sample-feature.js", "import { betterAuth } from \"better-auth\";\nexport const b = betterAuth;\n"],
			["src/features/auth/sample-feature.js", "import { convex } from \"@convex-dev/better-auth\";\nexport const c = convex;\n"],
			["src/pages/home/sample-page.jsx", "import { api } from \"../../../convex/_generated/api\";\nexport const a = api;\n"],
			["src/features/auth/sample-feature.js", "import { spec } from \"../../../confect/spec\";\nexport const s = spec;\n"],
			["src/components/sample/sample-comp.js", "import { remote } from \"@/services/application/adapters/remote-services\";\nexport const r = remote;\n"],
			["src/pages/home/sample-page.jsx", "import { authClient } from \"@/services/auth/auth-client\";\nexport const a = authClient;\n"],
		];

		for (const [filePath, code] of cases) {
			const rules = await lintRuleIds(filePath, code);
			const hasBoundaryError = rules.includes("no-restricted-imports") || rules.includes("import/no-restricted-paths");
			expect(hasBoundaryError, `${filePath} should fail boundary lint`).toBe(true);
		}
	});

	it("allows public service APIs in src/pages", async () => {
		const rules = await lintRuleIds(
			"src/pages/home/sample-page.jsx",
			"import { useApplication } from \"../../services/application/use-application\";\nexport function SamplePage() { return useApplication(); }\n",
		);
		expect(rules).not.toContain("no-restricted-imports");
		expect(rules).not.toContain("import/no-restricted-paths");
	});
});
