// What the steadiness measures on a page: the top and the left of the heading and of the menu,
// and that every page of the top menu keeps them on the same lines. steady.spec.ts checks this on
// every screen, quick.spec.ts does the cheapest of these checks before a push.
import { expect, type Page } from "@playwright/test";

import { guideOutputs } from "../../courses/ai-sdlc/site/build-config.ts";

export interface Edges {
  readonly heading: { readonly top: number; readonly left: number };
  readonly menu: { readonly top: number; readonly left: number };
}

/** The top and the left of the main heading and of the menu, as the reader sees them. */
export const edgesOf = (page: Page): Promise<Edges> =>
  page.evaluate(() => {
    const edges = (selector: string): { top: number; left: number } => {
      const block = document.querySelector(selector);
      if (!block) throw new Error(`the page has no ${selector}`);
      const { top, left } = block.getBoundingClientRect();
      return { top, left };
    };
    return { heading: edges("h1"), menu: edges(".top nav") };
  });

/** Every page of the top menu draws the heading and the menu on the same lines. */
export const expectOneLine = async (page: Page): Promise<void> => {
  let first: Edges | null = null;
  for (const file of guideOutputs) {
    await page.goto(file);
    const edges = await edgesOf(page);
    first ??= edges;
    expect(edges, file).toEqual(first);
  }
};
