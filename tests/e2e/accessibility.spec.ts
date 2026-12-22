// Browser scenarios that run axe-core on every page: WCAG 2.0-2.2 A and AA, and its best practices.
// Every stage of the map and every step of the practice is opened, and so is every closed block.
import { expect, type Page, test } from "@playwright/test";
import axe from "axe-core";

import { listFiles } from "../../scripts/lib/site.ts";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

// Violations the site already has, as "rule: text of the element". A new one fails the test, and so does a
// fixed one until its line is removed. Add nothing here: fix the page.
const KNOWN: Readonly<Record<string, readonly string[]>> = {
  // This part of the chapter was cut before an h3, so h3 follows h1.
  "docs/measurement-03.html": ["heading-order: Стоимость без двойного учета"],
};

/** The places of a page that are shown one at a time. */
const VIEWS: Readonly<Record<string, readonly string[]>> = {
  "journey.html": [
    "#requirements",
    "#design",
    "#code",
    "#review",
    "#tests",
    "#delivery",
    "#support",
  ],
  "practice.html": ["#experience", "#choice", "#workflow"],
};

const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 320, height: 640 },
];

// The build puts soft hyphens (U+00AD) into long words; the names above are written without them.
const RUN = `axe
  .run(document, { runOnly: ${JSON.stringify(TAGS)}, elementRef: true, resultTypes: ["violations"] })
  .then(({ violations }) => violations.flatMap(({ id, nodes }) =>
    nodes.map(({ element }) => id + ": " + element.textContent.replace(/\\u00ad/g, "").replace(/\\s+/g, " ").trim())))`;

/** Opens every closed block but the stages, which follow the address. A shared name lets only one be open. */
async function openBlocks(page: Page): Promise<void> {
  await page.locator("details:not(.stage)").evaluateAll((blocks) => {
    blocks.forEach((block) => {
      block.removeAttribute("name");
      block.setAttribute("open", "");
    });
  });
}

const places = (await listFiles([".html"])).flatMap((file) =>
  (VIEWS[file] ?? [""]).map((view) => ({ file, view })),
);

for (const viewport of VIEWPORTS) {
  for (const { file, view } of places) {
    test(`${file}${view} has no accessibility violations except the known ones at ${String(viewport.width)} px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto(file + view);
      if (view !== "") await expect(page.locator(view)).toBeVisible();
      await openBlocks(page);
      await page.evaluate(axe.source);
      const found = await page.evaluate<string[]>(RUN);
      expect(found.sort()).toEqual(KNOWN[file] ?? []);
    });
  }
}
