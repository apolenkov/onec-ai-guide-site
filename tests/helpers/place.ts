// A place after # in a browser: it stands under the menu, which stays at the top of the screen.
import { expect, type Page } from "@playwright/test";

/** A place has moved under the menu by no more than a rounding. */
const ROUNDING = 1;
/** "Right under the menu": no further than this share of the height of the screen. */
const NEAR = 0.25;

interface Position {
  top: number;
  menu: number;
  height: number;
  /** Whether the page could still move the place up. */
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

/** The place is on the screen, not under the menu; with `near` it stands right under it. */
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
