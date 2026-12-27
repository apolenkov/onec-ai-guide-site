import { expect, type Locator, type Page, test } from "@playwright/test";

import { courseMoves } from "../../courses/ai-sdlc/site/build-config.ts";
import { listFiles } from "../../scripts/lib/site.ts";

const pages: string[] = [
  ...(await listFiles([".html"])),
  ...courseMoves.map(({ output }) => output),
];

const SCREENS = [
  { width: 360, height: 780 },
  { width: 730, height: 780 },
  { width: 1440, height: 900 },
] as const;

/** На единственной странице без шапки ориентируемся по первой ссылке. */
const NO_HEADER = "404.html";

const stripOf = (page: Page, file: string): Locator =>
  page.locator(`${file === NO_HEADER ? "a" : "header"}:visible`).first();

const limitOf = (file: string): number => (file === NO_HEADER ? 24 : 12);

for (const { width, height } of SCREENS) {
  test.describe(`the top strip at ${String(width)} px`, () => {
    test.use({ viewport: { width, height } });

    test("no page has a gap above its header", async ({ page }) => {
      test.slow();
      // Отключаем переход, чтобы измерить саму страницу старого адреса.
      await page.route("**/moved-page.js", (route) => route.abort());
      for (const file of pages) {
        await page.goto(file);
        const top = await stripOf(page, file).evaluate(
          (strip) => strip.getBoundingClientRect().top,
        );
        expect(top, file).toBeGreaterThanOrEqual(0);
        expect(top, file).toBeLessThanOrEqual(limitOf(file));
      }
    });
  });
}
