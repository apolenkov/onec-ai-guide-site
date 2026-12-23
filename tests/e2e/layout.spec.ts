// Browser scenarios of the layout: no page scrolls sideways and a wide line of code scrolls inside its own box.
import { expect, test } from "@playwright/test";

import { formerPages, guideOutputs, keptFiles } from "../../courses/ai-sdlc/site/build-config.ts";
import { LARGE_TEXT, VIEWPORTS } from "../helpers/screens.ts";

const files = [
  ...guideOutputs,
  ...keptFiles,
  ...formerPages.slice(0, 1).map(({ output }) => output),
];

for (const { width, height, large } of VIEWPORTS) {
  test.describe(`at ${String(width)} px`, () => {
    test.use({ viewport: { width, height } });

    for (const file of files) {
      test(`${file} fits the width of the screen`, async ({ page }) => {
        await page.route("**/moved-page.js", (route) => route.abort());
        await page.goto(file);
        if (large) await page.addStyleTag({ content: LARGE_TEXT });
        const wide = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(wide).toBeLessThanOrEqual(0);
        const outside = await page
          .locator("h1, h2, .button, .bubble, .stages a")
          .evaluateAll((blocks) =>
            blocks
              .filter((block) => {
                const { left, right } = block.getBoundingClientRect();
                return left < 0 || right > document.documentElement.clientWidth + 1;
              })
              .map(({ textContent }) => textContent),
          );
        expect(outside).toEqual([]);
      });
    }
  });
}

for (const { width, height, large } of VIEWPORTS) {
  test(`the sign of a changed line is inside its box at ${String(width)} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const file of ["process/review.html", "start.html"]) {
      await page.goto(file);
      if (large) await page.addStyleTag({ content: LARGE_TEXT });
      const signs = await page
        .locator(".code ins:visible, .code del:visible")
        .evaluateAll((lines) =>
          lines.map((line) => {
            const { content, left, textIndent } = getComputedStyle(line, "::before");
            const start =
              line.getBoundingClientRect().left + parseFloat(left) + parseFloat(textIndent);
            return {
              content,
              room: start - (line.closest("pre")?.getBoundingClientRect().left ?? 0),
            };
          }),
        );
      expect(signs.length).toBeGreaterThan(0);
      for (const { content, room } of signs) {
        expect(content).toMatch(/[+−]/u);
        expect(room).toBeGreaterThanOrEqual(0);
      }
    }
  });
}

test("the first screen of the home page on a computer shows all seven stages", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("index.html");
  const stages = page.locator(".stages > li h2");
  await expect(stages).toHaveCount(7);
  for (const stage of await stages.all()) await expect(stage).toBeInViewport({ ratio: 1 });
});

test("the longest name of a stage keeps to its column on a small computer", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("index.html");
  const wide = await page.locator(".stages > li").evaluateAll((columns) =>
    columns
      .filter((column) => {
        const { right } = column.getBoundingClientRect();
        return [...column.querySelectorAll("h2, h2 a, dl > div")].some(
          (block) => block.getBoundingClientRect().right > right + 1,
        );
      })
      .map(({ id }) => id),
  );
  expect(wide).toEqual([]);
});

test("a line of code wider than a phone scrolls inside its box with the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("process/code.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  const code = page.locator("pre.bsl").first();
  await code.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => code.evaluate(({ scrollLeft }) => scrollLeft)).toBeGreaterThan(0);
});
