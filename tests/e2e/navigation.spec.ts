// Browser scenarios of the way through the guide, with a mouse and with the keyboard only.
import { expect, type Page, test } from "@playwright/test";

import { stages } from "../../courses/ai-sdlc/site/guide/stages.ts";
import { expectUnderMenu } from "../helpers/place.ts";
import { LARGE_TEXT, VIEWPORTS } from "../helpers/screens.ts";

/** What has the focus: its text and whether the focus is drawn. */
async function focused(page: Page): Promise<{ text: string; drawn: boolean }> {
  return page.evaluate(() => {
    const element = document.activeElement ?? document.body;
    const { outlineStyle, outlineWidth } = getComputedStyle(element);
    const text = element.textContent.replace(/\s+/gu, " ").trim();
    return { text, drawn: outlineStyle !== "none" && parseFloat(outlineWidth) > 0 };
  });
}

test("the reader walks from the standard through the process with the AI to the infrastructure and its sources", async ({
  page,
}) => {
  await page.goto("index.html");
  await page.locator("main .button").click();
  await expect(page).toHaveURL(/\/ai\.html$/u);
  await page.locator("main .button").click();
  await expect(page).toHaveURL(/\/infra\.html$/u);
  await page.locator("main .button").click();
  await expect(page).toHaveURL(/\/sources\.html#team-and-infra$/u);
});

test("a circle leads to its stage on the same page, and the stage to its twin and back", async ({
  page,
}) => {
  await page.goto("index.html");
  for (const { id, title } of stages) {
    await page.locator(".flow-stages h2 a", { hasText: title }).click();
    await expect(page).toHaveURL(new RegExp(`/index\\.html#${id}$`, "u"));
    await expectUnderMenu(page, `#${id}`);
  }
  await page.locator("#tests .twin").click();
  await expect(page).toHaveURL(/\/ai\.html#tests$/u);
  await expectUnderMenu(page, "#tests");
  await page.locator("#tests .twin").click();
  await expect(page).toHaveURL(/\/index\.html#tests$/u);
  await expectUnderMenu(page, "#tests");
});

test("the link under the picture leads to the tools of a team on the same page", async ({
  page,
}) => {
  for (const file of ["index.html", "ai.html"]) {
    await page.goto(file);
    await page.locator(".to-tools a").click();
    await expectUnderMenu(page, "#tools");
  }
});

test("the line of jumps of the infrastructure leads to each section", async ({ page }) => {
  await page.goto("infra.html");
  const jumps = page.locator(".jump a");
  await expect(jumps).toHaveCount(6);
  for (const link of await jumps.all()) {
    const place = (await link.getAttribute("href")) ?? "";
    await link.click();
    await expectUnderMenu(page, place);
  }
});

/** A place of each page that other pages lead to. */
const PLACES = [
  ["index.html", "requirements"],
  ["index.html", "support"],
  ["index.html", "tools"],
  ["ai.html", "code"],
  ["ai.html", "tools"],
  ["infra.html", "adp"],
  ["infra.html", "buy"],
  ["sources.html", "naparnik"],
  ["sources.html", "backup"],
  ["sources.html", "team-and-infra"],
  ["sources.html", "gitsync"],
  ["price.html", "price-adp"],
] as const;

for (const { width, height, large } of VIEWPORTS) {
  test(`a place after # stands right under the menu at ${String(width)} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const [file, id] of PLACES) {
      await page.goto(file);
      if (large) await page.addStyleTag({ content: LARGE_TEXT });
      await page.evaluate((place) => {
        location.hash = place;
      }, id);
      await expectUnderMenu(page, `#${id}`);
    }
  });

  test(`the name of a step of the installation stays under the menu at ${String(width)} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("start.html");
    if (large) await page.addStyleTag({ content: LARGE_TEXT });
    for (const id of ["step-4", "step-5", "step-6"]) {
      await page.locator(`.stages a[href="#${id}"]`).click();
      await expectUnderMenu(page, `details:has(#${id}) > summary`, { near: false });
    }
  });
}

test("the name of a tool opens its line in the sources", async ({ page }) => {
  await page.goto("ai.html");
  await page.locator('.lead a[href$="#gigachat"]').click();
  await expect(page).toHaveURL(/\/sources\.html#gigachat$/u);
  await expect(page.locator("#gigachat")).toBeInViewport();
});

test("a step of the installation inside a closed block opens by its address", async ({ page }) => {
  await page.goto("start.html");
  await page.locator('.stages a[href="#step-5"]').click();
  await expect(page.locator("#step-5")).toBeVisible();
});

test("the skip link leads past the menu", async ({ page }) => {
  await page.goto("index.html");
  await page.keyboard.press("Tab");
  expect(await focused(page)).toEqual({ text: "К содержанию", drawn: true });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/u);
  // Only the switch stands before the picture.
  for (const name of ["Без ИИ", "С ИИ"]) {
    await page.keyboard.press("Tab");
    expect((await focused(page)).text).toBe(name);
  }
  await page.keyboard.press("Tab");
  expect((await focused(page)).text).toBe(stages[0]?.title);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#requirements$/u);
});

for (const file of ["index.html", "ai.html", "infra.html", "price.html"]) {
  test(`every link and closed block of ${file} takes the focus and shows it`, async ({ page }) => {
    // The two pictures hold all seven stages, so their pages have many stops.
    test.slow();
    await page.goto(file);
    const count = await page
      .locator("a[href]:visible, pre[tabindex], summary, input:visible")
      .count();
    for (let index = 0; index < count; index += 1) {
      await page.keyboard.press("Tab");
      const { text, drawn } = await focused(page);
      expect.soft(drawn, text).toBe(true);
    }
    // The last stop is the button to the next page.
    await page.keyboard.press("Enter");
    await expect(page).not.toHaveURL(new RegExp(`/${file}$`, "u"));
  });
}

test("the menu leads to the infrastructure, and the prices lead back to the tools of the process", async ({
  page,
}) => {
  await page.goto("index.html");
  await page.locator(".top").getByRole("link", { name: "Инфраструктура" }).click();
  await expect(page).toHaveURL(/\/infra\.html$/u);
  await expect(page.locator(".top [aria-current]")).toHaveText("Инфраструктура");
  await page.locator(".top").getByRole("link", { name: "Процесс с ИИ" }).click();
  await page.locator("main").getByRole("link", { name: "Все цены" }).click();
  await expect(page).toHaveURL(/\/price\.html$/u);
  await expect(page.locator(".top [aria-current]")).toHaveText("Цены");
  await page.locator("main .button").click();
  await expect(page).toHaveURL(/\/ai\.html#tools$/u);
});

test("a reader puts in their team and the bars with their hours follow", async ({ page }) => {
  await page.goto("price.html");
  const answers = page.locator(".payback b");
  const full = page.locator(".payback li:nth-child(2) .full");
  await expect(answers.nth(0)).toHaveText("0,2-1,6\u00A0ч");
  await expect(answers.nth(1)).toHaveText("4,1-5,8\u00A0ч");
  await expect(full).toHaveCount(8);
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await page.getByLabel("Человек").fill("10");
  await page.getByLabel("Час работы").fill("4000");
  await expect(answers.nth(1)).toHaveText("4,7-6,4\u00A0ч");
  await expect(full).toHaveCount(9);
  // A wrong number shows what to put in; the bars stay.
  const ask = page.locator(".counter .ask");
  await expect(ask).toBeHidden();
  for (const wrong of ["", "2", "12.5", "60"]) {
    await page.getByLabel("Человек").fill(wrong);
    await page.keyboard.press("Tab");
    await expect(ask, wrong).toBeVisible();
    await expect(answers.nth(1), wrong).toHaveText("4,7-6,4\u00A0ч");
  }
  expect(await height()).toBe(before);
  await page.getByLabel("Человек").fill("20");
  await page.getByLabel("Час работы").fill("2000");
  await expect(ask).toBeHidden();
  await expect(answers.nth(1)).toHaveText("4,1-5,8\u00A0ч");
});

test("on a phone the notes of the deck belong to the slide on the screen, and the arrows scroll the code", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("courses/onec-learning/slides/primer.html");
  await expect(page.locator("#counter")).toHaveText("1 / 12");
  await page.locator("#s5").evaluate((slide) => {
    slide.scrollIntoView();
  });
  await expect(page.locator("#counter")).toHaveText("5 / 12");
  await page.locator("#notesButton").click();
  await expect(page.locator("#note-title")).toHaveText("Заметки к слайду 5");
  await page.locator("#closeNotes").click();
  const code = page.locator(".terminal").first();
  await code.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => code.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await expect(page).toHaveURL(/primer\.html$/u);
});

test("a phone turned sideways keeps the slide the reader has scrolled to", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("courses/onec-learning/slides/primer.html");
  const counter = page.locator("#counter");
  await expect(counter).toHaveText("1 / 12");
  await page.locator("#s5").evaluate((slide) => {
    slide.scrollIntoView();
  });
  await expect(counter).toHaveText("5 / 12");
  await page.setViewportSize({ width: 780, height: 360 });
  await expect(counter).toHaveText("5 / 12");
  // The address changes once the page has seen the turn; until then the counter is the old one.
  await expect(page).toHaveURL(/primer\.html#s5$/u);
  await expect(page.locator("#s5")).toHaveClass(/active/u);
  await expect(page.locator("#s5")).toBeInViewport();
  await page.setViewportSize({ width: 360, height: 780 });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(counter).toHaveText("5 / 12");
  await expect(page.locator("#s5")).toBeInViewport({ ratio: 0.5 });
  await expect(page).toHaveURL(/primer\.html#s5$/u);
});

for (const [width, height] of [
  [360, 780],
  [390, 844],
  [700, 1024],
  [700, 1200],
] as const)
  test(`the deck names the slide on the screen at ${String(width)} by ${String(height)} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("courses/onec-learning/slides/primer.html");
    const counter = page.locator("#counter");
    for (let number = 2; number <= 12; number += 1) {
      await page.locator("#next").click();
      await expect(counter).toHaveText(`${String(number)} / 12`);
    }
    // The last slide is shorter than the screen: a small scroll back must not leave it.
    for (const above of [0, 2, 20, 100]) {
      await page.evaluate((back) => {
        scrollTo(0, document.documentElement.scrollHeight - innerHeight - back);
      }, above);
      await expect(counter).toHaveText("12 / 12");
      await page.locator("#notesButton").click();
      await expect(page.locator("#note-title")).toHaveText("Заметки к слайду 12");
      await page.locator("#closeNotes").click();
    }
    for (let number = 11; number >= 1; number -= 1) {
      await page.locator("#prev").click();
      await expect(counter).toHaveText(`${String(number)} / 12`);
    }
  });

test("the first page of the phone deck pages to its eighth slide, and its link opens the checks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("courses/onec-learning/slides/phone.html");
  const counter = page.locator("#counter");
  await expect(counter).toHaveText("1 / 8");
  for (let number = 2; number <= 8; number += 1) {
    await page.locator("#next").click();
    await expect(counter).toHaveText(`${String(number)} / 8`);
  }
  await page.locator("#notesButton").click();
  await expect(page.locator("#note-title")).toHaveText("Заметки к слайду 8");
  await page.locator("#closeNotes").click();
  await expect(page).toHaveURL(/phone\.html#s8$/u);
  await page.getByRole("link", { name: "проверки: форматирование, линтер, автотест" }).click();
  await expect(page).toHaveURL(/phone-checks\.html$/u);
  await expect(counter).toHaveText("1 / 3");
});

test("the checks page of the phone deck pages to its third slide, and its link opens the second page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("courses/onec-learning/slides/phone-checks.html");
  const counter = page.locator("#counter");
  await expect(counter).toHaveText("1 / 3");
  for (let number = 2; number <= 3; number += 1) {
    await page.locator("#next").click();
    await expect(counter).toHaveText(`${String(number)} / 3`);
  }
  await page.locator("#notesButton").click();
  await expect(page.locator("#note-title")).toHaveText("Заметки к слайду 3");
  await page.locator("#closeNotes").click();
  await expect(page).toHaveURL(/phone-checks\.html#s11$/u);
  await page.getByRole("link", { name: "этап 2: та же задача с ИИ" }).click();
  await expect(page).toHaveURL(/phone-ai\.html$/u);
  await expect(counter).toHaveText("1 / 8");
});

test("the second page of the phone deck pages to its eighth slide, and the return link opens the first", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("courses/onec-learning/slides/phone-ai.html");
  const counter = page.locator("#counter");
  await expect(counter).toHaveText("1 / 8");
  for (let number = 2; number <= 8; number += 1) {
    await page.locator("#next").click();
    await expect(counter).toHaveText(`${String(number)} / 8`);
  }
  await page.locator("#notesButton").click();
  await expect(page.locator("#note-title")).toHaveText("Заметки к слайду 8");
  await page.locator("#closeNotes").click();
  await expect(page).toHaveURL(/phone-ai\.html#s19$/u);
  await page.getByRole("link", { name: "← Этап 1: руками" }).click();
  await expect(page).toHaveURL(/phone\.html$/u);
  await expect(counter).toHaveText("1 / 8");
});

for (const [file, last, lastId] of [
  ["phone.html", 8, "s8"],
  ["phone-checks.html", 3, "s11"],
  ["phone-ai.html", 8, "s19"],
] as const) {
  test(`on a phone the ${file} deck counts its slides and follows the scroll to the last one`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(`courses/onec-learning/slides/${file}`);
    const counter = page.locator("#counter");
    await expect(counter).toHaveText(`1 / ${String(last)}`);
    await page.locator("#next").click();
    await expect(counter).toHaveText(`2 / ${String(last)}`);
    await page.locator(`#${lastId}`).evaluate((slide) => {
      slide.scrollIntoView();
    });
    await expect(counter).toHaveText(`${String(last)} / ${String(last)}`);
  });
}

test("on a phone with large text the menu stands in two rows of three", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("infra.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  const tops = await page
    .locator(".top li")
    .evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
  expect(tops.length).toBe(6);
  expect(tops.filter((top) => top === tops[0]).length).toBe(3);
  expect(new Set(tops).size).toBe(2);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);
});

test("a block of commands is copied without the sign before a command", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("start.html");
  const block = page.locator("#step-1 [data-copy]", { hasText: "mkdir" });
  await block.getByRole("button").click();
  await expect(block.getByRole("status")).toHaveText("Скопировано");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toMatch(/^mkdir -p ~\/onec-start/u);
  expect(text).not.toContain("$ ");
});
