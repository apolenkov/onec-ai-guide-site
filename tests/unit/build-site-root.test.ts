// Проверяем настоящий корень репозитория в том же процессе, что и тест.
// При расхождении со сборкой scripts/build-site.ts с флагом --check задаёт код выхода 1.
import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import { ROOT } from "../../scripts/lib/site.ts";

const loadCheck = async (): Promise<void> => {
  await import(pathToFileURL(path.join(ROOT, "scripts", "build-site.ts")).href);
};

test("the check as a program leaves the exit code alone: the root matches the build", async () => {
  process.argv.push("--check");
  try {
    await loadCheck();
  } finally {
    process.argv.pop();
  }
  assert.equal(process.exitCode, undefined);
});
