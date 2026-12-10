import { chmodSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";

import { renameProject } from "../../scripts/init-rename.mjs";
import { createTempFixtureScope } from "../support/temp-fixture";

const fixtures = createTempFixtureScope("parts-rename-");

afterEach(() => {
	fixtures.cleanup();
});

describe("renameProject", () => {
	it("reports planned changes in dry-run mode without modifying files", () => {
		const root = fixtures.createProject();
		const originalManifest = "{\"name\": \"parts-project\"}\n";
		const originalService = [
			"import * as Context from \"effect/Context\";",
			"export class TodoService extends Context.Service<TodoService, {}>()(\"parts-project/services/todos/service/TodoService\") {}",
		].join("\n");
		fixtures.writeFixture(root, "package.json", originalManifest);
		fixtures.writeFixture(root, "services/todos/service.ts", originalService);

		const result = renameProject(root, "acme-app", { dryRun: true });
		expect(result.from).toBe("parts-project");
		expect(result.to).toBe("acme-app");
		expect(result.dryRun).toBe(true);
		expect(result.files).toHaveLength(2);
		expect(result.files.at(-1)?.file).toBe("package.json");
		expect(readFileSync(path.join(root, "package.json"), "utf8")).toBe(originalManifest);
		expect(readFileSync(path.join(root, "services/todos/service.ts"), "utf8")).toBe(originalService);
	});

	it("rewrites only top-level package.json name even when contributors[0].name precedes it", () => {
		const root = fixtures.createProject();
		const manifest = `${JSON.stringify({
			contributors: [{ name: "Ada Lovelace" }],
			name: "parts-project",
			version: "0.1.0",
		}, null, 2)}\n`;
		fixtures.writeFixture(root, "package.json", manifest);

		renameProject(root, "@acme/starter");
		const parsed: unknown = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
		expect(parsed).toEqual({
			contributors: [{ name: "Ada Lovelace" }],
			name: "@acme/starter",
			version: "0.1.0",
		});
	});

	it("rewrites only Effect Context/ServiceMap service keys via AST and ignores template literals or non-Effect calls", () => {
		const root = fixtures.createProject();
		fixtures.writeFixture(root, "package.json", "{\"name\": \"parts-project\"}\n");
		fixtures.writeFixture(
			root,
			"services/todos/service.ts",
			[
				"import * as Ctx from \"effect/Context\";",
				"import * as SM from \"effect/ServiceMap\";",
				"import { FakeContext } from \"./fake\";",
				"export const staticAsset = \"parts-project/public/static.json\";",
				"export const templateDoc = `class TodoService extends Ctx.Service()(\"parts-project/services/todos/service/TodoService\") {}`;",
				"export class TodoService extends Ctx.Service<TodoService, {}>()(\"parts-project/services/todos/service/TodoService\") {}",
				"export class AltService extends SM.Service<AltService, {}>()(\"parts-project/services/todos/service/AltService\") {}",
				"export class FakeService extends FakeContext.Service<FakeService, {}>()(\"parts-project/services/todos/service/FakeService\") {}",
			].join("\n"),
		);
		fixtures.writeFixture(
			root,
			"services/todos/TodoService.ts",
			[
				"import { Service as EffectService } from \"effect/Context\";",
				"export class TodoService extends EffectService<TodoService, {}>()(\"parts-project/services/todos/TodoService\") {}",
			].join("\n"),
		);
		fixtures.writeFixture(
			root,
			"src/services/auth/auth-service.ts",
			[
				"import * as Context from \"effect/Context\";",
				"export class AuthService extends Context.Service<AuthService, {}>()(\"parts-project/services/auth/auth-service/AuthService\") {}",
			].join("\n"),
		);
		fixtures.writeFixture(
			root,
			"confect/middleware/requireuser.spec.ts",
			[
				"import * as Context from \"effect/Context\";",
				"export class CurrentUser extends Context.Service<CurrentUser, {}>()(\"parts-project/confect/middleware/requireuser.spec/CurrentUser\") {}",
			].join("\n"),
		);

		const result = renameProject(root, "acme-app");
		expect(result.files).toHaveLength(5);
		expect(result.files.at(-1)?.file).toBe("package.json");
		const todosSource = readFileSync(path.join(root, "services/todos/service.ts"), "utf8");
		expect(todosSource).toContain("\"parts-project/public/static.json\"");
		expect(todosSource).toContain("`class TodoService extends Ctx.Service()(\"parts-project/services/todos/service/TodoService\") {}`");
		expect(todosSource).toContain("\"parts-project/services/todos/service/FakeService\"");
		expect(todosSource).toContain("\"acme-app/services/todos/service/TodoService\"");
		expect(todosSource).toContain("\"acme-app/services/todos/service/AltService\"");
		expect(readFileSync(path.join(root, "services/todos/TodoService.ts"), "utf8")).toContain("\"acme-app/services/todos/TodoService\"");
		expect(readFileSync(path.join(root, "src/services/auth/auth-service.ts"), "utf8")).toContain("\"acme-app/services/auth/auth-service/AuthService\"");
		expect(readFileSync(path.join(root, "confect/middleware/requireuser.spec.ts"), "utf8")).toContain("\"acme-app/confect/middleware/requireuser.spec/CurrentUser\"");
	});

	it("writes files atomically and writes package.json last so a mid-way source write failure remains safely retryable", () => {
		const root = fixtures.createProject();
		fixtures.writeFixture(root, "package.json", "{\"name\": \"parts-project\"}\n");
		const serviceFile = fixtures.writeFixture(
			root,
			"services/todos/service.ts",
			[
				"import * as Context from \"effect/Context\";",
				"export class TodoService extends Context.Service<TodoService, {}>()(\"parts-project/services/todos/service/TodoService\") {}",
			].join("\n"),
		);

		chmodSync(serviceFile, 0o444);
		try {
			expect(() => renameProject(root, "acme-app")).toThrow();
			expect(readFileSync(path.join(root, "package.json"), "utf8")).toContain("\"parts-project\"");
		} finally {
			chmodSync(serviceFile, 0o644);
		}

		const retryResult = renameProject(root, "acme-app");
		expect(retryResult.files).toHaveLength(2);
		expect(readFileSync(path.join(root, "package.json"), "utf8")).toContain("\"acme-app\"");
		expect(readFileSync(serviceFile, "utf8")).toContain("\"acme-app/services/todos/service/TodoService\"");
	});

	it("supports namespace imports from effect and ignores shadowed Effect identifiers", () => {
		const root = fixtures.createProject();
		fixtures.writeFixture(root, "package.json", "{\"name\": \"parts-project\"}\n");
		fixtures.writeFixture(
			root,
			"services/billing/service.ts",
			[
				"import * as Fx from \"effect\";",
				"import * as Context from \"effect/Context\";",
				"export class BillingService extends Fx.Context.Service<BillingService, {}>()(\"parts-project/services/billing/service/BillingService\") {}",
				"export class PlanService extends Fx.ServiceMap.Service<PlanService, {}>()(\"parts-project/services/billing/service/PlanService\") {}",
				"export function shadowedByParam(Context: typeof Fx.Context, Fx: { Context: typeof Context }) {",
				"\tclass ShadowCtx extends Context.Service<ShadowCtx, {}>()(\"parts-project/services/billing/service/ShadowCtx\") {}",
				"\tclass ShadowFx extends Fx.Context.Service<ShadowFx, {}>()(\"parts-project/services/billing/service/ShadowFx\") {}",
				"\treturn [ShadowCtx, ShadowFx];",
				"}",
				"export function shadowedByLocal() {",
				"\tconst Context = { Service: () => () => class {} };",
				"\tclass LocalShadow extends Context.Service()(\"parts-project/services/billing/service/LocalShadow\") {}",
				"\treturn LocalShadow;",
				"}",
			].join("\n"),
		);

		renameProject(root, "acme-app");
		const updated = readFileSync(path.join(root, "services/billing/service.ts"), "utf8");
		expect(updated).toContain("\"acme-app/services/billing/service/BillingService\"");
		expect(updated).toContain("\"acme-app/services/billing/service/PlanService\"");
		expect(updated).toContain("\"parts-project/services/billing/service/ShadowCtx\"");
		expect(updated).toContain("\"parts-project/services/billing/service/ShadowFx\"");
		expect(updated).toContain("\"parts-project/services/billing/service/LocalShadow\"");
	});

	it("preserves 0600 file permissions and escaped quotes in single-quoted service keys", () => {
		const root = fixtures.createProject();
		const manifestFile = fixtures.writeFixture(root, "package.json", "{\"name\": \"starter\"}\n");
		const serviceFile = fixtures.writeFixture(
			root,
			"services/owner's/service.ts",
			[
				"import * as Context from \"effect/Context\";",
				String.raw`export class OwnerService extends Context.Service<OwnerService, {}>()('starter/services/owner\'s/service/OwnerService') {}`,
			].join("\n"),
		);
		chmodSync(manifestFile, 0o600);
		chmodSync(serviceFile, 0o600);

		renameProject(root, "acme-app");
		expect(statSync(manifestFile).mode & 0o777).toBe(0o600);
		expect(statSync(serviceFile).mode & 0o777).toBe(0o600);
		const updated = readFileSync(serviceFile, "utf8");
		expect(updated).toContain(String.raw`'acme-app/services/owner\'s/service/OwnerService'`);
		const { diagnostics } = ts.transpileModule(updated, {
			fileName: "services/owner's/service.ts",
			reportDiagnostics: true,
		});
		expect(diagnostics ?? []).toEqual([]);
	});

	it("handles hoisted block var shadowing without treating object method names as local shadows", () => {
		const root = fixtures.createProject();
		fixtures.writeFixture(root, "package.json", "{\"name\": \"starter\"}\n");
		const serviceFile = fixtures.writeFixture(
			root,
			"services/scoped/service.ts",
			[
				"import * as Context from \"effect/Context\";",
				"export function withHoistedVar(flag: boolean) {",
				"\tif (flag) {",
				"\t\tvar Context = { Service: () => (key: string) => key };",
				"\t}",
				"\treturn Context.Service()(\"starter/services/scoped/service\");",
				"}",
				"export const holder = {",
				"\tContext() {",
				"\t\treturn Context.Service<unknown, {}>()(\"starter/services/scoped/service\");",
				"\t},",
				"};",
			].join("\n"),
		);

		renameProject(root, "acme-app");
		const updated = readFileSync(serviceFile, "utf8");
		expect(updated).toContain("return Context.Service()(\"starter/services/scoped/service\");");
		expect(updated).toContain("return Context.Service<unknown, {}>()(\"acme-app/services/scoped/service\");");
	});

	it("rejects invalid npm new-package names and Node builtins before touching any files", () => {
		const root = fixtures.createProject();
		const originalManifest = "{\"name\": \"parts-project\"}\n";
		fixtures.writeFixture(root, "package.json", originalManifest);
		const invalidNames = [
			"",
			"a".repeat(215),
			"-invalid",
			"@scope/-invalid",
			".hidden",
			"_private",
			"UpperCase",
			"node_modules",
			"favicon.ico",
			"bad~name",
			"@scope/.bad",
			"fs",
			"path",
			"http",
		];

		for (const candidate of invalidNames) {
			expect(() => renameProject(root, candidate)).toThrow();
		}
		expect(readFileSync(path.join(root, "package.json"), "utf8")).toBe(originalManifest);
	});
});
