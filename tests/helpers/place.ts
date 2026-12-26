// После перехода по якорю закреплённое меню не должно перекрывать цель.
import { expect, type Page } from "@playwright/test";

/** Допускаем только погрешность округления. */
const ROUNDING = 1;
/** Максимальное расстояние от меню до якоря в долях высоты. */
const NEAR = 0.25;

interface Position {
  top: number;
  menu: number;
  height: number;
  /** Проверяем, можно ли ещё прокрутить страницу вверх к цели. */
  more: boolean;
}

function positionOf(page: Page, selector: string): Promise<Position> {
  return page.locator(selector).evaluate((mark) => {
    const root = document.documentElement;
    return {
      top: mark.getBoundingClientRect().top,
      menu: document.querySelector(".top")?.getBoundingClientRect().bottom ?? 0,
      height: root.clientHeight,
      more: window.scrollY + root.clientHeight < root.scrollHeight - 1,
    };
  });
}

/** При near дополнительно проверяем расстояние до меню. */
export async function expectUnderMenu(
  page: Page,
  selector: string,
  { near = true } = {},
): Promise<void> {
  await expect(async () => {
    const { top, menu, height, more } = await positionOf(page, selector);
    expect(top, selector).toBeGreaterThanOrEqual(menu - ROUNDING);
    expect(top, selector).toBeLessThan(height);
    if (near && more) expect(top - menu, selector).toBeLessThan(height * NEAR);
  }).toPass();
}
