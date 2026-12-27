import { expect, type Page, test } from "@playwright/test";

import { publishedFiles } from "../../courses/ai-sdlc/site/build-config.ts";

const widths = [360, 768, 1200, 1440, 1512, 1728, 1920];
const files = [...publishedFiles].filter((file) => file.endsWith(".html"));

function splitWords() {
  const words: string[] = [];
  const code: string[] = [];
  const range = document.createRange();

  function hidden(element: Element): boolean {
    const box = element.getBoundingClientRect();
    if (box.width === 1 && box.height === 1) return true;
    return element.parentElement ? hidden(element.parentElement) : false;
  }

  function broken(node: Node, match: RegExpExecArray, parent: Element) {
    range.setStart(node, match.index);
    range.setEnd(node, match.index + match[0].length);
    const boxes = [...range.getClientRects()];
    const lines = new Set(boxes.map((box) => box.top)).size;
    // Chromium gives each automatic hyphen its own rectangle on the preceding line.
    if (getComputedStyle(parent).hyphens === "auto" && boxes.length === lines * 2 - 1) return false;
    return lines > 1;
  }

  function allowsWrapping(parent: Element) {
    return parent.closest("code, pre, .code") && getComputedStyle(parent).overflowWrap !== "normal";
  }

  function inspect(node: Node) {
    const parent = node.parentElement;
    if (!parent?.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return;
    if (hidden(parent)) return;
    const target = allowsWrapping(parent) ? code : words;
    const matches = (node.textContent ?? "").matchAll(/[\p{L}\p{M}\p{N}]+/gu);
    const splits = [...matches].filter((match) => broken(node, match, parent));
    target.push(...splits.map((match) => match[0]));
  }

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) inspect(walker.currentNode);
  return { words, code };
}

async function checkWidth(page: Page, file: string, width: number) {
  await page.setViewportSize({ width, height: 900 });
  const label = file + " " + String(width);
  const { words, code } = await page.evaluate(splitWords);
  if (code.length) await test.info().attach(label, { body: JSON.stringify(code) });
  expect.soft(words, label).toEqual([]);
  if (width < 1200 || !["index.html", "ai.html"].includes(file)) return;
  const centers = await page.locator(".flow-stages .dot").evaluateAll((dots) =>
    dots.map((dot) => {
      const { top, height } = dot.getBoundingClientRect();
      return top + height / 2;
    }),
  );
  expect.soft(centers, label).toHaveLength(7);
  expect.soft(new Set(centers).size, label + JSON.stringify(centers)).toBe(1);
}

test("visible words stay whole and stage circles share a center line", async ({ page }) => {
  await page.route("**/moved-page.js", (route) => route.abort());
  for (const file of files) {
    await page.goto(file);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    for (const width of widths) await checkWidth(page, file, width);
  }
});
