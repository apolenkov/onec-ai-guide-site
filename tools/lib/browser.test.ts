// Tests of browser.ts: the types of a browser source are stripped, the output name has no .browser,
// and a .js next to .browser.ts is an error because the build writes to .cache/browser.
import assert from "node:assert/strict";
import { join } from "node:path";
import test from "node:test";

import { ESLint } from "eslint";

import { browserOutput, toBrowserJs } from "./browser.ts";

test("код для браузера: типы сняты, имя без .browser", () => {
  const js = toBrowserJs(
    "const total: number = [1, 2].reduce((sum: number, n: number) => sum + n, 0);\n",
  );
  assert.equal(js.trim(), "const total = [1, 2].reduce((sum, n) => sum + n, 0);");
  assert.equal(browserOutput("courses/x/slides/deck.browser.ts"), "courses/x/slides/deck.js");
});

test("файл .js рядом с исходником отклоняет линтер структуры, сборка пишет в кеш", async () => {
  const root = join(import.meta.dirname, "../..");
  const eslint = new ESLint({ cwd: root });
  const beside = join(root, "tools/course/deck.js");
  const [result] = await eslint.lintText("console.log('built');\n", { filePath: beside });
  assert.ok(result?.messages.some((m) => m.ruleId === "project-structure/folder-structure"));
  assert.equal(await eslint.isPathIgnored(join(root, ".cache/browser/tools/course/deck.js")), true);
});
