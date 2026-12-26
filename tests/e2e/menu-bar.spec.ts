import { expect, type Page, test } from "@playwright/test";

import { guideOutputs } from "../../courses/ai-sdlc/site/build-config.ts";
import { LARGE_TEXT } from "../helpers/screens.ts";

const BAR_MIN = 56;
const BUTTON = 44;

/** Измеряем выход пунктов открытого списка за край экрана. */
const pastTheScreen = (page: Page, selector: string): Promise<{ cut: number; wide: number }> =>
  page.evaluate((items) => {
    const root = document.documentElement;
    const cut = [...document.querySelectorAll(items)].filter((block) => {
      const { left, right } = block.getBoundingClientRect();
      return left < 0 || right > root.clientWidth + 1;
    }).length;
    return { cut, wide: root.scrollWidth - root.clientWidth };
  }, selector);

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

/** Для щелчка вне меню нужна видимая точка без активных элементов. */
const outsideMenuPoint = (page: Page): Promise<{ x: number; y: number } | null> =>
  page.evaluate(() => {
    const controls =
      "a, button, input, select, textarea, label, summary, [tabindex], [contenteditable], [onclick], [role=button], [role=link], .fold-menu, .fold-more";
    const main = document.querySelector("main");
    if (!main) return null;
    // Проверяем, куда попадёт щелчок. Размер текста и метрики шрифта влияют на положение элементов.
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
    // Высота задана в rem, поэтому растёт при увеличении текста до 160 %.
    expect(seen.height).toBeGreaterThanOrEqual(BAR_MIN * 1.5);
    expect(seen.lines).toBe(1);
    const { wide } = await pastTheScreen(page, ".menu-list a");
    expect(wide, "the page does not go past the screen").toBeLessThanOrEqual(0);
  });

  test("at 1440 px the frame of focus of a name fits inside the line", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("index.html");
    /** Проверяем, не обрезана ли рамка фокуса краем строки. */
    const room = (side: "left" | "right") =>
      page.evaluate((edge) => {
        const line = document.querySelector(".menu-list");
        const name = document.activeElement;
        if (!line || !(name instanceof HTMLAnchorElement) || !line.contains(name))
          throw new Error("no name of the line has the focus");
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(name);
        if (outlineStyle === "none") throw new Error("the focused name shows no frame");
        // Учитываем и толщину рамки, и её отступ.
        const out = parseFloat(outlineWidth) + parseFloat(outlineOffset);
        const box = name.getBoundingClientRect();
        const list = line.getBoundingClientRect();
        return edge === "left" ? box.left - out - list.left : list.right - box.right - out;
      }, side);
    // Проходим клавишей Tab ссылку пропуска и название сайта.
    for (let at = 0; at < 3; at += 1) await page.keyboard.press("Tab");
    expect(
      await room("left"),
      "the frame is not cut at the left edge of the line",
    ).toBeGreaterThanOrEqual(0);
    // Последний пункт вплотную подходит к краю строки.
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
    // При ширине 768 пикселей семь пунктов уже не помещаются.
    await page.setViewportSize({ width: 768, height: 900 });
    await expect(page.locator(".top")).toHaveAttribute("data-more", "");
    await expect(page.locator(".menu-extra > li")).not.toHaveCount(0);
    // После расширения окна пункты возвращаются в строку.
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
    // После перестроения меню видимый пункт должен сохранить фокус.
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
      // При открытии с клавиатуры фокус переходит в список.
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
      // По Esc фокус возвращается кнопке.
      await page.keyboard.press("Escape");
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await expect(button).toBeFocused();
      // Щелчок снаружи тоже возвращает фокус кнопке.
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
      // После последнего пункта Tab закрывает список и переводит фокус дальше.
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
        // Без скрипта стили переносят последние два пункта в «Ещё».
        const button = page.locator(".more-button");
        await expect(button).toBeVisible();
        await expect(page.locator(".menu-list a:visible")).toHaveCount(5);
        // Элемент details раскрывается без скрипта.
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
