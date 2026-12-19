// Tests of text runs and block height estimates of build-briefing-pptx.ts.
import assert from "node:assert/strict";
import test from "node:test";

import { parseDocument } from "htmlparser2";

import { estimateHeight, richTextRuns } from "./build-briefing-pptx.ts";

test("текст абзаца брифинга: жирный, ссылка от адреса брифинга, пробелы схлопнуты", () => {
  const [paragraph] = parseDocument(
    '<p>Итог:\n  <b>13</b> из <a href="../docs/pilot.html">пилота</a></p>',
  ).children;
  assert.ok(paragraph);
  const link = "https://apolenkov.github.io/onec-ai-guide-site/docs/pilot.html";
  assert.deepEqual(richTextRuns(paragraph), [
    { text: "Итог: " },
    { text: "13", options: { bold: true } },
    { text: " из " },
    {
      text: "пилота",
      options: { hyperlink: { url: link }, underline: { color: "182E26" } },
    },
  ]);
});

test("пробелы и переносы по краям блока не попадают в текст слайда", () => {
  const [paragraph] = parseDocument("<p>\n  <b> Итог </b>\n  из пилота\n</p>").children;
  assert.ok(paragraph);
  assert.deepEqual(richTextRuns(paragraph), [
    { text: "Итог ", options: { bold: true } },
    { text: " из пилота" },
  ]);
});

test("высота блока растёт со строками", () => {
  assert.equal(estimateHeight("короткий", 18), (18 * 1.11) / 72 + 0.16);
  assert.ok(estimateHeight("слово ".repeat(40), 18) > estimateHeight("слово", 18));
});
