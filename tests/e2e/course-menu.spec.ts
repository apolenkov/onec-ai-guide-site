// Browser scenarios for the course menu, the contents of a chapter and the links to the next pages.
import { expect, type Locator, type Page, test } from "@playwright/test";

import { listFiles, staysOpen } from "../../scripts/lib/site.ts";

const WIDE = { width: 1120, height: 800 };
const DESKTOP = { width: 1440, height: 900 };
const PHONES = [
  { width: 390, height: 844 },
  { width: 320, height: 640 },
] as const;
const MODES = [
  { name: "with JavaScript", javaScriptEnabled: true },
  { name: "without JavaScript", javaScriptEnabled: false },
];
/** The lowest place of a heading after a jump to it. */
const HEADING_LIMIT = 140;

const CHAPTER = "docs/decision.html";
/** Two chapters, a page two folders deep and a form: every kind of page with both blocks. */
const PAGES_WITH_CONTENTS = [
  "docs/sdlc-research.html",
  CHAPTER,
  "docs/ai-dlc/02-onec.html",
  "templates/stage-map.html",
];

const files = (await listFiles([".html"])).filter(staysOpen);
const pagesWithMenu = files.filter(
  (file) => !["index.html", "404.html", "training/briefing.html"].includes(file),
);

const menuOf = (page: Page): Locator => page.getByRole("navigation", { name: "Меню курса" });
const contentsOf = (page: Page): Locator =>
  page.getByRole("navigation", { name: /^Содержание (?:главы|страницы)$/ });
const buttonOf = (page: Page): Locator => page.locator(".course-panel summary");

async function edges(place: Locator): Promise<{ left: number; right: number; top: number }> {
  const box = await place.boundingBox();
  if (box === null) throw new Error("the element is not shown");
  return { left: box.x, right: box.x + box.width, top: box.y };
}

for (const file of PAGES_WITH_CONTENTS) {
  for (const viewport of [WIDE, DESKTOP]) {
    test(`${file} has the menu on the left and the contents on the right at ${String(viewport.width)} px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto(file);
      await expect(buttonOf(page)).toBeHidden();
      const text = await edges(page.locator("main"));
      expect((await edges(menuOf(page))).right).toBeLessThanOrEqual(text.left);
      expect((await edges(contentsOf(page))).left).toBeGreaterThanOrEqual(text.right);
      await expect(menuOf(page).locator("[aria-current]")).toBeInViewport();
      await expect(menuOf(page).locator("[aria-current]")).toHaveCount(1);
    });
  }
}

test("just below 1120 px the button is back", async ({ page }) => {
  await page.setViewportSize({ width: WIDE.width - 1, height: WIDE.height });
  await page.goto(CHAPTER);
  await expect(buttonOf(page)).toBeVisible();
  await expect(menuOf(page)).toBeHidden();
});

async function opensFromTheKeyboard(page: Page): Promise<void> {
  await expect(menuOf(page)).toBeHidden();
  await expect(contentsOf(page)).toBeHidden();

  await buttonOf(page).focus();
  await page.keyboard.press("Enter");
  await expect(menuOf(page)).toBeVisible();
  await expect(contentsOf(page)).toBeVisible();

  await page.keyboard.press("Tab");
  await expect(menuOf(page).getByRole("link").first()).toBeFocused();
  const overflow = await page
    .locator("html")
    .evaluate((root) => root.scrollWidth - root.clientWidth);
  expect(overflow, "horizontal page scroll").toBeLessThanOrEqual(0);

  await buttonOf(page).focus();
  await page.keyboard.press("Space");
  await expect(menuOf(page)).toBeHidden();
}

async function opensPages(page: Page): Promise<void> {
  await buttonOf(page).click();
  await contentsOf(page).getByRole("link", { name: "Результат ученика" }).click();
  await expect(page).toHaveURL(/docs\/decision\.html#/);
  await expect(page.locator("h2").filter({ hasText: "Результат ученика" })).toBeInViewport();

  // The contents lead inside the same page, so the panel stays open and the menu is at hand.
  await expect(menuOf(page)).toBeVisible();
  await menuOf(page).getByRole("link", { name: "Своя заявка по семи этапам" }).click();
  await expect(page).toHaveURL(/docs\/sdlc-research\.html$/);
}

for (const { name, javaScriptEnabled } of MODES) {
  test.describe(name, () => {
    test.use({ javaScriptEnabled });

    for (const viewport of PHONES) {
      test(`one button opens the menu and the contents at ${String(viewport.width)} px`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await page.goto(CHAPTER);
        await opensFromTheKeyboard(page);
        await opensPages(page);
      });
    }
  });
}

/** True when the arrow stands on the line of the last word before it. */
function arrowKeepsItsWord(link: Element): boolean {
  const text = link.lastChild;
  const value = text?.textContent ?? "";
  if (!text || !value.trimEnd().endsWith("→")) return false;
  const topOf = (at: number): number => {
    const range = document.createRange();
    range.setStart(text, at);
    range.setEnd(text, at + 1);
    return range.getBoundingClientRect().top;
  };
  const arrow = value.lastIndexOf("→");
  return Math.abs(topOf(arrow) - topOf(arrow - 2)) < 2;
}

/** The practice page leads on with the buttons of its steps, so its foot only leads back. */
function footLinks(file: string): number {
  return file === "practice.html" ? 1 : 2;
}

async function expectArrows(footer: Locator, file: string): Promise<void> {
  for (const next of await footer.locator("a:not([rel]):visible").all()) {
    expect(await next.evaluate(arrowKeepsItsWord), `${file}: the arrow`).toBe(true);
  }
}

for (const viewport of PHONES) {
  test(`both links at the foot take the whole width at ${String(viewport.width)} px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const file of pagesWithMenu) {
      await page.goto(file);
      const footer = page.locator("nav.course-footer");
      const links = footer.getByRole("link");
      await expect(links, file).toHaveCount(footLinks(file));
      const whole = await edges(footer);
      for (const link of await links.all()) {
        const { left, right } = await edges(link);
        expect(right - left, file).toBeGreaterThanOrEqual(whole.right - whole.left - 1);
      }
      await expectArrows(footer, file);
    }
  });
}

test("the label of a link looks different from the name of the page", async ({ page }) => {
  await page.goto(CHAPTER);
  const next = page.locator("nav.course-footer").getByRole("link").last();
  const styleOf = (element: Element): string[] => {
    const { color, fontSize, fontWeight } = getComputedStyle(element);
    return [color, fontSize, fontWeight];
  };
  const name = await next.evaluate(styleOf);
  const label = await next.locator("span").evaluate(styleOf);
  label.forEach((value, index) => {
    expect(value).not.toBe(name[index]);
  });
});

interface Jump {
  id: string;
  top: number;
  header: number;
  /** The page has nothing below to scroll to: a heading near its end cannot come higher. */
  atEnd: boolean;
}

/** Follows every link of the contents to a section of this page and measures where its heading stops. */
async function jumps(page: Page): Promise<Jump[]> {
  const ids = await contentsOf(page)
    .locator('a[href^="#"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")?.slice(1) ?? ""));
  const measured: Jump[] = [];
  for (const id of ids) {
    await page.evaluate((hash) => {
      location.hash = hash;
    }, id);
    measured.push(
      await page.locator(`[id="${id}"]`).evaluate((heading) => ({
        id: heading.id,
        top: heading.getBoundingClientRect().top,
        header: document.querySelector(".course-topbar")?.getBoundingClientRect().bottom ?? 0,
        atEnd: scrollY + innerHeight >= document.documentElement.scrollHeight - 2,
      })),
    );
  }
  return measured;
}

// The way back to a stage makes the header higher on a phone, so every page is opened with it as well.
const pagesWithSections = pagesWithMenu
  .filter((file) => /^(?:docs|templates)\//.test(file))
  .flatMap((file) => [file, `${file}?stage=code`]);

function expectBelowHeader(address: string, { id, top, header, atEnd }: Jump): void {
  const place = `${address}#${id}`;
  expect.soft(top, `${place} is under the header`).toBeGreaterThanOrEqual(header - 1);
  expect.soft(atEnd || top <= HEADING_LIMIT, `${place} stops at ${String(top)} px`).toBe(true);
}

for (const viewport of [DESKTOP, ...PHONES]) {
  test(`a jump leaves the heading below the header and not lower than 140 px at ${String(viewport.width)} px`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    for (const address of pagesWithSections) {
      await page.goto(address);
      for (const jump of await jumps(page)) expectBelowHeader(address, jump);
    }
  });

  test(`a practice step opens with its heading at the top at ${String(viewport.width)} px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const step of ["choice", "workflow"]) {
      await page.goto("about:blank");
      await page.goto(`practice.html#${step}`);
      const header = await page.locator(".course-topbar").boundingBox();
      const { top } = await edges(page.locator(`section#${step} > h2`));
      expect(top, step).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0) - 1);
      expect(top, step).toBeLessThanOrEqual(HEADING_LIMIT);
    }
  });

  test(`a stage opened by its address stands at the top at ${String(viewport.width)} px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const stage of ["design", "tests"]) {
      await page.goto("about:blank");
      await page.goto(`journey.html#${stage}`);
      const { top } = await edges(page.locator(`#${stage} > summary`));
      const locator = page.locator(".reader-locator");
      const box = await locator.boundingBox();
      expect(top, stage).toBeLessThanOrEqual(HEADING_LIMIT);
      expect(top, stage).toBeGreaterThanOrEqual((box?.y ?? 0) + (box?.height ?? 0) - 1);
    }
  });
}
