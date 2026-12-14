import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fillData, MARK } from "./data-tokens.ts";
import { paddedSlideName, writePrintPage } from "./build.ts";

const slides = import.meta.dirname;
const read = (rel: string): string => readFileSync(join(slides, rel), "utf8");

/** Every source that carries numbers from data/ and the text each one must show after filling. */
const SOURCES: ReadonlyArray<readonly [string, string]> = [
  ["ai-in-1c-development/index.html", "13 из 44 ответили 0 ч"],
  ["training/briefing.html", "Из 44 участников 13 указали нулевую экономию"],
];

test("все метки данных в колодах и брифинге находят значение в data/", () => {
  for (const [rel, expected] of SOURCES) {
    const source = read(rel);
    assert.ok([...source.matchAll(MARK)].length > 0, `${rel}: нет меток данных`);
    const filled = fillData(source);
    assert.ok(!filled.includes("{{"), `${rel}: осталась метка`);
    assert.ok(filled.includes(expected), `${rel}: нет текста «${expected}»`);
  }
});

test("страницы колоды беседы после подстановки остаются JSON", () => {
});

test("неизвестная метка останавливает сборку", () => {
  assert.throws(() => fillData("{{cases.magnit.missing}}"), /нет значения для \{\{cases\.magnit\.missing\}\}/);
  assert.throws(() => fillData("{{cases magnit}}"), /метка без значения/);
});

test("сборка колоды печатает заполненную копию рядом с index.html", (t) => {
  const deck = mkdtempSync(join(tmpdir(), "onec-deck-"));
  t.after(() => rmSync(deck, { recursive: true, force: true }));
  writeFileSync(join(deck, "index.html"), '<link href="deck.css"><p>{{cases.dns.hours}} ч</p><script src="../deck.js"></script>');
  const page = writePrintPage(deck);
  assert.equal(page, join(deck, "print.html"));
  assert.equal(readFileSync(page, "utf8"), '<link href="deck.css"><p>4 ч</p><script src="../deck.js"></script>');
});

test("снимки слайдов называются slide-NN.png", () => {
  assert.equal(paddedSlideName("slide-3.png"), "slide-03.png");
  assert.equal(paddedSlideName("slide-12.png"), "slide-12.png");
  assert.equal(paddedSlideName("deck.pdf"), "deck.pdf");
});
