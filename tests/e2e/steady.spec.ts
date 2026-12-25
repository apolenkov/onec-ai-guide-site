// Browser scenarios of the steadiness: the heading and the menu of every page of the top menu stand
// on one line, and a switch moves neither what stands above it nor the scroll of the reader.
import { expect, type Page, test } from "@playwright/test";

import { guideOutputs } from "../../courses/ai-sdlc/site/build-config.ts";
import { LARGE_TEXT } from "../helpers/screens.ts";

const SCREENS = [
  { width: 1440, height: 900 },
  { width: 360, height: 780 },
] as const;

interface Edges {
  readonly heading: { readonly top: number; readonly left: number };
  readonly menu: { readonly top: number; readonly left: number };
}

/** The top and the left of the main heading and of the menu, as the reader sees them. */
const edgesOf = (page: Page): Promise<Edges> =>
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
const expectOneLine = async (page: Page): Promise<void> => {
  let first: Edges | null = null;
  for (const file of guideOutputs) {
    await page.goto(file);
    const edges = await edgesOf(page);
    first ??= edges;
    expect(edges, file).toEqual(first);
  }
};

for (const { width, height } of SCREENS) {
  test.describe(`the pages of the top menu at ${String(width)} px`, () => {
    test.use({ viewport: { width, height } });

    test("the heading and the menu of every page stand on one line", async ({ page }) => {
      await expectOneLine(page);
    });

    test.describe("without JavaScript", () => {
      test.use({ javaScriptEnabled: false });

      test("the pages that came earlier keep that one line too", async ({ page }) => {
        await expectOneLine(page);
      });
    });
  });
}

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

test.describe("the sizes of the bar and the list of the menu", () => {
  test("at 1440 px the bar is 56 px and the six names stand in one line", async ({ page }) => {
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

  test("names under the more button come back when the window widens again", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("index.html");
    await expect(page.locator(".menu-list > li")).toHaveCount(6);
    // Narrowing: the six names do not fit the line of 768 px and hide under the more button.
    await page.setViewportSize({ width: 768, height: 900 });
    await expect(page.locator(".top")).toHaveAttribute("data-more", "");
    await expect(page.locator(".menu-extra > li")).not.toHaveCount(0);
    // Widening: the names are asked to come back and the more button steps aside again.
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator(".top")).not.toHaveAttribute("data-more");
    await expect(page.locator(".menu-list > li")).toHaveCount(6);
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
      await expect(items).toHaveCount(6);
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
      await page.mouse.click(180, 600);
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await expect(button).toBeFocused();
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

    test("at 360 px the list of the menu opens by itself and holds all six items", async ({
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
      await expect(items).toHaveCount(6);
      for (const item of await items.all()) await expect(item).toBeInViewport();
      const { cut, wide } = await pastTheScreen(page, ".menu-list a");
      expect(cut).toBe(0);
      expect(wide).toBeLessThanOrEqual(0);
    });
  });
});

test("a short page and a long page keep the same width, the scroll bar always has its place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const rooms: (readonly [file: string, room: number])[] = [];
  for (const file of guideOutputs) {
    await page.goto(file);
    rooms.push([
      file,
      await page.evaluate(() => {
        const gutter = getComputedStyle(document.documentElement).scrollbarGutter;
        if (gutter !== "stable") throw new Error(`scrollbar-gutter is ${gutter}, not stable`);
        return document.documentElement.clientWidth;
      }),
    ]);
  }
  for (const [file, room] of rooms) expect(room, `${file}: width`).toBe(rooms[0]?.[1]);
});

/** The pages of one switch: the reader taps from one to another. */
const SWITCHED = [
  ["start.html", "start-windows.html", "start-debian.html"],
  ["index.html", "ai.html"],
] as const;

/** The top of the switch on a phone where the reader chose large letters. */
const switchTop = async (page: Page, file: string, letters: string): Promise<number> => {
  await page.goto(file);
  return page.evaluate((fontSize) => {
    document.documentElement.style.fontSize = fontSize;
    const switcher = document.querySelector(".hero nav");
    if (!switcher) throw new Error("the page has no switch");
    return switcher.getBoundingClientRect().top;
  }, letters);
};

// At the top of the page the scroll cannot help: only titles with the same number of lines can.
const PHONES = [360, 390, 412].flatMap((width) =>
  ["100%", "130%", "160%", "200%"].map((letters) => [width, letters] as const),
);

for (const [width, letters] of PHONES) {
  test(`a switch stands on one line on all its pages at ${String(width)} px with letters of ${letters}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const [first, ...others] of SWITCHED) {
      const top = await switchTop(page, first, letters);
      for (const other of others) expect(await switchTop(page, other, letters), other).toBe(top);
    }
  });
}

/** The switches that lead to another page: the source, the name of its switch, its link and the address. */
const SWITCHES = [
  ["start.html", "Ваша система", "Windows", /start-windows\.html/u],
  ["start.html", "Ваша система", "Debian", /start-debian\.html/u],
  ["start-windows.html", "Ваша система", "Mac", /start\.html\?os=mac/u],
  ["start-debian.html", "Ваша система", "Windows", /start-windows\.html/u],
  ["start-windows.html", "Ваша система", "Windows", /start-windows\.html/u],
  ["index.html", "Одна схема", "Без ИИ", /index\.html/u],
  ["index.html", "Одна схема", "С ИИ", /ai\.html/u],
  ["ai.html", "Одна схема", "Без ИИ", /index\.html/u],
] as const;

const SWITCHES_ON_SCREENS = SCREENS.flatMap((screen) =>
  SWITCHES.map((step) => [screen, ...step] as const),
);

for (const [screen, from, switchName, linkName, to] of SWITCHES_ON_SCREENS) {
  test(`a switch to ${linkName} from ${from} at ${String(screen.width)} px leaves the reader on the same place`, async ({
    page,
  }) => {
    await page.setViewportSize(screen);
    await page.goto(from);
    const switcher = page.getByRole("navigation", { name: switchName });
    // The reader had scrolled a little: the switch stands high on the screen, and its middle is
    // below the menu, so the click does not scroll the page by itself.
    await page.evaluate(() => {
      window.scrollTo(0, 38);
    });
    const before = await switcher.evaluate((block) => ({
      switcher: block.getBoundingClientRect().top,
      heading: document.querySelector("h1")?.getBoundingClientRect().top ?? NaN,
      scroll: window.scrollY,
    }));
    expect(before.scroll, "the page is scrolled before the click").toBeGreaterThan(0);
    expect(before.heading, "the page has a heading").not.toBeNaN();
    // A click by coordinates: an ordinary click would first scroll the switch into view
    // by itself, and that is not what the reader does.
    const box = await switcher.getByRole("link", { name: linkName }).boundingBox();
    if (box === null) throw new Error(`the link ${linkName} on ${from} is not visible`);
    // The chosen name leads to the same address: the mark tells the page before the click from the next one.
    await page.evaluate(() => {
      document.documentElement.dataset.before = "click";
    });
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForURL(to);
    await expect(page.locator("html[data-before]")).toHaveCount(0);
    await expect
      .poll(
        async () =>
          switcher.evaluate((block) => ({
            switcher: block.getBoundingClientRect().top,
            heading: document.querySelector("h1")?.getBoundingClientRect().top ?? NaN,
            scroll: window.scrollY,
          })),
        "the switch and the heading of the next page stand where the reader left them",
      )
      .toEqual(before);
  });
}

test("a step opened by its name leaves the names above it on their places", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("start.html");
  const names = page.locator('details.part[name="step"] > summary');
  await expect(names).toHaveCount(7);
  await expect(page.locator("#step-1"), "a step above is open and will close").toBeVisible();
  const topOf = (index: number): Promise<number> =>
    names.nth(index).evaluate((name) => name.getBoundingClientRect().top);
  await names.nth(2).evaluate((name) => {
    window.scrollTo(0, window.scrollY + name.getBoundingClientRect().top - 300);
  });
  const before = { second: await topOf(1), third: await topOf(2) };
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

  await names.nth(2).click();
  await expect
    .poll(() => topOf(2), "the clicked name stands where the reader clicked it")
    .toBeCloseTo(before.third, 0);
  await expect
    .poll(() => topOf(1), "a name above the switch does not move")
    .toBeCloseTo(before.second, 0);
  await expect(page.locator("#step-3")).toBeVisible();
  await expect(page.locator("#step-1")).toBeHidden();

  // The same name closes the step. The page below is still longer than the screen here; near its end
  // the browser itself brings a shortened page back into view.
  await names.nth(2).click();
  await expect
    .poll(() => topOf(2), "the closed step does not pull its name up")
    .toBeCloseTo(before.third, 0);
  await expect.poll(() => topOf(1)).toBeCloseTo(before.second, 0);
  await expect(page.locator("#step-3")).toBeHidden();
});

test("a step opened above the open one does not pull anything up", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("start.html#step-3");
  await expect(page.locator("#step-3")).toBeVisible();
  const names = page.locator('details.part[name="step"] > summary');
  const topOf = (index: number): Promise<number> =>
    names.nth(index).evaluate((name) => name.getBoundingClientRect().top);
  await names.nth(0).evaluate((name) => {
    window.scrollTo(0, window.scrollY + name.getBoundingClientRect().top - 300);
  });
  const before = await topOf(0);
  await names.nth(0).click();
  await expect.poll(() => topOf(0), "the opened step grows below its name").toBeCloseTo(before, 0);
  await expect(page.locator("#step-1")).toBeVisible();
  await expect(page.locator("#step-3")).toBeHidden();
});

test("the calculation of the prices opens below its own line", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("price.html");
  const how = page.locator("details.how > summary");
  await how.evaluate((name) => {
    window.scrollTo(0, window.scrollY + name.getBoundingClientRect().top - 300);
  });
  const before = {
    how: await how.evaluate((name) => name.getBoundingClientRect().top),
    heading: await page.locator("h1").evaluate((h) => h.getBoundingClientRect().top),
  };
  await expect(page.locator("details.how")).not.toHaveAttribute("open");
  await how.click();
  await expect(page.locator("details.how")).toHaveAttribute("open");
  await expect
    .poll(() => how.evaluate((name) => name.getBoundingClientRect().top))
    .toBeCloseTo(before.how, 0);
  await expect
    .poll(() => page.locator("h1").evaluate((h) => h.getBoundingClientRect().top))
    .toBeCloseTo(before.heading, 0);
});
