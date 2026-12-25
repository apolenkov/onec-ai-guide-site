// Browser scenarios of the layout: no page scrolls sideways and a wide line of code scrolls inside its own box.
import { expect, test } from "@playwright/test";

import { formerPages, guideOutputs, keptFiles } from "../../courses/ai-sdlc/site/build-config.ts";
import { stages } from "../../courses/ai-sdlc/site/guide/stages.ts";
import { LARGE_TEXT, slideOverflows, VIEWPORTS } from "../helpers/screens.ts";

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
            "h1, h2, .button, .bubble, .stages a, .flow-stages a, .switch a, .way-now, .chip, .node, .top li a, .jump a, .twin, .walk-head h3",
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
    for (const file of ["index.html#review", "start.html#step-2"]) {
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

for (const { width, height, large } of VIEWPORTS) {
  for (const deckPage of ["phone.html", "phone-checks.html", "phone-ai.html"]) {
    test(`every slide of the phone deck page ${deckPage} fits the width of the screen at ${String(width)} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(`courses/onec-learning/slides/${deckPage}`);
      if (large) await page.addStyleTag({ content: LARGE_TEXT });
      // Only the active slide has a box to overflow, so the document is measured once per slide.
      // A slide on a computer clips its own overflow, hence the width of the slide next to the width of the page.
      const measured = await slideOverflows(page);
      expect(measured.length, `${deckPage}: no slides`).toBeGreaterThan(0);
      for (const { id, pageOverflow, slideOverflow } of measured) {
        expect(pageOverflow, `${deckPage} ${id} at ${String(width)} px`).toBeLessThanOrEqual(0);
        expect(slideOverflow, `content is wider than its slide box: ${id}`).toBeLessThanOrEqual(1);
      }
    });
  }
}

// On a computer a slide is a fixed 720 px box with overflow hidden: text that grows past the
// height is cut off without any scrollbar, so the height of every slide needs its own check.
for (const deckPage of ["phone.html", "phone-checks.html", "phone-ai.html"]) {
  test(`every slide of the phone deck page ${deckPage} fits its height at 1440 px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`courses/onec-learning/slides/${deckPage}`);
    // A hidden slide has no box to overflow, so all slides are shown while measuring. They take
    // the display of the active slide: forcing another one would measure a layout nobody sees,
    // and the measure would land before the fonts settled if the fonts were still loading.
    const measured = await page.evaluate(async () => {
      await document.fonts.ready;
      const slides = [...document.querySelectorAll<HTMLElement>(".slide")];
      const active = slides.find((slide) => slide.classList.contains("active")) ?? slides[0];
      const shown = active === undefined ? "block" : getComputedStyle(active).display;
      const style = document.createElement("style");
      style.textContent = `.slide { display: ${shown} !important }`;
      document.head.append(style);
      return slides.map(({ id, clientHeight, scrollHeight }) => ({
        id,
        clientHeight,
        scrollHeight,
      }));
    });
    expect(measured.length, `${deckPage}: no slides`).toBeGreaterThan(0);
    for (const { id, clientHeight, scrollHeight } of measured) {
      expect(clientHeight, `${id}: a slide is a box of at most 720 px`).toBeGreaterThan(0);
      expect(clientHeight, `${id}: a slide is a box of at most 720 px`).toBeLessThanOrEqual(720);
      expect(
        scrollHeight - clientHeight,
        `a slide is taller than its 720 px box: ${id}`,
      ).toBeLessThanOrEqual(1);
    }
  });
}

// The picture slides of the way of a task carry the whole eight-step grid, so their fit gets
// its own named check next to the loop above: the section itself must not overflow its box.
for (const [file, ids] of [
  ["phone.html", ["s2"]],
  ["phone-ai.html", ["s12"]],
] as const) {
  test(`the slides ${ids.join(" and ")} of ${file} show all their rows at 1440 px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`courses/onec-learning/slides/${file}`);
    const measured = await page.evaluate(async (wanted: readonly string[]) => {
      await document.fonts.ready;
      const style = document.createElement("style");
      style.textContent = ".slide { display: block !important }";
      document.head.append(style);
      return wanted.map((id) => {
        const slide = document.getElementById(id);
        if (slide === null) throw new Error(`no slide ${id}`);
        return { id, clientHeight: slide.clientHeight, scrollHeight: slide.scrollHeight };
      });
    }, ids);
    for (const { id, clientHeight, scrollHeight } of measured) {
      expect(scrollHeight, `${file} ${id} spills out of its box`).toBeLessThanOrEqual(
        clientHeight + 1,
      );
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

test("under 75rem the picture is seven circles, and only the first and the last stage say what came", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("index.html");
  await expect(page.locator(".flow-stages h2 a:visible")).toHaveCount(stages.length);
  await expect(page.locator(".flow-cells:visible")).toHaveCount(0);
  for (const [index, { id }] of stages.entries()) {
    const came = page.locator(`.walk #${id} .walk-in`);
    await expect(came, id).toBeVisible({ visible: index === 0 || index === stages.length - 1 });
  }
});

test("the code of the stages fits its box on a phone with large text", async ({ page }) => {
  for (const [file, width] of [
    ["index.html", 320],
    ["index.html", 360],
    ["ai.html", 320],
    ["ai.html", 360],
  ] as const) {
    await page.setViewportSize({ width, height: 780 });
    await page.goto(file);
    await page.addStyleTag({ content: LARGE_TEXT });
    const wide = await page
      .locator("pre.bsl")
      .evaluateAll(
        (blocks) => blocks.filter((block) => block.scrollWidth > block.clientWidth).length,
      );
    expect(wide, `${file} at ${String(width)} px`).toBe(0);
  }
});

test("the note about a work nobody promises stands under the picture, and on a phone at its stage", async ({
  page,
}) => {
  await page.goto("ai.html");
  for (const [width, near] of [
    [1440, false],
    [360, true],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator(".flow .promise")).toBeVisible({ visible: !near });
    await expect(page.locator("#tests .promise-near")).toBeVisible({ visible: near });
  }
});

test("a way back goes from its stage to the earlier one over the circles, and is left out on a phone", async ({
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
  await expect(page.locator("#stage-tests .stage-back")).toBeHidden();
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

test("the numbers of the lessons of the course map stand in one line on a phone with large text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("courses/onec-learning/slides/index.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  const wrapped = await page.locator(".course-route li").evaluateAll((items) =>
    items
      .filter((item) => {
        const style = getComputedStyle(item, "::before");
        return parseFloat(style.height) > 2 * parseFloat(style.fontSize);
      })
      .map(({ textContent }) => textContent),
  );
  expect(wrapped, "a number of a lesson broke into two lines").toEqual([]);
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
});

test("a line of code wider than a phone scrolls inside its box with the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("start.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  const wide = await page
    .locator("pre.bsl")
    .evaluateAll((blocks) =>
      blocks.findIndex(({ scrollWidth, clientWidth }) => scrollWidth > clientWidth),
    );
  expect(wide, "a block wider than its box").toBeGreaterThanOrEqual(0);
  const code = page.locator("pre.bsl").nth(wide);
  // A closed block takes no focus, and an open step closes the others.
  await code.evaluate((block) => {
    for (let at = block.closest("details"); at; at = at.parentElement?.closest("details") ?? null)
      at.open = true;
  });
  await code.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => code.evaluate(({ scrollLeft }) => scrollLeft)).toBeGreaterThan(0);
});
