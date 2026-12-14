import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fillData, MARK } from "./data-tokens.ts";
import {
  browserSource,
  inlineLocalScripts,
  paddedSlideName,
  scriptFiles,
  writePrintPage,
} from "./build.ts";

const slides = import.meta.dirname;
const read = (rel: string): string => readFileSync(join(slides, rel), "utf8");

/** Every source that carries numbers from data/ and the texts each one must show after filling. */
const SOURCES: ReadonlyArray<readonly [string, ...string[]]> = [
  [
    "ai-in-1c-development/index.html",
    "13 из 44 ответили 0 ч",
    "22,85 ч против 155,75 ч",
    "31 из 35",
    "с 491 до 66 ч",
    "Аналитика с 766 до 1 139 часов",
    "16 опытных разработчиков, 246 задач",
    "28</span><span>страниц на сайте",
  ],
  [
    "training/briefing.html",
    "Из 44 участников 13 указали нулевую экономию",
    "Около 23 ч по замеру с ИИ и 156 ч",
  ],
  ["sdlc-standard-and-ai/slides-2.browser.ts", "задачи с дефектом за 14 дней"],
];

test("все метки данных в колодах и брифинге находят значение в data/", () => {
  for (const [rel, ...expected] of SOURCES) {
    const source = read(rel);
    assert.ok(
      [...source.matchAll(MARK)].length > 0,
      `${rel}: нет меток данных`,
    );
    const filled = fillData(source);
    assert.ok(!filled.includes("{{"), `${rel}: осталась метка`);
    for (const text of expected)
      assert.ok(filled.includes(text), `${rel}: нет текста «${text}»`);
  }
});

test("страницы колоды беседы после подстановки остаются JSON", () => {
  for (const name of ["01", "02", "08"])
});

test("неизвестная метка останавливает сборку", () => {
  assert.throws(
    () => fillData("{{cases.magnit.missing}}"),
    /нет значения для \{\{cases\.magnit\.missing\}\}/,
  );
  assert.throws(() => fillData("{{cases magnit}}"), /метка без значения/);
});

test("сборка колоды печатает заполненную копию рядом с index.html", (t) => {
  const deck = mkdtempSync(join(tmpdir(), "onec-deck-"));
  t.after(() => rmSync(deck, { recursive: true, force: true }));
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
  const deck = mkdtempSync(join(tmpdir(), "onec-deck-"));
  t.after(() => rmSync(deck, { recursive: true, force: true }));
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

test("общий скрипт, который печатная копия грузит файлом, собран из .browser.ts", (t) => {
  const slidesDir = mkdtempSync(join(tmpdir(), "onec-slides-"));
  t.after(() => rmSync(slidesDir, { recursive: true, force: true }));
  const deck = join(slidesDir, "deck-a");
  mkdirSync(deck);
  writeFileSync(
    join(deck, "index.html"),
    '<p>{{cases.dns.hours}}</p><script src="../deck.js"></script>',
  );
  writeFileSync(
    join(slidesDir, "deck.browser.ts"),
    "const pages: number = 1;\n",
  );
  const page = readFileSync(writePrintPage(deck), "utf8");
  for (const src of scriptFiles(page))
    assert.ok(existsSync(join(deck, src)), `нет файла ${src}`);
  assert.equal(
    readFileSync(join(slidesDir, "deck.js"), "utf8"),
    "const pages = 1;\n",
  );
});

test("скрипты колоды встают в страницу, общие остаются файлами", () => {
  const html =
    '<script src="slides-2.js"></script><script src="../deck.js"></script>';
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
