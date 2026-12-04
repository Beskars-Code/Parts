import reference from "../../ast/reference.mjs";
import staticName from "../../ast/static-name.mjs";
import variable from "../../ast/variable.mjs";
import rule from "../../rule.mjs";

const bannedViewTransitions = new Set(["ViewTransition", "unstable_ViewTransition"]);

function report(context, node, binding) {
	if (binding?.source === "react" && bannedViewTransitions.has(binding.name)) {
		context.report({ node, messageId: "violation" });
	}
}

function staticTemplate(node) {
	return node?.type === "TemplateLiteral" && node.expressions.length === 0 ? node.quasis[0]?.value.cooked : undefined;
}

function literalName(node) {
	return node?.type === "Literal" && typeof node.value === "string" ? node.value : staticTemplate(node);
}

function propertyName(node, computed) {
	return computed ? literalName(node) : staticName(node);
}

function computedMemberBinding(context, node) {
	const name = node.computed ? literalName(node.property) : undefined;
	const object = name === undefined ? undefined : reference(context, node.object);
	return object?.source ? { source: object.source, name } : undefined;
}

function destructuredPattern(context, pattern, sourceNode) {
	if (pattern.type !== "ObjectPattern") {
		return;
	}
	const binding = reference(context, sourceNode);
	for (const property of pattern.properties) {
		if (property.type === "Property") {
			report(context, property, { source: binding?.source, name: propertyName(property.key, property.computed) });
		}
	}
}

function importSpecifier(context, node, specifier) {
	if (specifier.importKind !== "type") {
		report(context, specifier, { source: node.source.value, name: staticName(specifier.imported ?? specifier.local) });
	}
}

function importBindingSource(definition) {
	const declaration = definition.parent;
	return declaration.importKind === "type" || definition.node.importKind === "type" ? undefined : declaration.source.value;
}

function definitionSource(context, definition) {
	if (definition.type === "ImportBinding") {
		return importBindingSource(definition);
	}
	return definition.type === "Variable" ? reference(context, definition.node.init)?.source : undefined;
}

function jsxObjectSource(context, node) {
	if (node.type !== "JSXIdentifier") {
		return;
	}
	const binding = variable(context, node);
	const definition = binding?.defs[0];
	return definition ? definitionSource(context, definition) : undefined;
}

export default rule("Do not use React ViewTransition; use TanStack Router's defaultViewTransition instead.", (context) => ({
	ImportDeclaration(node) {
		if (node.importKind !== "type") {
			for (const specifier of node.specifiers) {
				importSpecifier(context, node, specifier);
			}
		}
	},
	ExportNamedDeclaration(node) {
		if (node.source && node.exportKind !== "type") {
			for (const specifier of node.specifiers) {
				importSpecifier(context, node, specifier);
			}
		}
	},
	MemberExpression: (node) => report(context, node, reference(context, node) ?? computedMemberBinding(context, node)),
	JSXMemberExpression: (node) => report(context, node, { source: jsxObjectSource(context, node.object), name: staticName(node.property) }),
	VariableDeclarator: (node) => destructuredPattern(context, node.id, node.init),
	AssignmentExpression: (node) => destructuredPattern(context, node.left, node.right),
}));
