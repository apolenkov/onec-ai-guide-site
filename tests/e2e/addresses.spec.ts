// Browser scenarios for published addresses: every recorded page and place still brings the reader to a page of the
// guide, with JavaScript and without it.
import { expect, type Page, test } from "@playwright/test";

import { courseMoves, formerPages, HOME } from "../../courses/ai-sdlc/site/build-config.ts";
import { stages } from "../../courses/ai-sdlc/site/guide/stages.ts";
import { movedTo, ownPlaces } from "../../courses/ai-sdlc/site/publication/moved-pages.ts";
import { SITE_URL } from "../../scripts/lib/site.ts";
import { recorded } from "../../scripts/recorded-addresses.ts";
import { expectUnderMenu } from "../helpers/place.ts";

const SITE_PATH = new URL(SITE_URL).pathname;
const HTTP_NOT_FOUND = 404;

/** A new place after # is where the reader has to arrive: it stands under the menu. */
async function expectNewPlace(page: Page, target: string): Promise<void> {
  const [, id] = target.split("#");
  if (id !== undefined) await expectUnderMenu(page, `[id="${id}"]`, { near: false });
}

/** Whether the place with this id is on the screen; an empty mark stands for the block around it. */
async function expectPlace(page: Page, id: string): Promise<void> {
  const top = page.locator(`[id="${id}"]`).evaluate((mark) => {
    const block = mark.closest("p, li, section, details, main") ?? mark;
    return block.getBoundingClientRect().top;
  });
  expect.soft(await top, `#${id}`).toBeLessThan(page.viewportSize()?.height ?? 0);
}

for (const { output, ids } of formerPages) {
  const target = SITE_PATH + movedTo(output);

  test(`${output} moves to its new page`, async ({ page }) => {
    const last = encodeURIComponent(ids.at(-1) ?? "main");
    for (const context of ["", "?from=choice"]) {
      await page.goto("about:blank");
      await page.goto(SITE_PATH + output + context);
      await expect(page).toHaveURL(target);
      await expectNewPlace(page, target);
    }
    const place = output === "practice.html" || output === "journey.html" ? "" : `#${last}`;
    await page.goto("about:blank");
    await page.goto(SITE_PATH + output + place);
    await expect(page).toHaveURL(target);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test(`${output} shows the link to its new page at every saved place`, async ({ page }) => {
      await page.goto(SITE_PATH + output);
      await expect(page.locator("h1")).toBeVisible();
      for (const id of ids) await expectPlace(page, id);
      await page.locator("a[data-moved]").click();
      await expect(page).toHaveURL(target);
      await expectNewPlace(page, target);
    });
  });
}

/** Every recorded place that leads to a page of its own. */
const placesWithPages = formerPages.flatMap(({ output, ids }) =>
  [...ownPlaces(output)]
    .filter(([id]) => ids.includes(id))
    .map(([id, target]) => ({ output, id, target })),
);

for (const { output, id, target } of placesWithPages) {
  test(`${output}#${id} opens the page of this place`, async ({ page }) => {
    await page.goto(`${SITE_PATH}${output}#${encodeURIComponent(id)}`);
    await expect(page).toHaveURL(SITE_PATH + target);
  });
}

test("a saved place with a broken encoding opens the main page of its address", async ({
  page,
}) => {
  await page.goto(`${SITE_PATH}journey.html#%D0%`);
  await expect(page).toHaveURL(SITE_PATH + movedTo("journey.html"));
});

for (const { id } of stages) {
  test(`the stage #${id} of the former stage page opens its place`, async ({ page }) => {
    await page.goto(`${SITE_PATH}journey.html#${id}`);
    await expect(page).toHaveURL(`${SITE_PATH}ai.html#${id}`);
    await expectUnderMenu(page, `#${id}`);
    await page.goto(`${SITE_PATH}index.html#stage-${id}`);
    await expect(page.locator(`#stage-${id} h2`)).toBeInViewport();
  });
}

test("every other saved place of the home page is on its first screen", async ({ page }) => {
  await page.goto(SITE_PATH);
  // The stages and the tools of a team have places of their own further down the page.
  const lower = new Set(["tools", "team", ...stages.map(({ id }) => id)]);
  const saved = (recorded.pages[HOME] ?? []).filter(
    (id) => !id.startsWith("stage-") && !lower.has(id),
  );
  expect(saved.length).toBeGreaterThan(0);
  for (const id of saved) await expectPlace(page, id);
});

test("a former blank for downloading leads where its page leads", async ({ page }) => {
  for (const [file, target] of [
    ["templates/case-card.md", SITE_PATH + movedTo("templates/case-card.html")],
    ["templates/pilot.csv", `${SITE_PATH}ai.html`],
  ] as const) {
    const response = await page.goto(SITE_PATH + file, { waitUntil: "commit" });
    expect(response?.status()).toBe(HTTP_NOT_FOUND);
    await expect(page).toHaveURL(target);
  }
});

test("an unknown address offers the process", async ({ page }) => {
  await page.goto(`${SITE_PATH}docs/none/none.html`);
  await expect(page.locator("h1")).toHaveText("Страница не найдена");
  await expect(page.locator("main .button")).toHaveAttribute("href", SITE_URL);
});

/** The eight addresses of the course: each of them leads to its own place on GitHub. */
const courseTo = new Map(courseMoves.map(({ output, to }) => [output, to]));

/** The test checks our address, not GitHub: the answer of GitHub is replaced. */
async function answerForGitHub(page: Page): Promise<void> {
  await page.route("https://github.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>GitHub</h1>" }),
  );
}

for (const [output, to] of courseTo) {
  test(`${output} leads to its place on GitHub`, async ({ page }) => {
    await answerForGitHub(page);
    await page.goto(SITE_PATH + output);
    await expect(page).toHaveURL(to);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test(`${output} shows the link to its place on GitHub`, async ({ page }) => {
      await answerForGitHub(page);
      await page.goto(SITE_PATH + output);
      await expect(page.locator("h1")).toBeVisible();
      await page.locator("a[data-moved]").click();
      await expect(page).toHaveURL(to);
    });
  });
}
