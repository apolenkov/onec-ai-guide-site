// Browser scenarios of the way through the guide, with a mouse and with the keyboard only.
import { expect, type Page, test } from "@playwright/test";

import { stageOutput, stages } from "../../courses/ai-sdlc/site/guide/stages.ts";
import { LARGE_TEXT } from "../helpers/screens.ts";

const FIRST_STAGE = /\/process\/requirements\.html$/u;

/** What has the focus: its text and whether the focus is drawn. */
async function focused(page: Page): Promise<{ text: string; drawn: boolean }> {
  return page.evaluate(() => {
    const element = document.activeElement ?? document.body;
    const { outlineStyle, outlineWidth } = getComputedStyle(element);
    const text = element.textContent.replace(/\s+/gu, " ").trim();
    return { text, drawn: outlineStyle !== "none" && parseFloat(outlineWidth) > 0 };
  });
}

test("the reader walks from the standard through the process with the AI and the seven stages to the installation", async ({
  page,
}) => {
  await page.goto("index.html");
  await page.locator("main .button").click();
  await expect(page).toHaveURL(/\/ai\.html$/u);
  await page.locator("main .button").click();
  for (const { id, title } of stages) {
    await expect(page).toHaveURL(new RegExp(`/${stageOutput(id)}$`, "u"));
    await expect(page.locator(".rail [aria-current]")).toContainText(title);
    await page.locator("main .button").click();
  }
  await expect(page).toHaveURL(/\/start\.html$/u);
});

test("a stage opened from the standard leads back to the whole process with the AI", async ({
  page,
}) => {
  await page.goto("index.html");
  await page.locator("#stage-tests h2 a").click();
  await expect(page).toHaveURL(/\/process\/tests\.html$/u);
  await page.getByRole("link", { name: "Весь процесс" }).click();
  await expect(page).toHaveURL(/\/ai\.html$/u);
});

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

test("the name of a closed step stays on the screen of a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("start.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  for (const id of ["step-4", "step-5", "step-6"]) {
    await page.locator(`.stages a[href="#${id}"]`).click();
    await expect(page.locator(`details:has(#${id}) > summary`)).toBeInViewport({ ratio: 1 });
  }
});

test("a stage on a phone leads to the stages beside it by their names", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(stageOutput("review"));
  await page.locator(".neighbors").getByRole("link", { name: "Тесты" }).click();
  await expect(page).toHaveURL(/\/process\/tests\.html$/u);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator(".neighbors")).toBeHidden();
});

test("the skip link leads past the menu", async ({ page }) => {
  await page.goto("index.html");
  await page.keyboard.press("Tab");
  expect(await focused(page)).toEqual({ text: "К содержанию", drawn: true });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/u);
  // The switch, the line about the standard and the link to the price stand before the picture.
  for (const name of ["Без ИИ", "С ИИ"]) {
    await page.keyboard.press("Tab");
    expect((await focused(page)).text).toBe(name);
  }
  await page.keyboard.press("Tab");
  expect((await focused(page)).text).toMatch(/стандарт/u);
  await page.keyboard.press("Tab");
  expect((await focused(page)).text).toBe("Сколько стоит и когда окупится");
  await page.keyboard.press("Tab");
  expect((await focused(page)).text).toBe(stages[0]?.title);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(FIRST_STAGE);
});

for (const file of [
  "index.html",
  "ai.html",
  stageOutput("code"),
  "team.html",
  "infra.html",
  "adp.html",
  "price.html",
]) {
  test(`every link and closed block of ${file} takes the focus and shows it`, async ({ page }) => {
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

test("the menu leads a team to its page, then to the infrastructure and the sources", async ({
  page,
}) => {
  await page.goto("index.html");
  await page.locator(".top").getByRole("link", { name: "Команде" }).click();
  await expect(page).toHaveURL(/\/team\.html$/u);
  await page.locator("main .button").click();
  await expect(page).toHaveURL(/\/infra\.html$/u);
  await expect(page.locator(".top [aria-current]")).toHaveText("Инфраструктура");
  await page.locator("main .button").first().click();
  await expect(page).toHaveURL(/\/adp\.html$/u);
  await expect(page.locator(".top [aria-current]")).toHaveText("Инфраструктура");
  await page.locator("main .back").click();
  await expect(page).toHaveURL(/\/infra\.html$/u);
  await page.locator("main").getByRole("link", { name: "Источники" }).click();
  await expect(page).toHaveURL(/\/sources\.html#team-and-infra$/u);
});

test("a reader puts in their team and the hours that return the price follow", async ({ page }) => {
  await page.goto("price.html");
  const answers = page.locator(".counter output b");
  await expect(answers).toHaveText(["0,2-1,6\u00A0ч", "4,1-5,8\u00A0ч"]);
  await page.getByLabel("Человек").fill("10");
  await page.getByLabel("Час работы").fill("4000");
  await expect(answers).toHaveText(["0,2-0,9\u00A0ч", "4,7-6,4\u00A0ч"]);
  // A wrong number shows what to put in instead of the last answer.
  const ask = page.locator(".counter .ask");
  await expect(ask).toBeHidden();
  for (const wrong of ["", "2", "12.5", "60"]) {
    await page.getByLabel("Человек").fill(wrong);
    await expect(answers.first(), wrong).toBeHidden();
    await page.keyboard.press("Tab");
    await expect(ask, wrong).toBeVisible();
    await expect(answers.first(), wrong).toBeHidden();
  }
  await page.getByLabel("Человек").fill("20");
  await page.getByLabel("Час работы").fill("500");
  await page.keyboard.press("Tab");
  await expect(ask).toBeVisible();
  await page.getByLabel("Час работы").fill("2000");
  await expect(ask).toBeHidden();
  await expect(answers).toHaveText(["0,2-1,6\u00A0ч", "4,1-5,8\u00A0ч"]);
});

test("on a phone with large text the menu stands in two rows of three", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("team.html");
  await page.addStyleTag({ content: LARGE_TEXT });
  const tops = await page
    .locator(".top li")
    .evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
  expect(tops.length).toBe(6);
  expect(new Set(tops).size).toBe(2);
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
