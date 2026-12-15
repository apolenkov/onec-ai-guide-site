// Tests of decks whose last slides live in slides-N.browser.ts: the page and the print copy show every slide, in order.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";

import { DomUtils, parseDocument } from "htmlparser2";

import { toBrowserJs } from "../../../tools/lib/browser.ts";
import { browserSource, scriptFiles, writePrintPage } from "./build.ts";
import { fillData } from "./data-tokens.ts";

const slidesDir = import.meta.dirname;

/** Each deck, how many slides it shows and the scripts of its folder in the order its page loads them. */
const DECKS: readonly { dir: string; slides: number; local: readonly string[] }[] = [
  { dir: "ai-in-1c-development", slides: 9, local: ["slides-2.js"] },
  { dir: "sdlc-standard-and-ai", slides: 15, local: ["slides-1.js", "slides-2.js", "slides-3.js"] },
];

/** The slides of one page fragment, as their text: a slide is the same slide when its words and their order are. */
function slideTexts(html: string): string[] {
  return DomUtils.findAll((el) => el.name === "section", parseDocument(html).children).map((el) =>
    DomUtils.textContent(el).replace(/\s+/g, " ").trim(),
  );
}

/** The markup a deck script inserts into the stage: the script is one `insertAdjacentHTML("beforeend", \`...\`)` call. */
function insertedMarkup(js: string): string {
  const calls = js.match(/insertAdjacentHTML\(/g) ?? [];
  assert.equal(calls.length, 1, "скрипт колоды вставляет разметку одним вызовом");
  const markup = /insertAdjacentHTML\(\s*"beforeend",\s*`([^`]*)`/.exec(js)?.[1];
  assert.ok(markup !== undefined, "вставка в конец #stage");
  return markup;
}

/** The slides the page has when its scripts have run: its own sections, then what each script inserts. */
function pageSlides(html: string, scripts: readonly string[]): string[] {
  return [...slideTexts(html), ...scripts.flatMap((js) => slideTexts(insertedMarkup(js)))];
}

/** The print copy of a deck, written in a folder of its own with the shared scripts the build writes beside it. */
function printedPage(t: TestContext, dir: string): string {
  const root = mkdtempSync(join(tmpdir(), "onec-split-"));
  t.after(() => {
    rmSync(root, { recursive: true, force: true });
  });
  const deckCopy = join(root, dir);
  mkdirSync(deckCopy);
  cpSync(join(slidesDir, dir), deckCopy, {
    recursive: true,
    filter: (path) => !/(fonts|video|\.png|\.mp4)/.test(path),
  });
  cpSync(join(slidesDir, "links.browser.ts"), join(root, "links.browser.ts"));
  return readFileSync(writePrintPage(deckCopy), "utf8");
}

type Deck = (typeof DECKS)[number];

const indexOf = (dir: string): string => readFileSync(join(slidesDir, dir, "index.html"), "utf8");

/** The browser code of the scripts of a deck, filled from data/, in the order its page loads them. */
const scriptsOf = ({ dir, local }: Deck): string[] =>
  local.map((src) =>
    fillData(toBrowserJs(readFileSync(join(slidesDir, dir, browserSource(src)), "utf8"))),
  );

function pageOrderTest({ dir, local }: Deck): void {
  test(`${dir}: страница грузит скрипты колоды по порядку, пролистывание идёт последним`, () => {
    const index = indexOf(dir);
    assert.deepEqual(scriptFiles(index), [...local, "../links.js", "../deck.js"]);
    assert.ok(!/<script[^>]*\b(defer|async)\b/.test(index), "defer и async меняют порядок");
    assert.ok(!/<script[^>]*\btype=/.test(index), "модули грузятся позже обычных скриптов");
  });
}

function slidesTest(deck: Deck): void {
  test(`${deck.dir}: слайды из скриптов стоят после слайдов страницы, все ${String(deck.slides)} на месте`, () => {
    const all = pageSlides(fillData(indexOf(deck.dir)), scriptsOf(deck));
    assert.equal(all.length, deck.slides);
    assert.equal(new Set(all).size, deck.slides, "слайды не повторяются");
  });
}

function printTest(deck: Deck): void {
  test(`${deck.dir}: печатная копия собирает те же слайды в том же порядке`, (t) => {
    const printed = printedPage(t, deck.dir);
    assert.deepEqual(
      scriptFiles(printed),
      ["../links.js", "../deck.js"],
      "скрипты колоды встали внутрь страницы",
    );
    const inline = DomUtils.findAll(
      (el) => el.name === "script" && !("src" in el.attribs),
      parseDocument(printed).children,
    ).map((el) => DomUtils.textContent(el));
    assert.equal(inline.length, deck.local.length);
    const expected = pageSlides(fillData(indexOf(deck.dir)), scriptsOf(deck));
    assert.deepEqual(pageSlides(printed, inline), expected);
  });
}

DECKS.forEach((deck) => {
  pageOrderTest(deck);
  slidesTest(deck);
  printTest(deck);
});
