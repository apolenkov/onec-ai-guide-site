import { expect, type Page, test } from "@playwright/test";

import { stages } from "../../courses/ai-sdlc/site/guide/stages.ts";
import { expectUnderMenu } from "../helpers/place.ts";
import { LARGE_TEXT, VIEWPORTS } from "../helpers/screens.ts";

/** Текст элемента в фокусе и видимость рамки. */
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

/** По одному якорю каждой страницы, на который ссылаются другие страницы. */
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
  // Перед схемой расположен только переключатель.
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
    // На обеих схемах показаны все семь этапов.
    test.slow();
    await page.goto(file);
    const count = await page
      .locator("a[href]:visible, pre[tabindex], summary:visible, input:visible")
      .count();
    for (let index = 0; index < count; index += 1) {
      await page.keyboard.press("Tab");
      const { text, drawn } = await focused(page);
      expect.soft(drawn, text).toBe(true);
    }
    // Последняя остановка — кнопка перехода на следующую страницу.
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
  // При неверном числе появляется подсказка, длина полос не меняется.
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

test("on a phone with large text the menu button opens the whole list", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("infra.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  const button = page.locator(".menu-button");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  const box = await button.boundingBox();
  if (box === null) throw new Error("the phone has no menu button");
  expect(Math.round(box.width), "the button of the menu is 44×44").toBe(44);
  expect(Math.round(box.height), "the button of the menu is 44×44").toBe(44);
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  const items = page.locator(".menu-list a");
  await expect(items).toHaveCount(7);
  for (const item of await items.all()) await expect(item).toBeInViewport();
  const cut = await page.evaluate(() => {
    const room = document.documentElement.clientWidth;
    return [...document.querySelectorAll(".menu-list a")].filter((item) => {
      const { left, right } = item.getBoundingClientRect();
      return left < 0 || right > room + 1;
    }).length;
  });
  expect(cut, "no item of the list is cut off at the edge").toBe(0);
  const wide = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(wide, "the page does not go past the screen").toBeLessThanOrEqual(0);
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

test("price bars stay close to the result and still during errors", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("price.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  const bottom = await page.locator(".now").evaluate((result) => {
    const range = document.createRange();
    range.selectNodeContents(result);
    return range.getBoundingClientRect().bottom;
  });
  const top = () =>
    page.locator(".payback").evaluate((bars) => bars.getBoundingClientRect().top + window.scrollY);
  const before = await top();
  expect(before - bottom).toBeLessThan(70);
  for (const value of ["5", "", "30"]) {
    await page.locator("#people").fill(value);
    await page.keyboard.press("Tab");
    await expect(page.locator(".ask")).toBeVisible({ visible: value !== "30" });
    expect(await top()).toBe(before);
  }
  await expect(page.locator(".now")).toContainText("30");
});

test("both prices fit on the first screen before the introduction", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("price.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  for (const field of ["#people", "#hour"]) {
    expect(
      await page.locator(field).evaluate((input) => input.getBoundingClientRect().bottom),
    ).toBeLessThanOrEqual(780);
  }
  const end = await page
    .locator("section.part")
    .first()
    .evaluate((section) => section.getBoundingClientRect().bottom);
  expect(
    await page
      .locator(".lead")
      .first()
      .evaluate((intro) => intro.getBoundingClientRect().top),
  ).toBeGreaterThanOrEqual(end);
});

test("the AI lead names the missing check in one desktop line", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("ai.html");
  const lead = page.locator(".hero .lead");
  expect(await lead.innerText()).toContain("С\u00A01С мы их еще не проверяли");
  expect(
    await lead.evaluate(
      (line) => line.clientHeight / Number.parseFloat(getComputedStyle(line).lineHeight),
    ),
  ).toBe(1);
  await expect(page.locator(".tried p").last()).toHaveText(
    "Не проверили: форму из ответа ИИ. Этапы по документации",
  );
});

test("price focus follows the visible mobile calculator before the survey link", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("price.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  const people = page.locator("#people");
  const hour = page.locator("#hour");
  const survey = page.locator('.price-start a[href="sources.html#magnit"]');
  await people.focus();
  await page.keyboard.press("Tab");
  await expect(hour).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(survey).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(hour).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(people).toBeFocused();
});

test("price resize preserves the focused field and restores desktop reading order", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("price.html");
  const people = page.locator("#people");
  const hour = page.locator("#hour");
  const survey = page.locator('.price-start a[href="sources.html#magnit"]');
  await survey.focus();
  await page.keyboard.press("Tab");
  await expect(people).toBeFocused();
  await people.fill("30");
  await page.setViewportSize({ width: 360, height: 780 });
  await expect(page.locator(".price-start .hero > section.part")).toHaveCount(1);
  await expect(people).toBeFocused();
  await expect(people).toHaveValue("30");
  await page.keyboard.press("Tab");
  await expect(hour).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(survey).toBeFocused();
  await hour.focus();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator(".price-start > section.part")).toHaveCount(1);
  await expect(hour).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(people).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(survey).toBeFocused();
});
