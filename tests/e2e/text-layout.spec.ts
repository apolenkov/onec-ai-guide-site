// Browser scenarios of the layout check itself: every small page has one fault, and the check must name it.
import { expect, type Page, test } from "@playwright/test";

import { enlarge, faults, jump, LAYOUT_SCRIPT } from "../helpers/text-layout.ts";

const STYLE =
  "body { margin: 0; font: 16px/1.5 Arial, sans-serif; width: 300px } a { color: #000 }";

const PAGES: readonly (readonly [name: string, body: string, found: readonly string[]])[] = [
  [
    "a page without faults",
    `<h1>Порядок</h1><p>Текст со <a href="#a">ссылкой</a> внутри.</p>
     <div style="overflow-x: auto; width: 200px"><p style="width: 400px">Широкая таблица</p></div>`,
    [],
  ],
  [
    "a line cut at the bottom of its block",
    `<div style="overflow: hidden; height: 34px">Первая строка<br>Вторая строка</div>`,
    ["cut: Вторая строка"],
  ],
  [
    "a line hidden as a whole",
    `<div style="overflow: hidden; height: 24px">Первая строка<br>Вторая строка</div>`,
    ["cut: Вторая строка"],
  ],
  [
    "a cut cell inside a block that scrolls sideways",
    `<div style="overflow-x: auto; width: 200px"><div style="width: 400px">
     <div style="overflow: hidden; width: 60px; white-space: nowrap">Длинная ячейка</div></div></div>`,
    ["cut: Длинная ячейка"],
  ],
  [
    "a block that scrolls inside a smaller hidden one",
    `<div style="overflow: hidden; width: 80px"><div style="overflow-x: auto; width: 200px">
     <p style="width: 400px">Широкая таблица</p></div></div>`,
    ["cut: Широкая таблица"],
  ],
  [
    "lines closer than the size of the letters",
    `<p style="font-size: 32px; line-height: 16px; width: 200px">Первая строка</p>`,
    ["tight: Первая строка"],
  ],
  [
    "labels of a drawing over each other",
    `<svg width="300" height="60"><text x="10" y="30">Заявка</text><text x="30" y="32">Код</text></svg>`,
    ["overlap: Заявка | Код"],
  ],
  [
    "a low link outside a sentence",
    `<ul><li><a href="#a">Отдельная ссылка</a></li></ul>`,
    ["small: Отдельная ссылка"],
  ],
  [
    "a page wider than the screen",
    `<div style="width: 2000px">Широкий блок</div>`,
    ["wide: 2000 px"],
  ],
  [
    "a line that starts outside the screen",
    `<p style="margin-left: -30px">Начало строки</p>`,
    ["outside: Начало строки"],
  ],
  [
    "a bar that takes too much of the screen",
    `<div style="position: fixed; inset: 0 0 auto; height: 300px">Меню</div>`,
    ["high bar: 300 px"],
  ],
  [
    "a line under the bar",
    `<div style="position: fixed; inset: 0 0 auto; height: 60px">Меню</div><p>Первая строка</p>`,
    ["covered: Первая строка"],
  ],
  [
    "two words with a slash that break without a hyphen",
    `<p style="width: 80px; overflow-wrap: anywhere">разработка/сопровождение</p>`,
    ["split: разработка/сопровождение"],
  ],
  [
    "an address that breaks",
    `<p style="width: 120px; overflow-wrap: anywhere">https://example.org/very/long/address docs/very-long-name.md</p>`,
    [],
  ],
];

const BAR = "position: fixed; inset: 0 0 auto; height: 60px; background: #fff";
const STAGE = `<div style="height: 1500px"></div><section id="stage"><h2>Этап</h2></section>
<div style="height: 1500px"></div>`;

async function open(page: Page, body: string): Promise<void> {
  await page.route("**/example.html", (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="ru"><style>${STYLE}</style><body>${body}</body></html>`,
    }),
  );
  await page.goto("example.html");
  await page.addScriptTag({ content: LAYOUT_SCRIPT });
}

for (const [name, body, found] of PAGES) {
  test(`the check reads ${name}`, async ({ page }) => {
    await open(page, body);
    expect(await page.evaluate<string[]>(faults(1))).toEqual(found);
  });
}

test("the labels of a drawing grow with the text", async ({ page }) => {
  await open(page, `<svg width="300" height="60"><text x="10" y="30">Заявка</text></svg>`);
  await page.evaluate(enlarge("text", 2));
  await expect(page.locator("text")).toHaveCSS("font-size", "32px");
});

test("the check finds a heading under the bar after a jump", async ({ page }) => {
  await open(page, `<div style="${BAR}"></div>${STAGE}`);
  const covered = await page.evaluate<string[]>(jump("stage", 1));
  expect(covered).toEqual(["jump: #stage is covered or off the screen"]);
  await page.addStyleTag({ content: "html { scroll-padding-top: 80px }" });
  expect(await page.evaluate<string[]>(jump("stage", 1))).toEqual([]);
});
