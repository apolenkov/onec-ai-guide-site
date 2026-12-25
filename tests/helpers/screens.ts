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
 * How much the page and each slide reach past the width: only the active slide of a deck
 * has a box, so every slide is shown alone and measured, exactly like the height check does.
 */
export async function slideOverflows(page: Page): Promise<SlideOverflow[]> {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const slides = [...document.querySelectorAll<HTMLElement>(".slide")];
    const active = slides.find((slide) => slide.classList.contains("active")) ?? slides[0];
    const shown = active === undefined ? "block" : getComputedStyle(active).display;
    const style = document.createElement("style");
    document.head.append(style);
    const measured: SlideOverflow[] = [];
    for (const slide of slides) {
      style.textContent = `.slide { display: none !important } #${CSS.escape(slide.id)} { display: ${shown} !important }`;
      measured.push({
        id: slide.id,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        slideOverflow: slide.scrollWidth - slide.clientWidth,
      });
    }
    style.remove();
    return measured;
  });
}
