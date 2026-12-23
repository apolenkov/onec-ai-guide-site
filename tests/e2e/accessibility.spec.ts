// Browser scenarios that run axe-core on every page: WCAG 2.0-2.2 A and AA, and its best practices.
// Every stage of the map and every step of the practice is opened, and so is every closed block.
import { expect, type Page, test } from "@playwright/test";
import axe from "axe-core";

import { listFiles, staysOpen } from "../../scripts/lib/site.ts";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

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

const RUN = `axe
  .run(document, { runOnly: ${JSON.stringify(TAGS)}, elementRef: true, resultTypes: ["violations"] })
  .then(({ violations }) => violations.flatMap(({ id, nodes }) =>
    nodes.map(({ element }) => id + ": " + element.textContent.replace(/\\s+/g, " ").trim())))`;

/** Opens every closed block but the stages, which follow the address. A shared name lets only one be open. */
async function openBlocks(page: Page): Promise<void> {
  await page.locator("details:not(.stage)").evaluateAll((blocks) => {
    blocks.forEach((block) => {
      block.removeAttribute("name");
      block.setAttribute("open", "");
    });
  });
}

const places = (await listFiles([".html"]))
  .filter(staysOpen)
  .flatMap((file) => (VIEWS[file] ?? [""]).map((view) => ({ file, view })));

for (const viewport of VIEWPORTS) {
  for (const { file, view } of places) {
    test(`${file}${view} has no accessibility violations at ${String(viewport.width)} px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto(file + view);
      if (view !== "") await expect(page.locator(view)).toBeVisible();
      await openBlocks(page);
      await page.evaluate(axe.source);
      const found = await page.evaluate<string[]>(RUN);
      expect(found).toEqual([]);
    });
  }
}
