// Browser scenarios with the large text of a phone: nothing is cut, covered, laid over other text or wider than the screen.
import { expect, type Page, test } from "@playwright/test";

import { listFiles } from "../../scripts/lib/site.ts";
import { enlarge, faults, LAYOUT_SCRIPT, type TextMode } from "../helpers/text-layout.ts";

const HEIGHT = 780;
const WIDTHS = [320, 360, 390, 412];
const MODES: readonly TextMode[] = ["text", "adjust", "root"];
const SCALES = [1, 1.3, 1.6, 2];
const VIEWS = WIDTHS.flatMap((width) =>
  MODES.flatMap((mode) => SCALES.map((scale) => ({ width, mode, scale }))),
);

test.use({ isMobile: true, hasTouch: true });

/** Every fault of the page once, with the first size of the screen and of the text that shows it. */
async function faultsOf(page: Page): Promise<string[]> {
  const found = new Map<string, string>();
  for (const { width, mode, scale } of VIEWS) {
    await page.setViewportSize({ width, height: HEIGHT });
    await page.evaluate(enlarge(mode, scale));
    const place = `${String(width)} px, ${mode} ${String(scale)}`;
    const names = await page.evaluate<string[]>(faults(scale));
    names.filter((fault) => !found.has(fault)).forEach((fault) => found.set(fault, place));
  }
  return Array.from(found, ([fault, place]) => `${place}: ${fault}`);
}

for (const file of await listFiles([".html"])) {
  test(`${file} keeps its layout with large text on a phone`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(file);
    await page.addScriptTag({ content: LAYOUT_SCRIPT });
    expect(await faultsOf(page)).toEqual([]);
  });
}
