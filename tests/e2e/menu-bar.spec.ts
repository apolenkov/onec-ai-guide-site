// Browser scenarios of the menu bar: its size, its names in one line, the list behind the button and
// the keyboard, with the script and without it.
import { expect, type Page, test } from "@playwright/test";

import { guideOutputs } from "../../courses/ai-sdlc/site/build-config.ts";
import { LARGE_TEXT } from "../helpers/screens.ts";

/** The size of the bar and of its button, and of the place of the back link, per the common standard. */
const BAR_MIN = 56;
const BUTTON = 44;

/** How far the items of the open list reach past the screen, and how far the page itself does. */
const pastTheScreen = (page: Page, selector: string): Promise<{ cut: number; wide: number }> =>
  page.evaluate((items) => {
    const root = document.documentElement;
    const cut = [...document.querySelectorAll(items)].filter((block) => {
      const { left, right } = block.getBoundingClientRect();
      return left < 0 || right > root.clientWidth + 1;
    }).length;
    return { cut, wide: root.scrollWidth - root.clientWidth };
  }, selector);

/** The height of the bar, the number of lines its names take and whether the list hides behind a button. */
const theBar = (page: Page): Promise<{ height: number; lines: number; button: string }> =>
  page.evaluate(() => {
    const bar = document.querySelector(".top");
    const button = document.querySelector(".menu-button");
    if (!bar || !button) throw new Error("the page has no bar or no button");
    const tops = [...document.querySelectorAll(".menu-list a")].map((link) =>
      Math.round(link.getBoundingClientRect().top),
    );
    return {
      height: bar.getBoundingClientRect().height,
      lines: new Set(tops).size,
      button: getComputedStyle(button).display,
    };
  });

/** Find a visible point outside the menu on passive page content, not on a link or control. */
const outsideMenuPoint = (page: Page): Promise<{ x: number; y: number } | null> =>
  page.evaluate(() => {
    const controls =
      "a, button, input, select, textarea, label, summary, [tabindex], [contenteditable], [onclick], [role=button], [role=link], .fold-menu, .fold-more";
    const main = document.querySelector("main");
    if (!main) return null;
    // Test the actual hit target: text size and font metrics can move a live link under a fixed coordinate.
    const start = Math.floor(innerHeight / 2);
    const rows = Array.from(
      { length: Math.ceil((innerHeight - start) / 12) },
      (_, at) => start + at * 12,
    );
    const points = rows.flatMap((y) =>
      [16, Math.floor(innerWidth / 2), innerWidth - 16].map((x) => ({ x, y })),
    );
    return (
      points.find(({ x, y }) => {
        const target = document.elementFromPoint(x, y);
        return target !== null && main.contains(target) && target.closest(controls) === null;
      }) ?? null
    );
  });

test.describe("the sizes of the bar and the list of the menu", () => {
  test("at 1440 px the bar is 56 px and the seven names stand in one line", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("index.html");
    const seen = await theBar(page);
    expect(seen.height).toBeCloseTo(BAR_MIN, 0);
    expect(seen.lines).toBe(1);
    expect(seen.button).toBe("none");
  });

  test("at 1440 px with letters of 160 % the bar grows and the line holds", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("index.html");
    await page.addStyleTag({ content: LARGE_TEXT });
    const seen = await theBar(page);
    // The height is in the reader's rem: of 160 % text it grows past the least 56 px.
    expect(seen.height).toBeGreaterThanOrEqual(BAR_MIN * 1.5);
    expect(seen.lines).toBe(1);
    const { wide } = await pastTheScreen(page, ".menu-list a");
    expect(wide, "the page does not go past the screen").toBeLessThanOrEqual(0);
  });

  test("at 1440 px the frame of focus of a name fits inside the line", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("index.html");
    /** How far the frame of the focused name stands inside the line: 0 touches its edge, a
       negative number says that the line, which clips what overflows, cuts the frame. */
    const room = (side: "left" | "right") =>
      page.evaluate((edge) => {
        const line = document.querySelector(".menu-list");
        const name = document.activeElement;
        if (!line || !(name instanceof HTMLAnchorElement) || !line.contains(name))
          throw new Error("no name of the line has the focus");
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(name);
        if (outlineStyle === "none") throw new Error("the focused name shows no frame");
        // The frame reaches past the name by its width plus the offset: a reach of
        // −2 px + 2 px = 0 keeps the whole frame within the name and within the line.
        const out = parseFloat(outlineWidth) + parseFloat(outlineOffset);
        const box = name.getBoundingClientRect();
        const list = line.getBoundingClientRect();
        return edge === "left" ? box.left - out - list.left : list.right - box.right - out;
      }, side);
    // The keyboard walks past the skip link and the name of the site to the first name.
    for (let at = 0; at < 3; at += 1) await page.keyboard.press("Tab");
    expect(
      await room("left"),
      "the frame is not cut at the left edge of the line",
    ).toBeGreaterThanOrEqual(0);
    // Six names further stands the last name of the line, flush with its right edge.
    for (let at = 0; at < 6; at += 1) await page.keyboard.press("Tab");
    expect(
      await room("right"),
      "the frame is not cut at the right edge of the line",
    ).toBeGreaterThanOrEqual(0);
  });

  test("names under the more button come back when the window widens again", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("index.html");
    await expect(page.locator(".menu-list > li")).toHaveCount(7);
    // Narrowing: the seven names do not fit the line of 768 px and hide under the more button.
    await page.setViewportSize({ width: 768, height: 900 });
    await expect(page.locator(".top")).toHaveAttribute("data-more", "");
    await expect(page.locator(".menu-extra > li")).not.toHaveCount(0);
    // Widening: the names are asked to come back and the more button steps aside again.
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator(".top")).not.toHaveAttribute("data-more");
    await expect(page.locator(".menu-list > li")).toHaveCount(7);
    await expect(page.locator(".menu-extra > li")).toHaveCount(0);
  });

  test("a name keeps the keyboard focus while the width of the window changes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("index.html");
    const name = page.locator(".menu-list a").first();
    await name.focus();
    // The line reflows at both widths, but a name that stands in it is not moved and keeps focus.
    await page.setViewportSize({ width: 768, height: 900 });
    await expect(name).toBeFocused();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(name).toBeFocused();
  });

  test("the bar keeps one height and one line at 768, 900 and 1440 px", async ({ page }) => {
    for (const width of [768, 900, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("index.html");
      const seen = await theBar(page);
      expect(seen.lines, `${String(width)} px: the names stand on one line`).toBe(1);
      expect(seen.height, `${String(width)} px: the height of the bar`).toBeCloseTo(BAR_MIN, 0);
    }
  });

  for (const letters of ["100%", "160%"]) {
    test(`at 360 px with letters of ${letters} the button opens the list with the keyboard and gives the focus back`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 780 });
      await page.goto("index.html");
      if (letters !== "100%") await page.addStyleTag({ content: LARGE_TEXT });
      const button = page.locator(".menu-button");
      const box = await button.boundingBox();
      if (box === null) throw new Error("the phone has no menu button");
      expect(box.width, "the button of the menu is 44 px wide").toBeCloseTo(BUTTON, 0);
      expect(box.height, "the button of the menu is 44 px high").toBeCloseTo(BUTTON, 0);
      const bar = await page
        .locator(".top")
        .evaluate((block) => block.getBoundingClientRect().height);
      expect(bar, "the bar of the phone keeps its least height").toBeGreaterThanOrEqual(BAR_MIN);
      // The keyboard walks to the button and opens the list: the focus goes into the list.
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator(".menu-list a").first()).toBeFocused();
      const items = page.locator(".menu-list a");
      await expect(items).toHaveCount(7);
      for (const item of await items.all()) await expect(item).toBeInViewport();
      const { cut, wide } = await pastTheScreen(page, ".menu-list a");
      expect(cut, "no item of the list is cut off at the edge").toBe(0);
      expect(wide, "the page does not go past the screen").toBeLessThanOrEqual(0);
      // Esc closes the list and the focus comes back to the button.
      await page.keyboard.press("Escape");
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await expect(button).toBeFocused();
      // A click beside the list closes it too, and the focus also comes back.
      await page.keyboard.press("Enter");
      await expect(button).toHaveAttribute("aria-expanded", "true");
      const outside = await outsideMenuPoint(page);
      expect(outside, "a visible passive point outside the open menu").not.toBeNull();
      if (!outside) throw new Error("no passive point outside the open menu");
      const before = page.url();
      await page.mouse.click(outside.x, outside.y);
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await expect(button).toBeFocused();
      await expect(page).toHaveURL(before);
      // The Tab past the last name closes the list as well: the focus walks on to the page by
      // itself, and the button does not take it back.
      await page.keyboard.press("Enter");
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator(".menu-list a").first()).toBeFocused();
      for (let at = 0; at < 7; at += 1) await page.keyboard.press("Tab");
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await expect(button).not.toBeFocused();
      expect(await page.evaluate(() => document.activeElement?.closest("main") !== null)).toBe(
        true,
      );
    });
  }

  test("the place of the back link of 44 px stands on every page of the menu", async ({ page }) => {
    for (const width of [1440, 360]) {
      await page.setViewportSize({ width, height: 900 });
      for (const file of guideOutputs) {
        await page.goto(file);
        const height = await page
          .locator(".back-line")
          .evaluate((line) => line.getBoundingClientRect().height);
        expect(Math.round(height), `${file} at ${String(width)} px`).toBe(44);
      }
    }
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("at 360 px the list of the menu opens by itself and holds all seven items", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 780 });
      await page.goto("index.html");
      const button = page.locator(".menu-button");
      const box = await button.boundingBox();
      if (box === null) throw new Error("the phone has no menu button");
      expect(box.width).toBeCloseTo(BUTTON, 0);
      expect(box.height).toBeCloseTo(BUTTON, 0);
      await button.click();
      const items = page.locator(".menu-list a");
      await expect(items).toHaveCount(7);
      for (const item of await items.all()) await expect(item).toBeInViewport();
      const { cut, wide } = await pastTheScreen(page, ".menu-list a");
      expect(cut).toBe(0);
      expect(wide).toBeLessThanOrEqual(0);
    });

    for (const width of [800, 991])
      test(`at ${width} px the more button of a bar without scripts opens the last two names`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("index.html");
        // The styles without the script put the last two names under the more button.
        const button = page.locator(".more-button");
        await expect(button).toBeVisible();
        await expect(page.locator(".menu-list a:visible")).toHaveCount(5);
        // The details opens by itself, and its list shows the names it repeats.
        await button.click();
        const items = page.locator(".menu-extra a");
        await expect(items).toHaveCount(2);
        for (const item of await items.all()) await expect(item).toBeInViewport();
      });

    test("from 992 px a bar without scripts shows the seven names whole", async ({ page }) => {
      await page.setViewportSize({ width: 992, height: 900 });
      await page.goto("index.html");
      await expect(page.locator(".menu-list a:visible")).toHaveCount(7);
      const cut = await page
        .locator(".menu-list")
        .evaluate((list) => list.scrollWidth - list.clientWidth);
      expect(cut).toBe(0);
    });
  });
});
