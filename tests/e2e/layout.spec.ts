import { expect, test } from "@playwright/test";
import { listFiles } from "../../scripts/lib/site.ts";

const pages = await listFiles([".html"]);

test.describe("every page", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const path of pages) {
    test(`${path} fits 320 px, has accessible tables and no script errors`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });

      await page.goto(path);
      await page.waitForLoadState("load");

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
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

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`landing routes are on the first screen at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("index.html");
    await expect(page.getByRole("link", { name: "Выбрать подход" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("link", { name: "Открыть карту работы" })).toBeInViewport({ ratio: 1 });
  });
}
