// Browser scenarios that run axe-core on every page: WCAG 2.0-2.2 A and AA, and its best practices.
import { expect, test } from "@playwright/test";
import axe from "axe-core";

import { listFiles } from "../../scripts/lib/site.ts";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

// Violations the site already has, as "rule: text of the element". A new one fails the test, and so does a
// fixed one until its line is removed. Add nothing here: fix the page.
const KNOWN: Readonly<Record<string, readonly string[]>> = {
  // This part of the chapter was cut before an h3, so h3 follows h1.
  "docs/measurement-03.html": ["heading-order: Стоимость без двойного учета"],
};

// The build puts soft hyphens (U+00AD) into long words; the names above are written without them.
const RUN = `axe
  .run(document, { runOnly: ${JSON.stringify(TAGS)}, elementRef: true, resultTypes: ["violations"] })
  .then(({ violations }) => violations.flatMap(({ id, nodes }) =>
    nodes.map(({ element }) => id + ": " + element.textContent.replace(/\\u00ad/g, "").replace(/\\s+/g, " ").trim())))`;

for (const file of await listFiles([".html"])) {
  test(`${file} has no accessibility violations except the known ones`, async ({ page }) => {
    await page.goto(file);
    await page.evaluate(axe.source);
    const found = await page.evaluate<string[]>(RUN);
    expect(found.sort()).toEqual(KNOWN[file] ?? []);
  });
}
