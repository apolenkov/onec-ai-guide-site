// Browser scenarios for the guide opened from the disk, without a server: pages, their styles, scripts and links.
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { expect, type Page, test } from "@playwright/test";

import { listFiles, ROOT } from "../../scripts/lib/site.ts";

const pages: string[] = await listFiles([".html"]);
const urlOf = (file: string): string => pathToFileURL(path.join(ROOT, file)).href;

async function hrefsOn(page: Page): Promise<URL[]> {
  const hrefs = await page
    .locator("a[href]")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  return hrefs.map((href) => new URL(href, page.url()));
}

for (const file of pages) {
  test(`${file} opens from the disk with its styles, scripts and links`, async ({ page }) => {
    const failed: string[] = [];
    page.on("requestfailed", (request) => failed.push(request.url()));
    page.on("pageerror", (error) => failed.push(error.message));
    await page.goto(urlOf(file));
    await expect(page.locator("h1").first()).toBeVisible();
    expect(failed).toEqual([]);

    const links = await hrefsOn(page);
    for (const link of links.filter(({ protocol }) => protocol === "file:")) {
      const info = await stat(fileURLToPath(link)).catch(() => null);
      // A folder address opens index.html on a server only.
      expect.soft(info?.isFile(), link.href).toBe(true);
    }
  });
}

test("a former address opened from the disk waits for the reader and links the new page", async ({
  page,
}) => {
  await page.goto(`${urlOf("docs/decision-02.html")}#main`);
  await page.locator("a[data-moved]").click();
  await expect(page).toHaveURL(`${urlOf("sources.html")}#naparnik`);
});
