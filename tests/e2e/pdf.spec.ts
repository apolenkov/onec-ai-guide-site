// Browser scenarios for the old PDF addresses: the server answers like GitHub Pages, with the 404 page of the
// site under the project path, and the page leads to the release.
import { expect, test } from "@playwright/test";

import { REPOSITORY_URL, SITE_URL } from "../../scripts/lib/site.ts";
import release from "../../scripts/pdf-release.json" with { type: "json" };
import recorded from "../../scripts/published-addresses.json" with { type: "json" };

const HTTP_NOT_FOUND = 404;
const SITE_PATH = new URL(SITE_URL).pathname;
const base = `${REPOSITORY_URL}releases/download/${release.tag}/`;
const assetOf = (file: string): string => base + (file.split("/").at(-1) ?? "");

test.beforeEach(async ({ page }) => {
  await page.route(`${base}*`, (route) =>
    route.fulfill({ contentType: "text/plain", body: "release" }),
  );
});

for (const file of recorded.pdfs) {
  test(`the old address of ${file} redirects to the release`, async ({ page }) => {
    const response = await page.goto(SITE_PATH + file, { waitUntil: "commit" });
    expect(response?.status()).toBe(HTTP_NOT_FOUND);
    await expect(page).toHaveURL(assetOf(file));
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const file of recorded.pdfs) {
    test(`the reader picks ${file} at its old address by hand`, async ({ page }) => {
      await page.goto(SITE_PATH + file);
      await page.locator(`a[data-path="${file}"]`).click();
      await expect(page).toHaveURL(assetOf(file));
    });
  }
});
