import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export interface TemporaryFixtureScope {
	readonly createProject: () => string;
	readonly writeFixture: (root: string, relativePath: string, content: string) => string;
	readonly cleanup: () => void;
}

export function createTempFixtureScope(prefix: string): TemporaryFixtureScope {
	const roots: string[] = [];

	return {
		createProject() {
			const directory = mkdtempSync(path.join(os.tmpdir(), prefix));
			roots.push(directory);
			return directory;
		},
		writeFixture(root, relativePath, content) {
			const target = path.join(root, relativePath);
			mkdirSync(path.dirname(target), { recursive: true });
			writeFileSync(target, content, "utf8");
			return target;
		},
		cleanup() {
			while (roots.length > 0) {
				const directory = roots.pop();
				if (directory !== undefined) {
					rmSync(directory, { recursive: true, force: true });
				}
			}
		},
	};
}
