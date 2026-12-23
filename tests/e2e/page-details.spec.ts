// Browser scenarios for the frame of every page: one vertical for the heading and the text, whole terms, wide spacing
// of letters, printing and the page for an unknown address.
import { expect, type Page, test } from "@playwright/test";

import { listFiles, staysOpen } from "../../scripts/lib/site.ts";

const NOT_FOUND = "404.html";
const pages = (await listFiles([".html"])).filter(staysOpen);
const chapters = pages.filter((file) => file.includes("/") && !file.startsWith("training/"));

/** The left edge of the letters of the heading and of every paragraph that starts at the edge of the page. */
const EDGES = `(() => {
  const left = (element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getClientRects()[0]?.left ?? NaN;
  };
  const sheet = document.querySelector("main");
  return {
    heading: left(document.querySelector("h1")),
    texts: [...sheet.querySelectorAll(":scope > p:not(.chapter-start), :scope > h2, :scope > h3")].map(left),
    gap: document.querySelector("header.chapter-hero").getBoundingClientRect().top - sheet.getBoundingClientRect().top,
  };
})()`;

for (const width of [390, 1440]) {
  test(`the heading and the text of every chapter stand on one vertical at ${String(width)} px`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    let compared = 0;
    for (const file of chapters) {
      await page.goto(file);
      const { heading, texts, gap } = await page.evaluate<{
        heading: number;
        texts: number[];
        gap: number;
      }>(EDGES);
      const moved = texts.filter((left) => Math.abs(left - heading) > 1);
      expect.soft(moved, file).toEqual([]);
      // Nothing but the padding of the sheet stands above the first line.
      expect.soft(gap, file).toBeLessThanOrEqual(32);
      compared += texts.length;
    }
    expect(compared).toBeGreaterThan(chapters.length);
  });
}

/** Terms and times on more than one line, and lines of a heading that start with a dot. */
const BROKEN = `(() => {
  const range = document.createRange();
  const lineOf = (node, start, end) => {
    range.setStart(node, start);
    range.setEnd(node, end);
    return [...range.getClientRects()].filter(({ width }) => width > 0).map(({ top, height }) => top + height / 2);
  };
  const nodes = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const found = [];
    while (walker.nextNode()) if (walker.currentNode.parentElement.checkVisibility()) found.push(walker.currentNode);
    return found;
  };
  const term = /AI-\\u2060?DLC|прайс-\\u2060?лист|\\d\\s(?:минут|час|дн|недел|месяц)/gu;
  const isCut = (lines) => Math.max(...lines) - Math.min(...lines) > 8;
  const terms = nodes(document.body)
    .filter((node) => !node.parentElement.closest("script, style, pre, code"))
    .flatMap((node) => [...node.data.matchAll(term)].map((found) => ({
      text: found[0], lines: lineOf(node, found.index, found.index + found[0].length),
    })));
  const dots = [...document.querySelectorAll("h1, h2, h3")].filter((heading) => {
    let last = -Infinity;
    return nodes(heading).some((node) => [...node.data].some((letter, index) => {
      const [line] = lineOf(node, index, index + 1);
      if (line === undefined || /\\s/u.test(letter)) return false;
      const starts = line > last + 8;
      last = line;
      return starts && letter === "·";
    }));
  });
  return {
    found: terms.length,
    broken: [
      ...terms.filter(({ lines }) => lines.length > 0 && isCut(lines)).map(({ text }) => text),
      ...dots.map((heading) => heading.textContent),
    ],
  };
})()`;

for (const width of [390, 1440]) {
  test(`terms and times stay on one line and no heading line starts with a dot at ${String(width)} px`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    let found = 0;
    for (const file of pages) {
      await page.goto(file);
      const result = await page.evaluate<{ found: number; broken: string[] }>(BROKEN);
      expect.soft(result.broken, file).toEqual([]);
      found += result.found;
    }
    expect(found).toBeGreaterThan(pages.length);
  });
}

test("a term split over two lines is found", async ({ page }) => {
  await page.setContent(
    '<h1 style="width: 5ch">Выбор <span>· продолжение</span></h1><p style="width: 4ch">AI-DLC</p>',
  );
  const { broken } = await page.evaluate<{ broken: string[] }>(BROKEN);
  expect(broken).toEqual(["AI-DLC", "Выбор · продолжение"]);
});

// The spacing of WCAG 1.4.12: a reader may set it, and nothing is cut.
const SPACING =
  "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }";

async function cutParts(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const name = document.querySelector(".course-name");
    const cut = name !== null && name.scrollWidth > name.clientWidth + 1;
    const wide = document.documentElement.scrollWidth > window.innerWidth;
    return [
      ...(cut ? ["the name of the course is cut"] : []),
      ...(wide ? ["scrolls sideways"] : []),
    ];
  });
}

test("every page fits 320 px, with the text spacing of a reader too", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const file of pages) {
    await page.goto(file);
    expect.soft(await cutParts(page), file).toEqual([]);
    await page.addStyleTag({ content: SPACING });
    expect.soft(await cutParts(page), `${file} with spacing`).toEqual([]);
  }
});

test("on paper a chapter has no bar over the text and its closed blocks are open", async ({
  page,
}) => {
  test.setTimeout(120_000);
  let blocks = 0;
  for (const file of chapters) {
    await page.goto(file);
    const closed = page.locator("main details:not([open]) > :not(summary)");
    const count = await closed.count();
    blocks += count;
    await page.emulateMedia({ media: "print" });
    await expect.soft(page.locator(".course-topbar"), file).toBeHidden();
    await expect.soft(page.locator(".course-panel"), file).toBeHidden();
    const hidden = await closed.evaluateAll(
      (parts) =>
        parts.filter((part) => !part.checkVisibility({ contentVisibilityAuto: true })).length,
    );
    expect.soft(hidden, file).toBe(0);
    await page.emulateMedia({ media: "screen" });
  }
  expect(blocks).toBeGreaterThan(0);
});

test("a missing address at any depth shows the look of the course and the way to the contents", async ({
  page,
}) => {
  for (const address of ["none.html", "docs/ai-dlc/none.html"]) {
    const response = await page.goto(address);
    expect(response?.status()).toBe(404);
    await expect(page.locator("main")).toHaveCSS("background-color", "rgb(255, 253, 248)");
    const contents = page.getByRole("link", { name: "Открыть оглавление" });
    await expect(contents).toHaveAttribute("href", /\/onec-ai-guide-site\/#library$/u);
  }
  await page.goto(NOT_FOUND);
  const heights = await page
    .locator("a")
    .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(0);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(24);
});
