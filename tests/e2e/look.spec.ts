// Browser measures of the look: sizes of text, headings, length of lines, borders of controls, first screens.
import { expect, type Locator, type Page, test } from "@playwright/test";

import { listFiles, staysOpen } from "../../scripts/lib/site.ts";

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const VIEWPORTS = [DESKTOP, PHONE];

/** The page for an unknown address has no styles of its own yet. */
const pages = (await listFiles([".html"])).filter((file) => file !== "404.html" && staysOpen(file));

interface TextLook {
  sizes: number[];
  weights: number[];
}

/** The size and the weight of every element that shows text of its own. */
function textLook(): TextLook {
  const styles = [...document.querySelectorAll("body *")]
    .filter((element) =>
      [...element.childNodes].some((node) => node.nodeType === 3 && node.nodeValue?.trim()),
    )
    .filter((element) => element.checkVisibility())
    .map((element) => getComputedStyle(element));
  return {
    sizes: styles.map(({ fontSize }) => Number.parseFloat(fontSize)),
    weights: styles.map(({ fontWeight }) => Number(fontWeight)),
  };
}

test("all pages together have at most eight sizes and four weights of text, from 13 px", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const looks: TextLook[] = [];
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    for (const file of pages) {
      await page.goto(file);
      looks.push(await page.evaluate(textLook));
    }
  }
  const sizes = [...new Set(looks.flatMap((look) => look.sizes))].sort((a, b) => a - b);
  const weights = [...new Set(looks.flatMap((look) => look.weights))].sort((a, b) => a - b);
  expect(sizes.length, String(sizes)).toBeLessThanOrEqual(8);
  expect(sizes[0]).toBeGreaterThanOrEqual(13);
  expect(weights.length, String(weights)).toBeLessThanOrEqual(4);
});

async function sizesOf(headings: Locator): Promise<number[]> {
  return headings.evaluateAll((elements) =>
    elements.map((element) => Number.parseFloat(getComputedStyle(element).fontSize)),
  );
}

test("on a phone the first heading has one size on every page and is larger than the second", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  const first = new Set<number>();
  for (const file of pages) {
    await page.goto(file);
    const [size = 0] = await sizesOf(page.locator("h1"));
    first.add(size);
    for (const second of await sizesOf(page.locator("h2")))
      expect.soft(second, file).toBeLessThan(size);
  }
  expect([...first]).toHaveLength(1);
});

interface Line {
  length: number;
  text: string;
}

/** The longest line of the paragraphs, list items and quotes that a page shows. */
function longestLine(): Line {
  const range = document.createRange();
  let longest: Line = { length: 0, text: "" };
  const linesOf = (element: Element): string[] => {
    const lines = new Map<number, string>();
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.nodeValue ?? "";
      for (const { index, 0: word } of text.matchAll(/\S+\s*/gu)) {
        range.setStart(node, index);
        range.setEnd(node, index + word.trimEnd().length);
        const { bottom } = range.getBoundingClientRect();
        const line = [...lines.keys()].find((place) => Math.abs(place - bottom) < 8) ?? bottom;
        lines.set(line, (lines.get(line) ?? "") + word.replace(/\s+/gu, " "));
      }
    }
    return [...lines.values()];
  };
  document.querySelectorAll("main :is(p, li, blockquote)").forEach((element) => {
    if (!element.checkVisibility() || element.querySelector("p, li, details") !== null) return;
    linesOf(element).forEach((line) => {
      const text = line.trim();
      if (text.length > longest.length) longest = { length: text.length, text };
    });
  });
  return longest;
}

test("a line of the main text holds at most 80 characters", async ({ page }) => {
  test.setTimeout(120_000);
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    for (const file of pages) {
      await page.goto(file);
      await page.locator("details").evaluateAll((blocks) => {
        blocks.forEach((block) => {
          block.removeAttribute("name");
          block.setAttribute("open", "");
        });
      });
      const { length, text } = await page.evaluate(longestLine);
      expect.soft(length, `${file}, ${String(viewport.width)} px: ${text}`).toBeLessThanOrEqual(80);
    }
  }
});

/** The contrast of the border of a control with the colour it is filled with or stands on. */
function borderContrast(control: Element): number {
  const channels = (color: string): number[] => (color.match(/[\d.]+/gu) ?? []).map(Number);
  const luminance = (color: string): number => {
    const [red = 0, green = 0, blue = 0] = channels(color).map((value) => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const surfaceOf = (element: Element | null): string => {
    if (element === null) return "rgb(255, 255, 255)";
    const { backgroundColor } = getComputedStyle(element);
    return channels(backgroundColor)[3] === 0 ? surfaceOf(element.parentElement) : backgroundColor;
  };
  const border = luminance(getComputedStyle(control).borderTopColor);
  const surface = luminance(surfaceOf(control));
  return (Math.max(border, surface) + 0.05) / (Math.min(border, surface) + 0.05);
}

const CONTROLS: readonly (readonly [file: string, selector: string])[] = [
  ["index.html", ".course-back"],
  ["docs/decision.html", ".course-back:visible, .course-footer [rel='prev'], .course-panel"],
  ["practice.html", ".course-back, .course-footer [rel='prev'], .guide-steps, .demo-field label"],
];

test("the border of a control has a contrast of 3 to 1 with its background", async ({ page }) => {
  await page.setViewportSize(PHONE);
  for (const [file, selector] of CONTROLS) {
    await page.goto(file);
    const controls = await page.locator(selector).all();
    expect(controls.length, file).toBeGreaterThan(0);
    for (const control of controls)
      expect.soft(await control.evaluate(borderContrast), file).toBeGreaterThanOrEqual(3);
  }
});

const LISTS: readonly (readonly [file: string, selector: string])[] = [
  ["index.html", ".process-group li a, .route li a, .course-library-grid li > a"],
  ["journey.html", ".course-panel a, .stage[open] li > a"],
  ["docs/tools.html", ".course-panel a"],
  ["practice.html", ".course-panel a, .guide-library a"],
];

async function expectTargets(page: Page, selector: string): Promise<void> {
  const heights = await page
    .locator(selector)
    .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(0);
  expect(Math.min(...heights), selector).toBeGreaterThanOrEqual(24);
}

for (const viewport of VIEWPORTS) {
  test(`a link in a list is at least 24 px high at ${String(viewport.width)} px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const [file, selector] of LISTS) {
      await page.goto(file);
      await page.locator("details:not(.stage)").evaluateAll((blocks) => {
        blocks.forEach((block) => {
          block.setAttribute("open", "");
        });
      });
      await expectTargets(page, selector);
    }
  });

  test(`the question of the example is on the first screen at ${String(viewport.width)} px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("practice.html");
    await expect(page.locator('input[name="lesson-answer"]').first()).toBeInViewport({ ratio: 1 });
  });
}

test("on a phone the rows of a table stand one under another with the names of their cells", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto("docs/sdlc-research.html");
  const table = page.locator(".table-rows").first();
  const cells = table.locator("tbody tr").first().locator("td");
  const [first, second] = [await cells.nth(0).boundingBox(), await cells.nth(1).boundingBox()];
  expect(second?.y).toBeGreaterThanOrEqual((first?.y ?? 0) + (first?.height ?? 0) - 1);
  await expect(cells.nth(1)).toHaveAttribute("data-label", /\S/);
  await expect(page.locator(".code-scroll-hint")).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("on a phone a table scrolls inside its box", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("docs/sdlc-research.html");
    const inside = await page
      .locator(".table-wrap")
      .first()
      .evaluate((box) => box.scrollWidth > box.clientWidth);
    expect(inside).toBe(true);
  });
});
