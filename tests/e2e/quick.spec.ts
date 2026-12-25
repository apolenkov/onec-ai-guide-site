// The cheapest browser checks of the whole set, and so the ones the pre-push hook on a Mac runs:
// the heading and the menu of every page on one screen and one switch of the reader. steady.spec.ts
// measures the same on every screen, and the full run stays with `npm run test:e2e`.
import { expect, test } from "@playwright/test";

import { expectOneLine } from "../helpers/one-line.ts";

test.describe("the pages of the top menu at 1440 px", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the heading and the menu of every page stand on one line", async ({ page }) => {
    await expectOneLine(page);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("the pages that came earlier keep that one line too", async ({ page }) => {
      await expectOneLine(page);
    });
  });
});

test("a switch of the system leads from the Mac page to the Windows one", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("start.html");
  await page
    .getByRole("navigation", { name: "Ваша система" })
    .getByRole("link", { name: "Windows" })
    .click();
  await expect(page).toHaveURL(/\/start-windows\.html$/u);
});
