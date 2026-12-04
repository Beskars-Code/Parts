import lintStructure from "./scan.mjs";

const isTemplateRoot = process.argv.slice(2).includes("--template-root");
const diagnostics = lintStructure(process.cwd(), { templateRoot: isTemplateRoot });
for (const diagnostic of diagnostics) {
	process.stderr.write(`${diagnostic}\n`);
}
process.stdout.write(`Structure: ${diagnostics.length} warnings (maximum 0).\n`);
process.exitCode = diagnostics.length === 0 ? 0 : 1;
