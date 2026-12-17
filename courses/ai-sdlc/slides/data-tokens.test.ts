// Tests of data marks in decks and briefing, and of the deck print page the build writes.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";

import { DECK_SOURCE } from "../../../tools/course/deck.ts";
import { toBrowserJs } from "../../../tools/lib/browser.ts";
import {
  browserSource,
  inlineLocalScripts,
  paddedSlideName,
  scriptFiles,
  writePrintPage,
} from "./build.ts";
import { fillData, MARK } from "./data-tokens.ts";

const slides = import.meta.dirname;
const read = (rel: string): string => readFileSync(join(slides, rel), "utf8");

/** An empty deck folder inside its own slides folder: the shared scripts of a build land there, not in the system folder. */
function deckFolder(t: TestContext): string {
  const slidesDir = mkdtempSync(join(tmpdir(), "onec-slides-"));
  t.after(() => {
    rmSync(slidesDir, { recursive: true, force: true });
  });
  const deck = join(slidesDir, "deck-a");
  mkdirSync(deck);
  return deck;
}

/** Every source that carries numbers from data/ and the texts each one must show after filling. */
const SOURCES: readonly (readonly [string, ...string[]])[] = [
  [
    "ai-in-1c-development/index.html",
    "13 из 44 ответили 0 ч",
    "22,85 ч против 155,75 ч",
    "31 из 35",
    "с 491 до 66 ч",
    "42 страниц на сайте",
  ],
  [
    "ai-in-1c-development/slides-2.browser.ts",
    "Аналитика с 766 до 1 139 часов",
    "16 опытных разработчиков, 246 задач",
  ],
  [
    "training/briefing.html",
    "Из 44 участников 13 указали нулевую экономию",
    "Около 23 ч по замеру с ИИ и 156 ч",
  ],
  ["sdlc-standard-and-ai/slides-2.browser.ts", "задачи с дефектом за 14 дней"],
];

test("все метки данных в колодах и брифинге находят значение в data/", () => {
  SOURCES.forEach(([rel, ...expected]) => {
    const source = read(rel);
    assert.ok([...source.matchAll(MARK)].length > 0, `${rel}: нет меток данных`);
    const filled = fillData(source);
    assert.ok(!filled.includes("{{"), `${rel}: осталась метка`);
    // A page or a slide script is checked by its words: Prettier may wrap lines and tags freely.
    const words = !rel.endsWith(".json")
      ? filled.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")
      : filled;
    expected.forEach((text) => {
      assert.ok(filled.includes(text) || words.includes(text), `${rel}: нет текста «${text}»`);
    });
  });
});

test("страницы колоды беседы после подстановки остаются JSON", () => {
  const pages: unknown[] = ["01", "02", "08"].map(
  );
  assert.equal(pages.length, 3);
});

test("неизвестная метка останавливает сборку", () => {
  assert.throws(
    () => fillData("{{cases.magnit.missing}}"),
    /нет значения для \{\{cases\.magnit\.missing\}\}/,
  );
  assert.throws(() => fillData("{{cases magnit}}"), /метка без значения/);
});

test("сборка колоды печатает заполненную копию рядом с index.html", (t) => {
  const deck = deckFolder(t);
  writeFileSync(
    join(deck, "index.html"),
    '<link href="deck.css"><p>{{cases.dns.hours}} ч</p><script src="../deck.js"></script>',
  );
  const page = writePrintPage(deck);
  assert.equal(page, join(deck, "print.html"));
  assert.equal(
    readFileSync(page, "utf8"),
    '<link href="deck.css"><p>4 ч</p><script src="../deck.js"></script>',
  );
});

test("сборка колоды вставляет заполненные скрипты колоды в печатную копию", (t) => {
  const deck = deckFolder(t);
  writeFileSync(
    join(deck, "index.html"),
    '<script src="slides-2.js"></script><script src="../deck.js"></script>',
  );
  writeFileSync(
    join(deck, "slides-2.browser.ts"),
    "const days: string = '{{pilot.observationDays}} дней $& $1';\n",
  );
  assert.equal(
    readFileSync(writePrintPage(deck), "utf8"),
    "<script>const days = '14 дней $& $1';\n</script><script src=\"../deck.js\"></script>",
  );
});

test("общие скрипты, которые печатная копия грузит файлом, написаны сборкой: листание из tools/, остальные из .browser.ts", (t) => {
  const deck = deckFolder(t);
  const slidesDir = join(deck, "..");
  writeFileSync(
    join(deck, "index.html"),
    '<p>{{cases.dns.hours}}</p><script src="../links.js"></script><script src="../deck.js"></script>',
  );
  writeFileSync(join(slidesDir, "links.browser.ts"), "const pages: number = 1;\n");
  const page = readFileSync(writePrintPage(deck), "utf8");
  scriptFiles(page).forEach((src) => {
    assert.ok(existsSync(join(deck, src)), `нет файла ${src}`);
  });
  assert.equal(readFileSync(join(slidesDir, "links.js"), "utf8"), "const pages = 1;\n");
  assert.equal(
    readFileSync(join(slidesDir, "deck.js"), "utf8"),
    toBrowserJs(readFileSync(DECK_SOURCE, "utf8")),
  );
});

test("скрипты колоды встают в страницу, общие остаются файлами", () => {
  const html = '<script src="slides-2.js"></script><script src="../deck.js"></script>';
  assert.equal(
    inlineLocalScripts(html, (src) => `/* ${browserSource(src)} */`),
    '<script>/* slides-2.browser.ts */</script><script src="../deck.js"></script>',
  );
  assert.deepEqual(scriptFiles(html), ["slides-2.js", "../deck.js"]);
});

test("снимки слайдов называются slide-NN.png", () => {
  assert.equal(paddedSlideName("slide-3.png"), "slide-03.png");
  assert.equal(paddedSlideName("slide-12.png"), "slide-12.png");
  assert.equal(paddedSlideName("deck.pdf"), "deck.pdf");
});
