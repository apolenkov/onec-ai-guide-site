// Browser scenarios for navigation, return routes and course map fragments.
import { expect, test } from "@playwright/test";

import { chapterLinks } from "./chapter-links.ts";

const OPEN_STAGE = "details.stage[open]";

interface PracticeRoute {
  readonly link: string;
  readonly label: string;
  readonly step: string;
}

const PRACTICE_ROUTES: readonly PracticeRoute[] = [
  {
    link: "Посмотреть применение ИИ в бизнес-процессах",
    label: "К практике «Пример заказа»",
    step: "experience",
  },
  {
    link: "Как выбрать вариант работы с ИИ",
    label: "К практике «Выбор инструмента»",
    step: "choice",
  },
  {
    link: "Кто за что отвечает",
    label: "К практике «Путь задачи»",
    step: "workflow",
  },
];

test("every course map anchor opens its place on the landing page", async ({ page }) => {
  await page.goto("index.html");
  const ids: string[] = await page.evaluate(() =>
    [...document.querySelectorAll('[id^="stage-"], [id^="practice-"], [id^="chapter-"]')].map(
      (element) => element.id,
    ),
  );
  expect(ids.length).toBeGreaterThan(0);
  for (const id of ids) {
    await page.goto(`index.html#${id}`);
    await expect.soft(page.locator(`#${id}`), `#${id} should be in view`).toBeInViewport();
  }
});

test("a chapter opened from a map stage returns to that stage", async ({ page }) => {
  await page.goto("journey.html#code");
  const stage = page.locator("details.stage#code");
  await stage.locator(".stage-references summary").click();
  await stage.getByRole("link", { name: "Astra Developer Platform: функции и границы" }).click();

  await expect(page).toHaveURL(/docs\/astra-platform\.html\?stage=code$/);
  const back = page.locator("nav.course-topbar [data-return-link]");
  await expect(back).toHaveText("К этапу «Код»");
  await expect(page.locator("nav.course-topbar [data-course-map]")).toHaveAttribute(
    "href",
    /index\.html#stage-code$/,
  );

  await back.click();
  await expect(page).toHaveURL(/journey\.html#code$/);
  await expect(stage).toHaveAttribute("open", "");
  await expect(page.locator("details.stage#tests")).not.toHaveAttribute("open", "");
});

test("the links of a chapter keep the stage the reader came from", async ({ page }) => {
  await page.goto("docs/tools.html?stage=tests");
  const hrefs = await chapterLinks(page);
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    expect(new URL(href).searchParams.get("stage"), href).toBe("tests");
  }
});

for (const route of PRACTICE_ROUTES) {
  test(`a chapter opened from practice step #${route.step} returns there`, async ({ page }) => {
    await page.goto(`practice.html#${route.step}`);
    // The menu names the same pages, so the link is taken from the step.
    const step = page.locator(`section#${route.step}`);
    await step.getByRole("link", { name: route.link, exact: true }).click();

    const back = page.locator("nav.course-topbar [data-return-link]");
    await expect(back).toHaveText(route.label);
    await back.click();
    await expect(page).toHaveURL(new RegExp(`/practice\\.html#${route.step}$`));
    await expect(page.locator(`section#${route.step}`)).toBeVisible();
  });
}

test("the practice page shows one step at a time", async ({ page }) => {
  await page.goto("practice.html#choice");
  const steps = page.getByRole("navigation", { name: "Шаги разбора" });

  await expect(page.locator("section#choice")).toBeVisible();
  await expect(page.locator("section#experience")).toBeHidden();
  await expect(steps.getByRole("link", { name: /Выбор инструмента/ })).toHaveAttribute(
    "aria-current",
    "step",
  );

  await steps.getByRole("link", { name: /Путь задачи/ }).click();
  await expect(page.locator("section#workflow")).toBeVisible();
  await expect(page.locator("section#choice")).toBeHidden();
});

test("the map opens one stage at a time and the address follows it", async ({ page }) => {
  await page.goto("journey.html#design");
  const stageCount = await page.locator("details.stage").count();
  await expect(page.locator(OPEN_STAGE)).toHaveCount(1);
  await expect(page.locator("details.stage#design")).toHaveAttribute("open", "");
  await expect(page.locator("details.stage#design")).toHaveAttribute("aria-current", "step");
  await expect(page.locator("[data-stage-step]")).toHaveText(`Этап 2 из ${String(stageCount)}`);
  await expect(page.locator("#reading-position")).toContainText(`Этап 2 из ${String(stageCount)}`);

  await page.locator("details.stage#code > summary").click();
  await expect(page).toHaveURL(/#code$/);
  await expect(page.locator(OPEN_STAGE)).toHaveCount(1);
  await expect(page.locator("details.stage#code")).toHaveAttribute("open", "");

  await page.locator("details.stage#code > summary").click();
  await expect(page).toHaveURL(/#stages$/);
  await expect(page.locator(OPEN_STAGE)).toHaveCount(0);
  await expect(page.locator(".reader-locator")).toBeHidden();
  await expect(page.locator("[data-stage-step]")).toHaveText("Все этапы");
});

test("the buttons open and close all stages and all situations", async ({ page }) => {
  for (const [address, blocks] of [
    ["journey.html", "details.stage"],
    ["practice.html#choice", ".choice-card"],
  ] as const) {
    await page.goto(address);
    const all = page.locator(blocks);
    await page.getByRole("button", { name: "Раскрыть все" }).click();
    await expect(page.locator(`${blocks}[open]`)).toHaveCount(await all.count());
    await page.getByRole("button", { name: "Свернуть все" }).click();
    await expect(page.locator(`${blocks}[open]`)).toHaveCount(0);
  }
});

test("unknown return parameters leave chapter links unchanged", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", (dialog) => {
    dialogs.push(dialog.message());
    return dialog.dismiss();
  });
  const hrefs = (): Promise<(string | null)[]> =>
    page
      .locator("a")
      .evaluateAll((elements) => elements.map((element) => element.getAttribute("href")));

  await page.goto("docs/tools.html");
  const plain = await hrefs();
  const stage = encodeURIComponent("<img src=x onerror=alert(1)>");
  const from = encodeURIComponent("javascript:alert(1)");
  await page.goto(`docs/tools.html?stage=${stage}&from=${from}`);

  expect(await hrefs()).toEqual(plain);
  await expect(page.locator("img[src='x']")).toHaveCount(0);
  expect(dialogs).toEqual([]);
});
