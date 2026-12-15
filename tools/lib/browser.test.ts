// Tests of browser.ts: the types of a browser source are stripped, the output name has no .browser.
import assert from "node:assert/strict";
import test from "node:test";

import { browserOutput, toBrowserJs } from "./browser.ts";

test("код для браузера: типы сняты, имя без .browser", () => {
  const js = toBrowserJs(
    "const total: number = [1, 2].reduce((sum: number, n: number) => sum + n, 0);\n",
  );
  assert.equal(js.trim(), "const total = [1, 2].reduce((sum, n) => sum + n, 0);");
  assert.equal(browserOutput("courses/x/slides/deck.browser.ts"), "courses/x/slides/deck.js");
});
