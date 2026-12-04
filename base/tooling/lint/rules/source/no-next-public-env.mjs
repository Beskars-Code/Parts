import reference from "../../ast/reference.mjs";
import staticName from "../../ast/static-name.mjs";
import variable from "../../ast/variable.mjs";
import rule from "../../rule.mjs";

const forbiddenPrefix = `${["NEXT", "PUBLIC"].join("_")}_`;

function isForbiddenEnvName(name) {
	return typeof name === "string" && name.startsWith(forbiddenPrefix);
}

function staticTemplate(node) {
	return node?.type === "TemplateLiteral" && node.expressions.length === 0 ? node.quasis[0]?.value.cooked : undefined;
}

function staticString(node) {
	return node?.type === "Literal" && typeof node.value === "string" ? node.value : staticTemplate(node);
}

function isImportMeta(node) {
	return node?.type === "MetaProperty" && node.meta.name === "import" && node.property.name === "meta";
}

function memberPropertyName(node) {
	return node.computed ? staticString(node.property) : staticName(node.property);
}

function patternPropertyName(property) {
	if (property.type !== "Property") {
		return;
	}
	return property.computed ? staticString(property.key) : staticName(property.key);
}

function patternBindingName(value) {
	if (value?.type === "Identifier") {
		return value.name;
	}
	return value?.type === "AssignmentPattern" && value.left.type === "Identifier" ? value.left.name : undefined;
}

function isEnvRootIdentifier(context, node, seen) {
	const binding = variable(context, node);
	const definition = binding?.defs[0];
	if (!definition || definition.type !== "Variable" || definition.node.id.type !== "Identifier" || seen.has(binding)) {
		return false;
	}
	seen.add(binding);
	return isEnvRoot(context, definition.node.init, seen);
}

function isDirectEnvRoot(context, node) {
	return isImportMeta(node) || reference(context, node)?.global === "process";
}

function isEnvRoot(context, node, seen = new Set()) {
	if (!node) {
		return false;
	}
	if (isDirectEnvRoot(context, node)) {
		return true;
	}
	return node.type === "Identifier" ? isEnvRootIdentifier(context, node, seen) : false;
}

function isEnvMember(context, node, seen) {
	return node?.type === "MemberExpression" && memberPropertyName(node) === "env" && isEnvRoot(context, node.object, seen);
}

function isProcessEnv(context, node) {
	return reference(context, node)?.global === "process.env";
}

function isDestructuredEnvDefinition(context, definition, seen) {
	const property = definition.node.id.properties.find((entry) => entry.type === "Property" && patternBindingName(entry.value) === definition.name.name);
	return patternPropertyName(property ?? {}) === "env" && isEnvRoot(context, definition.node.init, seen);
}

function isEnvIdentifier(context, node, seen) {
	const binding = variable(context, node);
	const definition = binding?.defs[0];
	if (!definition || definition.type !== "Variable" || seen.has(binding)) {
		return false;
	}
	seen.add(binding);
	return definition.node.id.type === "ObjectPattern"
		? isDestructuredEnvDefinition(context, definition, seen)
		: isEnvObject(context, definition.node.init, seen);
}

function isEnvObject(context, node, seen = new Set()) {
	if (!node) {
		return false;
	}
	if (isEnvMember(context, node, seen) || isProcessEnv(context, node)) {
		return true;
	}
	return node.type === "Identifier" ? isEnvIdentifier(context, node, seen) : false;
}

function isEffectConfigPath(segments) {
	return segments?.[0] === "Config" || (segments?.[0] === "*" && segments[1] === "Config");
}

function isEffectRootConfig(binding) {
	return binding?.source === "effect" && isEffectConfigPath(binding.path);
}

function isEffectConfigBinding(binding) {
	return binding?.source === "effect/Config" || isEffectRootConfig(binding);
}

function isConfigCallee(context, callee) {
	const binding = reference(context, callee);
	return isEffectConfigBinding(binding) || (typeof binding?.global === "string" && binding.global.startsWith("Config."));
}

function checkObjectPattern(context, pattern, source) {
	if (pattern.type !== "ObjectPattern" || !isEnvObject(context, source)) {
		return;
	}
	for (const property of pattern.properties) {
		if (isForbiddenEnvName(patternPropertyName(property))) {
			context.report({ node: property, messageId: "violation" });
		}
	}
}

export default rule("Do not use NEXT_PUBLIC_ environment variables; use VITE_ for public client env or unprefixed server env.", (context) => ({
	MemberExpression(node) {
		if (isEnvObject(context, node.object) && isForbiddenEnvName(memberPropertyName(node))) {
			context.report({ node, messageId: "violation" });
		}
	},
	VariableDeclarator(node) {
		checkObjectPattern(context, node.id, node.init);
	},
	AssignmentExpression(node) {
		checkObjectPattern(context, node.left, node.right);
	},
	CallExpression(node) {
		if (isConfigCallee(context, node.callee) && isForbiddenEnvName(staticString(node.arguments[0]))) {
			context.report({ node, messageId: "violation" });
		}
	},
}));
