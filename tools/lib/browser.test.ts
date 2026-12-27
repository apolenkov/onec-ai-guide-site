// После удаления типов скрипт должен работать в браузере.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

import { ESLint } from "eslint";

import { temporaryFolder } from "../../tests/helpers/temporary-folder.ts";
import { browserOutput, readBrowserJs, toBrowserJs } from "./browser.ts";

test("код для браузера: типы сняты, имя без .browser", () => {
  const js = toBrowserJs(
    "const total: number = [1, 2].reduce((sum: number, n: number) => sum + n, 0);\n",
  );
  assert.equal(js.trim(), "const total = [1, 2].reduce((sum, n) => sum + n, 0);");
  assert.equal(browserOutput("courses/x/slides/deck.browser.ts"), "courses/x/slides/deck.js");
});

test("источник браузера читается с диска и отдаётся без типов", async () => {
  const folder = await temporaryFolder("browser-read");
  const file = join(folder, "deck.browser.ts");
  await writeFile(file, "const total: number = [1, 2].length + 1;\nexport { total };\n", "utf8");
  assert.equal(readBrowserJs(file).trim(), "const total = [1, 2].length + 1;\nexport { total };");
});

test("сборка пишет в кеш, который линтер не читает", async () => {
  const root = join(import.meta.dirname, "../..");
  const eslint = new ESLint({ cwd: root });
  assert.equal(await eslint.isPathIgnored(join(root, ".cache/browser/tools/course/deck.js")), true);
});
