// Browser scenarios for published addresses: every recorded page, id and reading context still brings the
// reader to the place and back, with JavaScript and without it.
import { expect, type Locator, type Page, test } from "@playwright/test";

import { PART_SUFFIX, SITE_URL, staysOpen } from "../../scripts/lib/site.ts";
import { recorded } from "../../scripts/recorded-addresses.ts";
import { chapterLinks } from "./chapter-links.ts";

interface Origin {
  /** The query of the chapter address. */
  readonly context: string;
  /** The place in the contents. */
  readonly map: string;
  /** The link back to where the reader came from. */
  readonly back: { readonly link: string; readonly label: string; readonly address: string };
}

const SITE_PATH = new URL(SITE_URL).pathname;
const MODES = [
  { name: "with JavaScript", javaScriptEnabled: true },
  { name: "without JavaScript", javaScriptEnabled: false },
];
const IN_VIEW = "in view";
const LOOKUP_MS = 1_000;
const HTTP_OK = 200;
const RETURN_LINK = "[data-return-link]";
// The map script writes the current stage here. Without JavaScript it is hidden: a label, not a section.
const LABELS = new Set(["journey.html#reading-position"]);

const STAGES: Readonly<Record<string, string>> = {
  requirements: "Требования",
  design: "Проектирование",
  code: "Код",
  review: "Ревью",
  tests: "Тесты",
  delivery: "Выпуск",
  support: "Сопровождение",
};
const PRACTICE_STEPS: Readonly<Record<string, string>> = {
  experience: "Пример заказа",
  choice: "Выбор инструмента",
  workflow: "Структура проекта",
};
const LANDING_SECTIONS: Readonly<Record<string, string>> = {
  overview: "sources",
  summary: "summary",
  tools: "tools",
  team: "team",
};
// An exercise template and the chapter that sets the exercise.
const EXERCISES: Readonly<Record<string, string>> = {
  "case-card": "evidence",
  "choice-sheet": "decision",
  "stage-map": "sdlc-research",
  "training-plan": "learning",
};

const ORIGINS: readonly Origin[] = [
  ...Object.entries(STAGES).map(([stage, title]) => ({
    context: `stage=${stage}`,
    map: `stage-${stage}`,
    back: {
      link: RETURN_LINK,
      label: `К этапу «${title}»`,
      address: `journey.html#${stage}`,
    },
  })),
  ...Object.entries(PRACTICE_STEPS).map(([step, title]) => ({
    context: `from=${step}`,
    map: `practice-${step}`,
    back: {
      link: RETURN_LINK,
      label: `К практике «${title}»`,
      address: `practice.html#${step}`,
    },
  })),
  ...Object.entries(LANDING_SECTIONS).map(([from, section]) => ({
    context: `from=${from}`,
    map: section,
    back: {
      link: "[data-course-map]",
      label: "← Оглавление",
      address: `index.html#${section}`,
    },
  })),
];

function originOf(context: string): Origin {
  const origin = ORIGINS.find((candidate) => candidate.context === context);
  if (origin === undefined) throw new Error(`unknown reading context: ${context}`);
  return origin;
}

/** The lower edge of the bar that stays at the top of the window: a heading above it is not seen. */
async function headerEdge(page: Page): Promise<number> {
  const bar = await page
    .locator("nav.course-topbar")
    .boundingBox({ timeout: LOOKUP_MS })
    .catch(() => null);
  return bar === null ? 0 : bar.y + bar.height;
}

/** The highest place a target may have: a heading stands below the bar, a whole block may begin behind it. */
async function topLimit(page: Page, place: Locator): Promise<number> {
  const isHeading = await place.evaluate((element) => /^H[1-6]$/.test(element.tagName));
  return (isHeading ? await headerEdge(page) : 0) - 1;
}

/** Where the top of the place with this id is; a moved section leaves its id inside a link to the new place. */
async function placeOf(page: Page, id: string): Promise<string> {
  const target = page.locator(`[id="${id}"]`);
  const bookmark = await target
    .getAttribute("data-bookmark", { timeout: LOOKUP_MS })
    .catch(() => null);
  const place = bookmark === null ? target : page.locator(`a[href="${bookmark}"]`, { has: target });
  const box = await place.boundingBox({ timeout: LOOKUP_MS }).catch(() => null);
  if (box === null) return "not shown";
  if (box.y < (await topLimit(page, place))) return "above the window or under the header";
  return box.y < (page.viewportSize()?.height ?? 0) ? IN_VIEW : "below the window";
}

async function expectPlace(page: Page, id: string): Promise<void> {
  await expect.soft.poll(() => placeOf(page, id), { message: `the place of #${id}` }).toBe(IN_VIEW);
}

async function expectContext(page: Page, origin: Origin): Promise<void> {
  await expect(page.locator("[data-course-map]")).toHaveAttribute(
    "href",
    new RegExp(`index\\.html#${origin.map}$`),
  );
  const [[key = "", value = ""] = []] = new URLSearchParams(origin.context);
  for (const href of await chapterLinks(page)) {
    expect(new URL(href).searchParams.get(key), href).toBe(value);
  }
}

/** "Back" and "Next" of a chapter carry the context too; a link to the course map does not need it. */
async function expectFooterContext(page: Page, origin: Origin): Promise<void> {
  const hrefs = await chapterLinks(page, "nav.course-footer");
  expect(hrefs.length, "footer links to chapters").toBeGreaterThan(0);
  for (const href of hrefs) expect(new URL(href).search, href).toBe(`?${origin.context}`);
}

/** Opens the address after a blank page: like a bookmark, not as a jump on the page. */
async function openBookmark(page: Page, file: string, id: string): Promise<void> {
  await page.goto("about:blank");
  await page.goto(`${SITE_PATH}${file}#${encodeURIComponent(id)}`);
}

test.describe.configure({ timeout: 120_000 });

for (const { name, javaScriptEnabled } of MODES) {
  test.describe(name, () => {
    test.use({ javaScriptEnabled });

    for (const [file, ids] of Object.entries(recorded.pages)) {
      test(`${file} opens, and each of its ids leads to its place`, async ({ page }) => {
        const response = await page.goto(SITE_PATH + file);
        expect(response?.status()).toBe(HTTP_OK);
        await expect(page.locator("h1").first()).toBeVisible();
        for (const id of ids.filter((one) => !LABELS.has(`${file}#${one}`))) {
          await openBookmark(page, file, id);
          await expectPlace(page, id);
        }
      });
    }

    test("the old place of a moved section shows the link to the new one", async ({ page }) => {
      const body =
        '<h1>Глава</h1><p style="height: 3000px"></p>' +
        '<a href="tools.html#main"><span id="old" data-bookmark="tools.html#main"></span>Раздел</a>';
      await page.route("**/docs/moved.html", (route) =>
        route.fulfill({ contentType: "text/html; charset=utf-8", body }),
      );
      await page.goto(`${SITE_PATH}docs/moved.html#old`);
      await expectPlace(page, "old");
      await page.getByRole("link", { name: "Раздел" }).click();
      await expect(page).toHaveURL(`${SITE_PATH}docs/tools.html#main`);
    });
  });
}

for (const origin of ORIGINS) {
  test(`a chapter opened with ?${origin.context} leads back to its origin`, async ({ page }) => {
    await page.goto(`${SITE_PATH}docs/tools.html?${origin.context}`);
    await expectContext(page, origin);

    const back = page.locator(origin.back.link);
    await expect(back).toHaveText(origin.back.label);
    await back.click();
    await expect(page).toHaveURL(SITE_PATH + origin.back.address);
    await expectPlace(page, new URL(page.url()).hash.slice(1));
  });
}

const chapters = Object.keys(recorded.pages)
  .filter(staysOpen)
  .filter((file) => /^(?:docs|templates)\//u.test(file));
for (const file of chapters) {
  // An exercise template returns to its exercise instead of the stage or the practice step.
  const isExercise = Object.keys(EXERCISES).some((name) => file.startsWith(`templates/${name}`));

  test(`${file} keeps the stage and the practice step`, async ({ page }) => {
    for (const context of ["stage=code", "from=choice"]) {
      const origin = originOf(context);
      await page.goto(`${SITE_PATH}${file}?${context}`);
      await expectContext(page, origin);
      await expect(page.locator(RETURN_LINK)).toHaveText(isExercise ? [] : [origin.back.label]);
    }
  });
}

for (const file of chapters.filter((one) => one.startsWith("docs/"))) {
  test(`${file} carries the stage and the practice step to its neighbours`, async ({ page }) => {
    for (const context of ["stage=code", "from=choice"]) {
      await page.goto(`${SITE_PATH}${file}?${context}`);
      await expectFooterContext(page, originOf(context));
    }
  });
}

const contextUrls = recorded.contextLinks.map((link) => new URL(link, SITE_URL));

for (const { pathname, search, hash } of contextUrls.filter(
  (url) => !url.searchParams.has("part"),
)) {
  const address = pathname + search + hash;
  test(`the published link ${decodeURI(address)} keeps its context`, async ({ page }) => {
    await page.goto(address);
    await expectContext(page, originOf(search.slice(1)));
    if (hash) await expectPlace(page, decodeURIComponent(hash.slice(1)));
  });
}

for (const url of contextUrls.filter(({ searchParams }) => searchParams.has("part"))) {
  const address = url.pathname + url.search;
  const template = url.pathname.slice(SITE_PATH.length);
  const exercise = template.replace(/^templates\/|(?:-example)?\.html$/gu, "");

  test(`the published link ${address} returns to the exercise`, async ({ page }) => {
    await page.goto(address);
    await page.locator("[data-exercise-back]").first().click();
    await expect(page).toHaveURL(new RegExp(`/docs/${EXERCISES[exercise] ?? ""}\\.html#`));
    await expect(page.locator(`a[href="../${template}"]`).first()).toBeVisible();
  });
}

// A former address of a chapter part, with a section it held.
const moved = Object.entries(recorded.pages).filter(([file]) => !staysOpen(file));

for (const [file, ids] of moved) {
  const id = ids.filter((one) => one !== "main").at(-1) ?? "main";
  const chapter = file.replace(PART_SUFFIX, "");
  const hash = `#${encodeURIComponent(id)}`;

  test(`${file} moves to its chapter with the section and the context`, async ({ page }) => {
    await page.goto(`${SITE_PATH}${file}?from=choice${hash}`);
    await expect(page).toHaveURL(`${SITE_PATH}${chapter}?from=choice${hash}`);
    await expectPlace(page, id);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test(`${file} shows the link to its chapter`, async ({ page }) => {
      await page.goto(SITE_PATH + file);
      await page.getByRole("link", { name: "Открыть этот раздел в главе" }).click();
      await expect(page).toHaveURL(new RegExp(`/${chapter.replaceAll(".", "\\.")}#`));
    });
  });
}
