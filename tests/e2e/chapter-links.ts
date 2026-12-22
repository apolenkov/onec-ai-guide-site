// The links of an open page to the chapters and the templates of the guide.
import type { Page } from "@playwright/test";

/** Their full addresses; a jump on the same page and an outside address are not among them. */
export async function chapterLinks(page: Page, within = "body"): Promise<string[]> {
  const hrefs = await page
    .locator(within)
    .locator('a[href]:not([href^="#"])')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  const { origin } = new URL(page.url());
  return hrefs
    .map((href) => new URL(href, page.url()))
    .filter((url) => url.origin === origin && /\/(?:docs|templates)\/.+\.html$/u.test(url.pathname))
    .map(({ href }) => href);
}
