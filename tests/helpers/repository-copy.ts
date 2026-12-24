// A copy of the repository in a temporary folder: a script run there reads and writes only the copy.
import { spawnSync } from "node:child_process";
import { cp, symlink } from "node:fs/promises";
import path from "node:path";

import { ROOT } from "../../scripts/lib/site.ts";
import { temporaryFolder } from "./temporary-folder.ts";

const LOCAL = new Set([
  ".git",
  ".cache",
  ".worktrees",
  "node_modules",
  "coverage",
  "test-results",
  "playwright-report",
]);

/** Copies the files of the repository and links its installed packages; the calling test removes the copy. */
export async function repositoryCopy(prefix: string): Promise<string> {
  const copy = await temporaryFolder(prefix);
  await cp(ROOT, copy, {
    recursive: true,
    filter: (source) => !LOCAL.has(path.basename(source)),
  });
  await symlink(path.join(ROOT, "node_modules"), path.join(copy, "node_modules"), "dir");
  return copy;
}

/** Runs a script of scripts/ in the copy; gives its exit code and what it wrote to stderr. */
export function runScript(
  copy: string,
  name: string,
  ...options: string[]
): { status: number | null; errors: string } {
  const script = path.join(copy, "scripts", name);
  const run = spawnSync(process.execPath, [script, ...options], { cwd: copy, encoding: "utf8" });
  return { status: run.status, errors: run.stderr };
}
