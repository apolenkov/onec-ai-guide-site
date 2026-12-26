// Запускаем скрипты на временной копии, чтобы не менять рабочие файлы.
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

/** Пакеты подключаем ссылкой из рабочей копии. */
export async function repositoryCopy(prefix: string): Promise<string> {
  const copy = await temporaryFolder(prefix);
  await cp(ROOT, copy, {
    recursive: true,
    filter: (source) => !LOCAL.has(path.basename(source)),
  });
  await symlink(path.join(ROOT, "node_modules"), path.join(copy, "node_modules"), "dir");
  return copy;
}

export function runScript(
  copy: string,
  name: string,
  ...options: string[]
): { status: number | null; errors: string } {
  const script = path.join(copy, "scripts", name);
  const run = spawnSync(process.execPath, [script, ...options], { cwd: copy, encoding: "utf8" });
  return { status: run.status, errors: run.stderr };
}
