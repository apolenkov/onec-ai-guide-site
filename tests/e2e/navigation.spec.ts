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

test("the reader walks from the home page through the seven stages to the installation", async ({
  page,
}) => {
  await page.goto("index.html");
  await page.locator("main .button").click();
  for (const { id, title } of stages) {
    await expect(page).toHaveURL(new RegExp(`/${stageOutput(id)}$`, "u"));
    await expect(page.locator(".rail [aria-current]")).toContainText(title);
    await page.locator("main .button").click();
  }
  await expect(page).toHaveURL(/\/start\.html$/u);
});

test("a stage opened from the home page leads back to the whole process", async ({ page }) => {
  await page.goto("index.html");
  await page.locator("#stage-tests h2 a").click();
  await expect(page).toHaveURL(/\/process\/tests\.html$/u);
  await page.getByRole("link", { name: "Весь процесс" }).click();
  await expect(page).toHaveURL(/\/index\.html$/u);
});

test("the name of a tool opens its line in the sources", async ({ page }) => {
  await page.goto("index.html");
  await page.locator("#stage-support .cell-ai a").click();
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
  // The line about the standard stands before the picture, so its link is the first stop.
  await page.keyboard.press("Tab");
  expect((await focused(page)).text).toMatch(/стандарт/u);
  await page.keyboard.press("Tab");
  expect((await focused(page)).text).toBe(stages[0]?.title);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(FIRST_STAGE);
});

for (const file of ["index.html", stageOutput("code")]) {
  test(`every link and closed block of ${file} takes the focus and shows it`, async ({ page }) => {
    await page.goto(file);
    const count = await page.locator("a[href]:visible, pre[tabindex], summary").count();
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

test("a block of commands is copied without the sign before a command", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("start.html");
  await page.getByRole("button", { name: "Скопировать" }).first().click();
  await expect(page.getByRole("status").first()).toHaveText("Скопировано");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toMatch(/^mkdir -p ~\/onec-start/u);
  expect(text).not.toContain("$ ");
});

test("the task for the AI opens under the scene and is copied whole", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(stageOutput("tests"));
  const copy = page.getByRole("button", { name: "Скопировать" });
  await expect(copy).toBeHidden();
  await page.getByText("Задание для ИИ", { exact: true }).click();
  await copy.click();
  await expect(page.getByRole("status")).toHaveText("Скопировано");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toMatch(/^Напиши черновик теста/u);
  expect(text).toContain("ЗаказыПокупателейКлиентСервер");
});
