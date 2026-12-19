// Tests of the talk text: narrator lines, {written|spoken} words, the words file and the voice text.
import assert from "node:assert/strict";
import test from "node:test";

import { narratorLines, parseWords, spokenWords, voiceText, writtenWords } from "./talk.ts";

const words = { SAP: "сап", "PI/PO": "пи-ай-пи-оу", "MySQL 5.7": "май-эс-кью-эль пять и семь" };

test("the narrator lines are the lines that start with the quote mark", () => {
  assert.deepEqual(narratorLines("# Доклад\n> Первая.\nответ\n> Вторая.\n"), [
    "Первая.",
    "Вторая.",
  ]);
});

test("a marked word is read as written and said as spoken", () => {
  assert.equal(writtenWords("{ACME|Акме} и {Kafka|кафку}"), "ACME и Kafka");
  assert.equal(spokenWords("{ACME|Акме} и {Kafka|кафку}", {}), "Акме и кафку");
});

test("a form of the words file is said only where it stands as a whole word", () => {
  assert.equal(
    spokenWords("SAP PI/PO, SAPR и MySQL 5.7.", words),
    "сап пи-ай-пи-оу, SAPR и май-эс-кью-эль пять и семь.",
  );
  assert.equal(spokenWords("ERP-операции", { ERP: "и-ар-пи" }), "и-ар-пи-операции");
});

test("the voice text is one spoken line per narrator line, each closed by a newline", () => {
  const talk = "> SAP {один|одна}.\nтекст\n> Две.\n";
  assert.equal(voiceText(talk, words), "сап одна.\nДве.\n");
  assert.equal(
    voiceText(talk, words, (line) => line.toUpperCase()),
    "сап ОДНА.\nДВЕ.\n",
  );
});

test("a words file with a form that is not a text stops with its name", () => {
  assert.deepEqual(parseWords({ ИИ: "искусственный интеллект" }, "w.yaml"), {
    ИИ: "искусственный интеллект",
  });
  assert.throws(() => parseWords({ ИИ: 1 }, "w.yaml"), /w\.yaml: ИИ is not a string/);
});
