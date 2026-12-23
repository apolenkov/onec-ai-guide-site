// Browser scenarios with the large text of a phone: nothing is cut, covered, laid over other text or wider than the screen.
import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, type Page, test } from "@playwright/test";

import { listFiles, ROOT, staysOpen } from "../../scripts/lib/site.ts";
import { enlarge, faults, jump, LAYOUT_SCRIPT, type TextMode } from "../helpers/text-layout.ts";

const HEIGHT = 780;
const NARROWEST = 320;
const WIDEST = 412;
const SMALL_PHONE = 360;
const COMMON_PHONE = 390;
const WIDTHS = [NARROWEST, SMALL_PHONE, COMMON_PHONE, WIDEST];
const MODES: readonly TextMode[] = ["text", "adjust", "root"];
const MEDIUM_TEXT = 1.3;
const LARGE_TEXT = 1.6;
const SCALES = [1, MEDIUM_TEXT, LARGE_TEXT, 2];
const TIMEOUT_MS = 120_000;
const VIEWS = WIDTHS.flatMap((width) =>
  MODES.flatMap((mode) => SCALES.map((scale) => ({ width, mode, scale }))),
);

/** The browser stops a page that changes its address too often, so the jumps take the edges of the sizes only. */
const JUMP_VIEWS = VIEWS.filter(
  ({ width, mode, scale }) =>
    mode === "text" && [NARROWEST, WIDEST].includes(width) && [1, 2].includes(scale),
);
const files = (await listFiles([".html"])).filter(staysOpen);

/** The places inside the pages that some page links to, as "file#id". */
async function linkedPlaces(): Promise<readonly string[]> {
  const lists = await Promise.all(
    files.map(async (file) => {
      const html = await readFile(path.join(ROOT, file), "utf8");
      return Array.from(html.matchAll(/\shref="(?![a-z]+:)([^"#?]*)(?:\?[^"#]*)?#([^"]+)"/gu)).map(
        ([, target = "", id = ""]) =>
          `${target === "" ? file : path.posix.join(path.posix.dirname(file), target)}#${id}`,
      );
    }),
  );
  return Array.from(new Set(lists.flat()));
}

const places = await linkedPlaces();

test.use({ isMobile: true, hasTouch: true });

/** Every fault of the page once, with the first size of the screen and of the text that shows it. */
async function faultsOf(
  page: Page,
  views: typeof VIEWS,
  look: (scale: number) => string,
): Promise<string[]> {
  const found = new Map<string, string>();
  for (const { width, mode, scale } of views) {
    await page.setViewportSize({ width, height: HEIGHT });
    await page.evaluate(enlarge(mode, scale));
    const place = `${String(width)} px, ${mode} ${String(scale)}`;
    const names = await page.evaluate<string[]>(look(scale));
    names.filter((fault) => !found.has(fault)).forEach((fault) => found.set(fault, place));
  }
  return Array.from(found, ([fault, place]) => `${place}: ${fault}`);
}

for (const file of files) {
  test(`${file} keeps its layout with large text on a phone`, async ({ page }) => {
    test.setTimeout(TIMEOUT_MS);
    await page.goto(file);
    await page.addScriptTag({ content: LAYOUT_SCRIPT });
    expect(await faultsOf(page, VIEWS, faults)).toEqual([]);
    for (const place of places.filter((item) => item.startsWith(`${file}#`))) {
      const id = place.slice(file.length + 1);
      expect(await faultsOf(page, JUMP_VIEWS, (scale) => jump(id, scale)), place).toEqual([]);
    }
  });
}
