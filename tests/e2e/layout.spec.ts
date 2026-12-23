// Browser scenarios of the layout: no page scrolls sideways and a wide line of code scrolls inside its own box.
import { expect, test } from "@playwright/test";

import { formerPages, guideOutputs, keptFiles } from "../../courses/ai-sdlc/site/build-config.ts";
import { stageOutput, stages } from "../../courses/ai-sdlc/site/guide/stages.ts";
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
          .locator(
            "h1, h2, .button, .bubble, .stages a, .flow-stages a, .switch a, .way-now, .chip, .node, .top li a",
          )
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

for (const file of ["index.html", "ai.html"]) {
  test(`the first screen of ${file} on a computer shows all seven stages`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(file);
    const stages = page.locator(".flow-stages > li h2");
    await expect(stages).toHaveCount(7);
    for (const stage of await stages.all()) await expect(stage).toBeInViewport({ ratio: 1 });
  });
}

test("the button to the next page of every stage is on the first screen of a computer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const { id } of stages) {
    await page.goto(stageOutput(id));
    await expect(page.locator("main .button"), id).toBeInViewport({ ratio: 1 });
  }
});

test("a way back goes from its stage to the earlier one over the circles, and is a line of text on a phone", async ({
  page,
}) => {
  const middleOf = async (id: string): Promise<number> =>
    page.locator(`#stage-${id} .dot`).evaluate((dot) => {
      const { left, right } = dot.getBoundingClientRect();
      return (left + right) / 2;
    });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("index.html");
  for (const [from, to] of [
    ["review", "code"],
    ["tests", "code"],
    ["support", "requirements"],
  ] as const) {
    const { left, right } = await page
      .locator(`#stage-${from} .stage-back`)
      .evaluate((arrow) => arrow.getBoundingClientRect().toJSON() as DOMRect);
    expect(Math.abs(left - (await middleOf(to))), from).toBeLessThan(3);
    expect(Math.abs(right - (await middleOf(from))), from).toBeLessThan(3);
  }
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.locator("#stage-tests .stage-back > span")).toHaveCSS("position", "static");
});

test("the longest name of a stage keeps to its column on a small computer", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("index.html");
  const wide = await page.locator(".flow-stages > li").evaluateAll((columns) =>
    columns
      .filter((column) => {
        const { right } = column.getBoundingClientRect();
        return [...column.querySelectorAll("h2, h2 a, .cell")].some(
          (block) => block.getBoundingClientRect().right > right + 1,
        );
      })
      .map(({ id }) => id),
  );
  expect(wide).toEqual([]);
});

test("the time and the price of a step are one line on a phone and two rows of a table on a computer", async ({
  page,
}) => {
  await page.goto("start.html");
  const topOf = async (cell: string): Promise<number> =>
    page
      .locator(`.stages > li:first-child ${cell} dd`)
      .evaluate((value) => value.getBoundingClientRect().top);
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(await topOf(".cell-price")).toBeGreaterThan((await topOf(".cell-time")) + 20);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addStyleTag({ content: LARGE_TEXT });
  expect(Math.abs((await topOf(".cell-price")) - (await topOf(".cell-time")))).toBeLessThan(2);
});

test("the header and the text start at one line", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const leftOf = async (selector: string): Promise<number> =>
    page.locator(selector).evaluate((block) => block.getBoundingClientRect().left);
  for (const [file, name] of [
    ["index.html", ".logo"],
    ["404.html", "header a"],
  ] as const) {
    await page.goto(file);
    expect(await leftOf(name), file).toBeCloseTo(await leftOf("h1"), 0);
  }
});

test("a line of code wider than a phone scrolls inside its box with the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("process/code.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  const wide = await page
    .locator("pre.bsl")
    .evaluateAll((blocks) =>
      blocks.findIndex(({ scrollWidth, clientWidth }) => scrollWidth > clientWidth),
    );
  expect(wide, "a block wider than its box").toBeGreaterThanOrEqual(0);
  const code = page.locator("pre.bsl").nth(wide);
  await code.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => code.evaluate(({ scrollLeft }) => scrollLeft)).toBeGreaterThan(0);
});
