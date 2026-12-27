import { expect, type Page, test } from "@playwright/test";
import axe from "axe-core";

import { formerPages, guideOutputs, keptFiles } from "../../courses/ai-sdlc/site/build-config.ts";
import { LARGE_TEXT, VIEWPORTS } from "../helpers/screens.ts";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const RUN = `axe
  .run(document, { runOnly: ${JSON.stringify(TAGS)}, elementRef: true, resultTypes: ["violations"] })
  .then(({ violations }) => violations.flatMap(({ id, nodes }) =>
    nodes.map(({ element }) => id + ": " + element.textContent.replace(/\\s+/g, " ").trim())))`;

async function violationsOf(page: Page, file: string, large: boolean): Promise<string[]> {
  await page.goto(file);
  if (large) await page.addStyleTag({ content: LARGE_TEXT });
  await page.locator("details").evaluateAll((blocks) => {
    blocks.forEach((block) => {
      block.setAttribute("open", "");
    });
  });
  await page.evaluate(axe.source);
  return page.evaluate<string[]>(RUN);
}

for (const { width, height, large } of VIEWPORTS) {
  for (const file of [...guideOutputs, ...keptFiles]) {
    test(`${file} has no accessibility violations at ${String(width)} px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      expect(await violationsOf(page, file, large)).toEqual([]);
    });
  }
}

test("a former address has no accessibility violations", async ({ page }) => {
  // Не загружаем скрипт перехода, иначе браузер сразу покинет страницу.
  await page.route("**/moved-page.js", (route) => route.abort());
  for (const { output } of formerPages.filter(({ output: file }) => !file.startsWith("docs/"))) {
    await page.goto(output);
    await page.evaluate(axe.source);
    expect.soft(await page.evaluate<string[]>(RUN), output).toEqual([]);
  }
});
