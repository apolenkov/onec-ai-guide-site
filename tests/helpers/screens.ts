// The two screens of the browser scenarios: a computer and a small phone with large text.
import type { Page } from "@playwright/test";

/** The text of a phone set to 160 %: every size of the site is in rem. */
export const LARGE_TEXT = "html { font-size: 160% }";

export const VIEWPORTS = [
  { width: 1440, height: 900, large: false },
  { width: 360, height: 780, large: true },
] as const;

export interface SlideOverflow {
  readonly id: string;
  /** Pixels the document reaches past the width of the screen while only this slide is shown. */
  readonly pageOverflow: number;
  /** Pixels the content reaches past the slide box: on a computer a slide clips its own overflow. */
  readonly slideOverflow: number;
}

/**
 * The display of the deck's active slide. A hidden slide measures 0 - 0 and would pass
 * silently, so a deck without a visible active slide is reported here, never measured.
 */
async function activeDisplay(page: Page): Promise<string> {
  return page.evaluate(() => {
    const slides = [...document.querySelectorAll<HTMLElement>(".slide")];
    const active = slides.find((slide) => slide.classList.contains("active"));
    if (active === undefined) throw new Error("the deck has no slide with the active class");
    const shown = getComputedStyle(active).display;
    if (shown === "none")
      throw new Error(`the active slide ${active.id} is hidden: nothing to measure`);
    return shown;
  });
}

/**
 * How much the page and each slide reach past the width: only the active slide of a deck
 * has a box, so every slide is shown alone and measured, exactly like the height check does.
 */
export async function slideOverflows(page: Page): Promise<SlideOverflow[]> {
  const shown = await activeDisplay(page);
  return page.evaluate(async (display: string) => {
    await document.fonts.ready;
    const style = document.createElement("style");
    document.head.append(style);
    const measured = [...document.querySelectorAll<HTMLElement>(".slide")].map((slide) => {
      // An empty id would make the selector `#` invalid, leaving that slide hidden.
      if (slide.id === "") throw new Error("a slide has no id, so the style cannot show it");
      style.textContent = `.slide { display: none !important } #${CSS.escape(slide.id)} { display: ${display} !important }`;
      if (slide.clientWidth === 0) throw new Error(`slide ${slide.id} stays hidden while measured`);
      return {
        id: slide.id,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        slideOverflow: slide.scrollWidth - slide.clientWidth,
      };
    });
    style.remove();
    return measured;
  }, shown);
}
