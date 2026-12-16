// Browser scenarios for the GitHub Pages fallback of released PDF bookmarks.
import { expect, test } from "@playwright/test";

import { REPOSITORY_URL } from "../../scripts/lib/site.ts";
import release from "../../scripts/pdf-release.json" with { type: "json" };

const base = `${REPOSITORY_URL}releases/download/${release.tag}/`;
for (const file of Object.keys(release.files)) {
  test(`Pages fallback redirects the old bookmark for ${file}`, async ({ page }) => {
    const asset = base + (file.split("/").at(-1) ?? "");
    await page.route(`/onec-ai-guide-site/${file}`, (route) =>
      route.fulfill({
        status: 404,
        contentType: "text/html",
        path: "404.html",
      }),
    );
    await page.route(asset, (route) =>
      route.fulfill({ contentType: "text/plain", body: "release" }),
    );
    await page.goto(`/onec-ai-guide-site/${file}`, { waitUntil: "commit" });
    await expect(page).toHaveURL(asset);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the fallback lists all PDF releases", async ({ page }) => {
    await page.goto("/404.html");
    for (const file of Object.keys(release.files)) {
      await expect(page.locator(`a[data-path="${file}"]`)).toHaveAttribute(
        "href",
        base + (file.split("/").at(-1) ?? ""),
      );
    }
  });
});
