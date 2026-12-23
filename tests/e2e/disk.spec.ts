// Browser scenarios for the guide opened from the disk, without a server: pages, their links and the releases.
// The redirect from an old PDF address needs the 404 page of a server and is not expected here.
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { expect, type Page, test } from "@playwright/test";

import { listFiles, REPOSITORY_URL, ROOT } from "../../scripts/lib/site.ts";
import release from "../../scripts/pdf-release.json" with { type: "json" };

const base = `${REPOSITORY_URL}releases/download/${release.tag}/`;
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

test("the reader walks from the landing page to a chapter and back on the disk", async ({
  page,
}) => {
  await page.goto(urlOf("index.html"));
  await page.locator("#stage-code").click();
  await expect(page).toHaveURL(`${urlOf("journey.html")}#code`);
  await expect(page.locator("details.stage#code")).toHaveAttribute("open", "");

  await page.goto(`${urlOf("docs/tools.html")}?stage=code`);
  await page.locator("[data-return-link]").click();
  await expect(page).toHaveURL(`${urlOf("journey.html")}#code`);
});

test("a former address of a chapter part opened from the disk links its section", async ({
  page,
}) => {
  await page.goto(`${urlOf("docs/decision-02.html")}#main`);
  await page.getByRole("link", { name: "Открыть этот раздел в главе" }).click();
  await expect(page).toHaveURL(`${urlOf("docs/decision.html")}#main`);
});

for (const file of ["index.html", "404.html", "training/briefing.html"]) {
  test(`${file} opened from the disk leads to the PDF releases`, async ({ page }) => {
    await page.route(`${base}*`, (route) =>
      route.fulfill({ contentType: "text/plain", body: "release" }),
    );
    await page.goto(urlOf(file));
    const assets = (await hrefsOn(page)).filter(({ href }) => href.startsWith(base));
    expect(assets.length).toBeGreaterThan(0);
    for (const { href } of assets) {
      await page.goto(urlOf(file));
      await page.locator(`a[href="${href}"]`).first().click();
      await expect(page).toHaveURL(href);
    }
  });
}
