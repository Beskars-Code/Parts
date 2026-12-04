import path from "node:path";

const dumpNames = new Set(["utils", "helpers", "common", "misc"]);
const bannedTestDirectories = new Set(["tests/unit", "tests/integration", "tests/e2e"]);
const lockfileNames = new Set(["bun.lock", "bun.lockb", "package-lock.json", "yarn.lock", "pnpm-lock.yaml"]);
const templateGeneratedDirs = new Set(["_generated", "__generated__", "generated"]);
const templateGeneratedFiles = new Set(["generatedSchema.ts", "routeTree.gen.ts"]);
const nextPublicPrefix = ["NEXT", "PUBLIC"].join("_");
const envDeclarationPattern = new RegExp(String.raw`^\s*(?:export\s+)?${nextPublicPrefix}_[A-Za-z0-9_]+\s*=`, "mu");
const jsonEnvKeyPattern = new RegExp(String.raw`"${nextPublicPrefix}_[A-Za-z0-9_]+"\s*:`, "u");

export function isEnvTemplateFile(name) {
	return name === ".env" || name === ".envrc" || name.startsWith(".env.");
}

export function isJsonConfigFile(name) {
	return path.extname(name) === ".json";
}

export function docsVerificationDiagnostic(relativePath) {
	return relativePath === "docs/verification.md" || relativePath.endsWith("/docs/verification.md")
		? [`${relativePath}:1:1 warning structure/no-docs-verification: Verification recipes belong in verifications/, not docs/verification.md.`]
		: [];
}

function isBannedTestDirectory(relativePath, isTemplateRoot) {
	return bannedTestDirectories.has(relativePath)
		? true
		: isTemplateRoot && relativePath.startsWith("base/") && bannedTestDirectories.has(relativePath.slice(5));
}

export function directoryRuleDiagnostics(relativePath, name, isTemplateRoot = false) {
	const diagnostics = [];
	if (dumpNames.has(name.toLowerCase())) {
		diagnostics.push(`${relativePath}:1:1 warning structure/no-dump-names: Rename generic dump directory "${name}" to the domain concept it owns.`);
	}
	if (isBannedTestDirectory(relativePath, isTemplateRoot)) {
		diagnostics.push(`${relativePath}:1:1 warning structure/no-type-test-dirs: Tests must mirror their owner folders instead of tests/unit, tests/integration, or tests/e2e.`);
	}
	return diagnostics;
}

function hasForbiddenNextPublicEnv(name, source) {
	return isEnvTemplateFile(name) ? envDeclarationPattern.test(source) : isJsonConfigFile(name) && jsonEnvKeyPattern.test(source);
}

export function fileRuleDiagnostics(relativePath, name, source) {
	const diagnostics = [];
	const [stem] = name.split(".", 1);
	if (dumpNames.has(stem.toLowerCase())) {
		diagnostics.push(`${relativePath}:1:1 warning structure/no-dump-names: Rename generic dump file "${name}" to the domain concept it owns.`);
	}
	if (hasForbiddenNextPublicEnv(name, source)) {
		diagnostics.push(`${relativePath}:1:1 warning structure/no-next-public-env: Do not use NEXT_PUBLIC_ environment variables; use VITE_ for public client env or unprefixed server env.`);
	}
	return diagnostics;
}

function isTemplateGeneratedDir(relativePath, name, isDirectory) {
	return isDirectory
		? templateGeneratedDirs.has(name) || relativePath === "src-tauri/gen" || relativePath.endsWith("/src-tauri/gen")
		: false;
}

function isTemplateGeneratedFile(name) {
	return templateGeneratedFiles.has(name) || name.endsWith(".generated.ts") || name.endsWith(".gen.ts");
}

function templateHygieneReason(relativePath, name, isDirectory) {
	if (relativePath === "docs/design.md") {
		return "Duplicate root docs/design.md; keep base/docs/design.md as the single source.";
	}
	if (isTemplateGeneratedDir(relativePath, name, isDirectory)) {
		return `Template repo must not contain generated directory "${relativePath}".`;
	}
	if (lockfileNames.has(name)) {
		return `Template repo must not commit lockfile "${name}".`;
	}
	return isTemplateGeneratedFile(name) ? `Template repo must not contain generated file "${name}".` : undefined;
}

export function templateEntryDiagnostics(relativePath, name, isDirectory = false) {
	const reason = templateHygieneReason(relativePath, name, isDirectory);
	return reason === undefined ? [] : [`${relativePath}:1:1 warning structure/template-hygiene: ${reason}`];
}
