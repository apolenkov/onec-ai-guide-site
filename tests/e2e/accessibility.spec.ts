// Browser scenarios that run axe-core on every page: WCAG 2.0-2.2 A and AA, and its best practices.
import { expect, test } from "@playwright/test";
import axe from "axe-core";

import { listFiles } from "../../scripts/lib/site.ts";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

// Violations the site already has, as "rule: text of the element". A new one fails the test, and so does a
// fixed one until its line is removed. Add nothing here: fix the page.
const KNOWN: Readonly<Record<string, readonly string[]>> = {
  // The page has no styles: its list links are 18 px high and stand closer than 24 px.
  "404.html": [
    "target-size: Архивная карта",
    "target-size: Порядок работы команды",
    "target-size: Презентация",
    "target-size: Сравнение вариантов",
  ],
  // This part of the chapter was cut before an h3, so h3 follows h1.
  "docs/measurement-03.html": ["heading-order: Стоимость без двойного учета"],
};

const RUN = `axe
  .run(document, { runOnly: ${JSON.stringify(TAGS)}, elementRef: true, resultTypes: ["violations"] })
  .then(({ violations }) => violations.flatMap(({ id, nodes }) =>
    nodes.map(({ element }) => id + ": " + element.textContent.replace(/\\s+/g, " ").trim())))`;

for (const file of await listFiles([".html"])) {
  test(`${file} has no accessibility violations except the known ones`, async ({ page }) => {
    await page.goto(file);
    await page.evaluate(axe.source);
    const found = await page.evaluate<string[]>(RUN);
    expect(found.sort()).toEqual(KNOWN[file] ?? []);
  });
}
