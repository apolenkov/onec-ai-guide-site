// Browser scenarios for page layout, tables and script errors.
import { expect, test } from "@playwright/test";

import { listFiles, staysOpen } from "../../scripts/lib/site.ts";

const pages: string[] = (await listFiles([".html"])).filter(staysOpen);

test.describe("every page", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const pagePath of pages) {
    test(`${pagePath} fits 320 px, has accessible tables and no script errors`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });

      await page.goto(pagePath);
      await page.waitForLoadState("load");

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, "horizontal page scroll in CSS pixels").toBeLessThanOrEqual(0);

      for (const wrapper of await page.locator(".table-wrap").all()) {
        await expect(wrapper).toHaveAttribute("tabindex", "0");
        await expect(wrapper).toHaveRole("region");
        await expect(wrapper).toHaveAccessibleName(/\S/);
      }
      expect(errors).toEqual([]);
    });
  }
});

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

for (const viewport of VIEWPORTS) {
  test(`the course start routes are on the first screen at ${String(viewport.width)}×${String(viewport.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("index.html");
    await expect(page.getByRole("link", { name: "Начать с требований" })).toBeInViewport({
      ratio: 1,
    });
    await expect(
      page.getByRole("heading", { name: "От заявки до сопровождения" }),
    ).toBeInViewport();
  });
}
