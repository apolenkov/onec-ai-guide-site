// Tests of browser.ts: the types of a browser source are stripped, the output name has no .browser,
// and the built .js next to .browser.ts does not break the structure linter.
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

test("собранный .js рядом с исходником не ломает линтер структуры", async () => {
  const root = join(import.meta.dirname, "../..");
  const eslint = new ESLint({ cwd: root });
  const filePath = join(root, "tools/course/deck.js");
  assert.equal(await eslint.isPathIgnored(filePath), true);
  const [result] = await eslint.lintText("console.log('built');\n", {
    filePath,
    warnIgnored: false,
  });
  assert.deepEqual(result?.messages ?? [], []);
});
