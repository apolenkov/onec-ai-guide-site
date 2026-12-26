// The intrinsic title reserve follows actual text wrapping without changing the visible or accessible heading.
import { expect, type Page, test } from "@playwright/test";

const TITLES = [
  ["index.html", "Стандарт разработки 1С"],
  ["ai.html", "Процесс 1С вместе с\u00a0ИИ"],
] as const;

interface TitleGeometry {
  readonly height: number;
  readonly natural: number;
}

async function titleGeometry(
  page: Page,
  [file, title]: (typeof TITLES)[number],
  letters: string,
): Promise<TitleGeometry> {
  await page.goto(file);
  await page.evaluate((size) => {
    document.documentElement.style.fontSize = size;
  }, letters);
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveCount(1);
  expect(await heading.textContent()).toBe(title);
  await expect(heading).toHaveAccessibleName(title.replaceAll("\u00a0", " "));
  // The hidden measurement contributes neither a second heading nor a second accessible text.
  const counterpart = TITLES.find(([other]) => other !== file);
  if (!counterpart) throw new Error("missing other title");
  expect(await page.locator(".process-title").ariaSnapshot()).not.toContain(
    counterpart[1].replaceAll("\u00a0", " "),
  );
  return heading.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const lines = new Set([...range.getClientRects()].map(({ top }) => top)).size;
    return {
      height: element.getBoundingClientRect().height,
      natural: lines * Number.parseFloat(getComputedStyle(element).lineHeight),
    };
  });
}

async function expectTitleReserve(page: Page, mobile: boolean, letters: string): Promise<void> {
  const sizes: TitleGeometry[] = [];
  for (const title of TITLES) sizes.push(await titleGeometry(page, title, letters));
  const tallest = Math.max(...sizes.map(({ natural }) => natural));
  for (const { height, natural } of sizes) {
    // Computed line-height is reported rounded; a half pixel accounts for that, not an extra line.
    expect(height, `title reserve at ${letters}`).toBeCloseTo(mobile ? tallest : natural, 0);
  }
}

for (const width of [320, 360, 390, 412, 768, 1440]) {
  test(`the paired titles reserve exactly their necessary height at ${String(width)} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const mobile = width < 768;
    for (const letters of mobile ? ["100%", "130%", "160%", "200%"] : ["100%"]) {
      await expectTitleReserve(page, mobile, letters);
    }
  });
}
