// Tests of browser.ts: the types of a browser source are stripped, the output name has no .browser,
// and the build writes to .cache/browser, which the linter does not read. The private workspace also
// checked the build folder with its structure linter; this repository has no such plugin — built page
// scripts are committed in the root on purpose and are guarded by npm run check:site — so only the
// cache rule is asserted here.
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

test("сборка пишет в кеш, который линтер не читает", async () => {
  const root = join(import.meta.dirname, "../..");
  const eslint = new ESLint({ cwd: root });
  assert.equal(await eslint.isPathIgnored(join(root, ".cache/browser/tools/course/deck.js")), true);
});
