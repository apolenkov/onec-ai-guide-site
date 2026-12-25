// Tests of the phone deck pages: the split under the size guard, the link between the pages,
// the scripts they load and the example files their slides name.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const SLIDES = import.meta.dirname;
const REPO_ROOT = join(SLIDES, "..", "..", "..");
/** GitHub shows files under /blob/ and folders under /tree/; both point into the same repository tree. */
const RAW_ROOTS = [
  "https://github.com/apolenkov/onec-ai-guide-site/blob/main/",
  "https://github.com/apolenkov/onec-ai-guide-site/tree/main/",
] as const;
/** The limit of the maintainer's agent-size-guard, in bytes per file. */
const FILE_LIMIT = 20_000;
/** The three pages of the deck: the first shows slides 1-8, the checks page 9-11, the second 12-19. */
const DECK_PAGES = ["phone.html", "phone-checks.html", "phone-ai.html"] as const;

function pageText(page: string): string {
  return readFileSync(join(SLIDES, page), "utf8");
}

function slideText(page: string, slide: number): string {
  const html = pageText(page);
  const place = new RegExp(`id="s${String(slide)}"[\\s\\S]*?<\\/section>`, "u").exec(html)?.[0];
  if (place === undefined) throw new Error(`no slide s${String(slide)} in ${page}`);
  return place;
}

function exampleFiles(page: string, slide: number): string[] {
  return [...slideText(page, slide).matchAll(/href="([^"]+)"/gu)]
    .map((match) => match[1] ?? "")
    .map((href) => [href, RAW_ROOTS.find((root) => href.startsWith(root))] as const)
    .filter(([, root]) => root !== undefined)
    .map(([href, root]) => decodeURI(href.slice(root?.length ?? 0).split(/[?#]/u)[0] ?? ""));
}

test("every file of the deck stays under the size guard of 20 000 bytes", () => {
  for (const name of readdirSync(SLIDES)) {
    const size = statSync(join(SLIDES, name)).size;
    assert.ok(size <= FILE_LIMIT, `${name}: ${String(size)} bytes`);
  }
});

test("the first page shows slides 1 to 8, the checks page 9 to 11 and the second page 12 to 19", () => {
  const handsOn = pageText("phone.html");
  const checks = pageText("phone-checks.html");
  const withAi = pageText("phone-ai.html");
  for (let slide = 1; slide <= 8; slide += 1) {
    assert.ok(handsOn.includes(`id="s${String(slide)}"`), `phone.html: s${String(slide)}`);
    assert.ok(!checks.includes(`id="s${String(slide)}"`), `phone-checks.html: s${String(slide)}`);
    assert.ok(!withAi.includes(`id="s${String(slide)}"`), `phone-ai.html: s${String(slide)}`);
  }
  for (let slide = 9; slide <= 11; slide += 1) {
    assert.ok(checks.includes(`id="s${String(slide)}"`), `phone-checks.html: s${String(slide)}`);
    assert.ok(!handsOn.includes(`id="s${String(slide)}"`), `phone.html: s${String(slide)}`);
    assert.ok(!withAi.includes(`id="s${String(slide)}"`), `phone-ai.html: s${String(slide)}`);
  }
  for (let slide = 12; slide <= 19; slide += 1) {
    assert.ok(withAi.includes(`id="s${String(slide)}"`), `phone-ai.html: s${String(slide)}`);
    assert.ok(!handsOn.includes(`id="s${String(slide)}"`), `phone.html: s${String(slide)}`);
    assert.ok(!checks.includes(`id="s${String(slide)}"`), `phone-checks.html: s${String(slide)}`);
  }
});

/** The cards of the eight steps, in their order. */
function stepsOf(slide: string): readonly string[] {
  const steps = [...slide.matchAll(/<article class="s(\d+)[^"]*">/gu)].map((match) => match[1]);
  assert.deepEqual(steps, ["1", "2", "3", "4", "5", "6", "7", "8"]);
  const gates = [...slide.matchAll(/<article class="s(\d) gate"/gu)].map((match) => match[1]);
  assert.deepEqual(
    gates,
    ["5", "6", "7"],
    "the gates are the checks before the common configuration",
  );
  const blocks = slide.match(/<article[\s\S]*?<\/article>/gu) ?? [];
  assert.equal(blocks.length, steps.length, "every card is closed");
  return blocks;
}

test("the first slide of the second page shows the eight steps of the way with the help of AI", () => {
  const slide = slideText("phone-ai.html", 12);
  for (const block of stepsOf(slide)) {
    assert.match(block, /<p class="w">/u, "who");
    assert.match(block, /<p class="d">/u, "does");
    assert.match(block, /<p class="a">/u, "how AI helps");
  }
});

test("slide two shows the eight steps, every one has a who, a deed and a tool, and the returns below", () => {
  const slide = slideText("phone.html", 2);
  for (const block of stepsOf(slide)) {
    assert.match(block, /<p class="w">/u, "who");
    assert.match(block, /<p class="d">/u, "does");
    assert.match(block, /<p class="b">/u, "by what");
  }
  assert.match(slide, /Не прошли шаги 5, 6 или 7: назад к разработчику/u);
});

test("the pages of the deck link forward one to another and back", () => {
  assert.match(pageText("phone.html"), /href="phone-checks\.html"/u);
  assert.match(pageText("phone-checks.html"), /href="phone-ai\.html"/u);
  assert.match(pageText("phone-checks.html"), /href="phone\.html"/u);
  assert.match(pageText("phone-ai.html"), /href="phone\.html"/u);
});

test("both pages load the deck script and the notes script of the deck", () => {
  for (const page of DECK_PAGES) {
    const html = pageText(page);
    for (const script of ["phone-notes.js", "deck.js", "code-scroll.js"]) {
      assert.match(
        html,
        new RegExp(`<script src="${script}" defer></script>`, "u"),
        `${page}: ${script}`,
      );
    }
    assert.doesNotMatch(html, /id="deckNotes"/u, page);
    assert.match(html, /data-chapters="/u, page);
  }
});

test("every step slide of the deck links a file that lies in the repository", () => {
  const steps: readonly (readonly [string, number])[] = [
    ["phone.html", 4],
    ["phone.html", 5],
    ["phone.html", 6],
    ["phone.html", 7],
    ["phone.html", 8],
    ["phone-checks.html", 9],
    ["phone-checks.html", 10],
    ["phone-checks.html", 11],
    ["phone-ai.html", 13],
    ["phone-ai.html", 16],
  ];
  for (const [page, slide] of steps) {
    const files = exampleFiles(page, slide);
    assert.ok(files.length > 0, `${page}: slide ${String(slide)} has no link to the example`);
    for (const file of files) {
      assert.ok(existsSync(join(REPO_ROOT, file)), `${page} s${String(slide)}: ${file}`);
    }
  }
});
