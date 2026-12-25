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
/** The two pages of the deck: the first shows slides 1-11, the second slides 12-16. */
const DECK_PAGES = ["phone.html", "phone-ai.html"] as const;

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

test("the first page shows slides 1 to 11, the second shows 12 to 16", () => {
  const handsOn = pageText("phone.html");
  const withAi = pageText("phone-ai.html");
  for (let slide = 1; slide <= 11; slide += 1) {
    assert.ok(handsOn.includes(`id="s${String(slide)}"`), `phone.html: s${String(slide)}`);
    assert.ok(!withAi.includes(`id="s${String(slide)}"`), `phone-ai.html: s${String(slide)}`);
  }
  for (let slide = 12; slide <= 16; slide += 1) {
    assert.ok(withAi.includes(`id="s${String(slide)}"`), `phone-ai.html: s${String(slide)}`);
    assert.ok(!handsOn.includes(`id="s${String(slide)}"`), `phone.html: s${String(slide)}`);
  }
});

test("the end of the first page links to the second, and the second leads back", () => {
  assert.match(pageText("phone.html"), /href="phone-ai\.html"/u);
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
    ["phone.html", 3],
    ["phone.html", 4],
    ["phone.html", 5],
    ["phone.html", 6],
    ["phone.html", 7],
    ["phone.html", 8],
    ["phone.html", 9],
    ["phone.html", 10],
    ["phone.html", 11],
    ["phone-ai.html", 12],
    ["phone-ai.html", 13],
  ];
  for (const [page, slide] of steps) {
    const files = exampleFiles(page, slide);
    assert.ok(files.length > 0, `${page}: slide ${String(slide)} has no link to the example`);
    for (const file of files) {
      assert.ok(existsSync(join(REPO_ROOT, file)), `${page} s${String(slide)}: ${file}`);
    }
  }
});
