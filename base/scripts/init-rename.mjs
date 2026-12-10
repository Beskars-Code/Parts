import { randomBytes } from "node:crypto";
import { accessSync, chmodSync, constants, existsSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";

import ts from "typescript";

const maxPackageNameLength = 214;
const packageNamePattern = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/u;
const forbiddenPackageNames = new Set(["node_modules", "favicon.ico"]);
const builtinModuleNames = new Set(builtinModules.map((entry) => entry.replace(/^node:/u, "")));
const scanRoots = ["services", "src/services", "confect"];
const excludedDirectories = new Set(["_generated", "__generated__", "node_modules"]);
const effectServiceModules = new Set(["effect/Context", "effect/ServiceMap"]);
const effectServiceExportNames = new Set(["Context", "ServiceMap"]);

function isInvalidPackageName(name) {
	return forbiddenPackageNames.has(name) || builtinModuleNames.has(name) || !packageNamePattern.test(name);
}

function validatePackageName(name) {
	if (typeof name !== "string" || name.length === 0 || name.length > maxPackageNameLength) {
		throw new Error(`Invalid package name "${String(name)}". Package names must be 1 to ${maxPackageNameLength} characters.`);
	}
	if (isInvalidPackageName(name)) {
		throw new Error(`Invalid package name "${name}". Use lowercase npm new-package syntax (for example, "my-app" or "@acme/my-app") and avoid Node builtin module names.`);
	}
	return name;
}

function isTypeScriptFile(entry) {
	return entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"));
}

function collectEntryFiles(directory, entry) {
	if (entry.isDirectory() && !excludedDirectories.has(entry.name)) {
		return collectTypeScriptFiles(path.join(directory, entry.name));
	}
	return isTypeScriptFile(entry) ? [path.join(directory, entry.name)] : [];
}

function collectTypeScriptFiles(directory) {
	if (!existsSync(directory)) {
		return [];
	}
	return readdirSync(directory, { withFileTypes: true })
		.toSorted((left, right) => left.name.localeCompare(right.name))
		.flatMap((entry) => collectEntryFiles(directory, entry));
}

function candidateModulePaths(relativePath) {
	const withoutExtension = relativePath.replace(/\.tsx?$/u, "");
	return withoutExtension.startsWith("src/") ? [withoutExtension, withoutExtension.slice(4)] : [withoutExtension];
}

function expectedServiceKeys(oldName, relativePath, declarationName) {
	const keys = new Set();
	for (const modulePath of candidateModulePaths(relativePath)) {
		keys.add(`${oldName}/${modulePath}`);
		if (declarationName !== undefined) {
			keys.add(`${oldName}/${modulePath}/${declarationName}`);
		}
	}
	return keys;
}

function exportedName(element) {
	return (element.propertyName ?? element.name).text;
}

function recordNamedBinding(element, specifier, bindings) {
	if (element.isTypeOnly) {
		return;
	}
	const exported = exportedName(element);
	if (specifier === "effect" && effectServiceExportNames.has(exported)) {
		bindings.namespace.add(element.name.text);
		return;
	}
	if (exported === "Service" && effectServiceModules.has(specifier)) {
		bindings.service.add(element.name.text);
	}
}

function recordNamespaceImport(name, specifier, bindings) {
	if (specifier === "effect") {
		bindings.effect.add(name);
		return;
	}
	if (effectServiceModules.has(specifier)) {
		bindings.namespace.add(name);
	}
}

function recordNamedBindings(named, specifier, bindings) {
	if (ts.isNamespaceImport(named)) {
		recordNamespaceImport(named.name.text, specifier, bindings);
		return;
	}
	for (const element of named.elements) {
		recordNamedBinding(element, specifier, bindings);
	}
}

function recordImportClause(clause, specifier, bindings) {
	if (clause.name && effectServiceModules.has(specifier)) {
		bindings.namespace.add(clause.name.text);
	}
	if (clause.namedBindings) {
		recordNamedBindings(clause.namedBindings, specifier, bindings);
	}
}

function collectEffectServiceBindings(sourceFile) {
	const bindings = { effect: new Set(), namespace: new Set(), service: new Set() };
	for (const statement of sourceFile.statements) {
		if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) {
			continue;
		}
		const clause = statement.importClause;
		if (clause && !clause.isTypeOnly) {
			recordImportClause(clause, statement.moduleSpecifier.text, bindings);
		}
	}
	return bindings;
}

function namedDeclaration(node) {
	const isTarget = ts.isClassLike(node) || ts.isVariableDeclaration(node);
	return isTarget && node.name !== undefined && ts.isIdentifier(node.name) ? node.name.text : undefined;
}

function findDeclarationName(node) {
	for (let current = node.parent; current !== undefined; current = current.parent) {
		const name = namedDeclaration(current);
		if (name !== undefined) {
			return name;
		}
	}
	return;
}

function isUnshadowedIdentifier(node, allowed, shadowed) {
	return ts.isIdentifier(node) && !shadowed.has(node.text) && allowed.has(node.text);
}

function isEffectRootMember(node, effectBindings, shadowed) {
	return ts.isPropertyAccessExpression(node)
		&& effectServiceExportNames.has(node.name.text)
		&& isUnshadowedIdentifier(node.expression, effectBindings, shadowed);
}

function isEffectServiceCallee(expression, bindings, shadowed) {
	if (isUnshadowedIdentifier(expression, bindings.service, shadowed)) {
		return true;
	}
	if (!ts.isPropertyAccessExpression(expression) || expression.name.text !== "Service") {
		return false;
	}
	return isUnshadowedIdentifier(expression.expression, bindings.namespace, shadowed)
		|| isEffectRootMember(expression.expression, bindings.effect, shadowed);
}

function isEffectServiceKeyCall(node, bindings, shadowed) {
	return isEffectServiceCallee(node.expression, bindings, shadowed)
		? true
		: ts.isCallExpression(node.expression) && isEffectServiceCallee(node.expression.expression, bindings, shadowed);
}

function firstStringArgument(node) {
	const [first] = node.arguments;
	return first !== undefined && ts.isStringLiteral(first) ? first : undefined;
}

function collectBindingNames(bindingName, names) {
	if (bindingName === undefined) {
		return;
	}
	if (ts.isIdentifier(bindingName)) {
		names.add(bindingName.text);
		return;
	}
	for (const element of bindingName.elements) {
		if (ts.isBindingElement(element)) {
			collectBindingNames(element.name, names);
		}
	}
}

function collectStatementNames(statement, names) {
	if (ts.isVariableStatement(statement)) {
		for (const declaration of statement.declarationList.declarations) {
			collectBindingNames(declaration.name, names);
		}
		return;
	}
	if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) && statement.name !== undefined) {
		names.add(statement.name.text);
	}
}

function isVarDeclarationList(list) {
	return (list.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const)) === 0;
}

function collectHoistedVars(node, names) {
	if (ts.isVariableDeclarationList(node) && isVarDeclarationList(node)) {
		for (const declaration of node.declarations) {
			collectBindingNames(declaration.name, names);
		}
	}
	ts.forEachChild(node, (child) => {
		if (!ts.isFunctionLike(child)) {
			collectHoistedVars(child, names);
		}
	});
}

function isNamedFunctionExpression(node) {
	return ts.isFunctionExpression(node) && node.name !== undefined && ts.isIdentifier(node.name);
}

function collectFunctionScopeNames(node, names) {
	if (!ts.isFunctionLike(node)) {
		return;
	}
	if (isNamedFunctionExpression(node)) {
		names.add(node.name.text);
	}
	for (const parameter of node.parameters) {
		collectBindingNames(parameter.name, names);
	}
	if (node.body !== undefined) {
		collectHoistedVars(node.body, names);
	}
}

function isLoopStatement(node) {
	return ts.isForStatement(node) || ts.isForInStatement(node) || ts.isForOfStatement(node);
}

function collectLoopInitializerNames(node, names) {
	if (!isLoopStatement(node) || node.initializer === undefined || !ts.isVariableDeclarationList(node.initializer)) {
		return;
	}
	for (const declaration of node.initializer.declarations) {
		collectBindingNames(declaration.name, names);
	}
}

function collectBlockNames(node, names) {
	if (!ts.isBlock(node) && !ts.isCaseOrDefaultClause(node)) {
		return;
	}
	for (const statement of node.statements) {
		collectStatementNames(statement, names);
	}
}

function collectClauseAndClassNames(node, names) {
	if (ts.isCatchClause(node) && node.variableDeclaration !== undefined) {
		collectBindingNames(node.variableDeclaration.name, names);
	}
	if (ts.isClassExpression(node) && node.name !== undefined) {
		names.add(node.name.text);
	}
}

function collectScopeNames(node) {
	const names = new Set();
	collectFunctionScopeNames(node, names);
	collectLoopInitializerNames(node, names);
	collectBlockNames(node, names);
	collectClauseAndClassNames(node, names);
	return names;
}

function extendShadowed(shadowed, added) {
	return added.size === 0 ? shadowed : new Set(Iterator.concat(shadowed, added));
}

function buildPrefixEdit(sourceFile, argument, oldName, newName) {
	const prefixStart = argument.getStart(sourceFile) + 1;
	const prefixEnd = prefixStart + oldName.length;
	return sourceFile.text.slice(prefixStart, prefixEnd) === oldName
		? { start: prefixStart, end: prefixEnd, replacement: newName }
		: undefined;
}

function serviceKeyEditForCall(sourceFile, node, context, shadowed) {
	if (!ts.isCallExpression(node) || !isEffectServiceKeyCall(node, context.bindings, shadowed)) {
		return;
	}
	const argument = firstStringArgument(node);
	if (argument === undefined) {
		return;
	}
	const declarationName = findDeclarationName(node);
	const expected = expectedServiceKeys(context.oldName, context.relativePath, declarationName);
	return expected.has(argument.text) ? buildPrefixEdit(sourceFile, argument, context.oldName, context.newName) : undefined;
}

function collectServiceKeyEdits(sourceFile, relativePath, oldName, newName) {
	const context = { bindings: collectEffectServiceBindings(sourceFile), relativePath, oldName, newName };
	const edits = [];
	function visit(node, shadowed) {
		const edit = serviceKeyEditForCall(sourceFile, node, context, shadowed);
		if (edit !== undefined) {
			edits.push(edit);
		}
		const nextShadowed = extendShadowed(shadowed, collectScopeNames(node));
		ts.forEachChild(node, (child) => visit(child, nextShadowed));
	}
	visit(sourceFile, new Set());
	return edits;
}

function applyEdits(source, edits) {
	let updated = source;
	const ordered = edits.toSorted((left, right) => right.start - left.start);
	for (const edit of ordered) {
		updated = `${updated.slice(0, edit.start)}${edit.replacement}${updated.slice(edit.end)}`;
	}
	return updated;
}

function replaceServiceKeysInSource(source, relativePath, oldName, newName) {
	const scriptKind = relativePath.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
	const sourceFile = ts.createSourceFile(relativePath, source, ts.ScriptTarget.Latest, true, scriptKind);
	const edits = collectServiceKeyEdits(sourceFile, relativePath, oldName, newName);
	return { updated: applyEdits(source, edits), count: edits.length };
}

function detectIndent(raw) {
	return raw.match(/^[ \t]+/mu)?.[0] ?? "\t";
}

function planPackageJsonUpdate(root, newName) {
	const manifestPath = path.join(root, "package.json");
	const raw = readFileSync(manifestPath, "utf8");
	const parsed = JSON.parse(raw);
	const currentName = typeof parsed?.name === "string" ? parsed.name : "";
	if (currentName.length === 0) {
		throw new Error("package.json is missing a string name field.");
	}
	if (currentName === newName) {
		return { currentName, write: undefined };
	}
	const updatedObject = { ...parsed, name: newName };
	const trailingNewline = raw.endsWith("\n") ? "\n" : "";
	const updated = `${JSON.stringify(updatedObject, null, detectIndent(raw))}${trailingNewline}`;
	return { currentName, write: { filePath: manifestPath, file: "package.json", updated, replacements: 1 } };
}

function planSourceUpdates(root, currentName, newName) {
	const files = scanRoots.flatMap((folder) => collectTypeScriptFiles(path.join(root, folder)));
	const planned = [];
	for (const filePath of files) {
		const relativePath = path.relative(root, filePath).replaceAll("\\", "/");
		const source = readFileSync(filePath, "utf8");
		const { updated, count } = replaceServiceKeysInSource(source, relativePath, currentName, newName);
		if (count > 0) {
			planned.push({ filePath, file: relativePath, updated, replacements: count });
		}
	}
	return planned;
}

function writeFileAtomic(filePath, content) {
	accessSync(filePath, constants.W_OK);
	const mode = statSync(filePath).mode & 0o777;
	const tempPath = path.join(
		path.dirname(filePath),
		`.${path.basename(filePath)}.${process.pid}.${randomBytes(6).toHex()}.tmp`,
	);
	try {
		writeFileSync(tempPath, content, { encoding: "utf8", mode });
		chmodSync(tempPath, mode);
		renameSync(tempPath, filePath);
	} catch (error) {
		if (existsSync(tempPath)) {
			unlinkSync(tempPath);
		}
		throw error;
	}
}

export function renameProject(root, rawNewName, options = {}) {
	const newName = validatePackageName(rawNewName);
	const isDryRun = options.dryRun === true;
	const manifestPlan = planPackageJsonUpdate(root, newName);
	if (manifestPlan.write === undefined) {
		return { from: manifestPlan.currentName, to: newName, dryRun: isDryRun, files: [] };
	}
	const sourcePlans = planSourceUpdates(root, manifestPlan.currentName, newName);
	const allPlans = [...sourcePlans, manifestPlan.write];
	if (!isDryRun) {
		for (const plan of allPlans) {
			writeFileAtomic(plan.filePath, plan.updated);
		}
	}
	const files = allPlans.map((plan) => ({ file: plan.file, replacements: plan.replacements }));
	return { from: manifestPlan.currentName, to: newName, dryRun: isDryRun, files };
}

function parseArguments(argv) {
	const isDryRun = argv.includes("--dry-run");
	const positional = argv.filter((argument) => argument !== "--dry-run");
	if (positional.length !== 1) {
		throw new Error("Usage: bun run init:rename <new-package-name> [--dry-run]");
	}
	return { newName: positional[0], isDryRun };
}

function executeCli() {
	const { newName, isDryRun } = parseArguments(process.argv.slice(2));
	const result = renameProject(process.cwd(), newName, { dryRun: isDryRun });
	const mode = isDryRun ? "[dry-run] " : "";
	process.stdout.write(`${mode}Renamed "${result.from}" -> "${result.to}" across ${result.files.length} file(s).\n`);
	for (const entry of result.files) {
		process.stdout.write(`  ${entry.file} (${entry.replacements})\n`);
	}
}

function runCli() {
	try {
		executeCli();
	} catch (error) {
		const message = Error.isError(error) ? error.message : String(error);
		process.stderr.write(`${message}\n`);
		process.exitCode = 1;
	}
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === import.meta.filename) {
	runCli();
}
