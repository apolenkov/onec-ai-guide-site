// The chapters are read on GitHub as they are, so their numbers are text, not marks: this test keeps them equal to data/cases.yaml.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { fillData } from "./data-tokens.ts";

const DOCS = join(import.meta.dirname, "..", "docs");

test("evidence.md: числа интегратора совпадают с data/cases.yaml", () => {
  const expected = fillData(
    [
      "по {{cases.integrator.tasks}} задачам",
      "{{cases.integrator.tasks}} задач заняли {{cases.integrator.hoursWithAi}} ч с ИИ",
      "оценили в {{cases.integrator.hoursManual}} ч",
      "в {{cases.integrator.budgetCutPercent}}%, а сокращение срока {{cases.integrator.termCut}}",
    ].join("\n"),
  ).split("\n");
  const chapter = readFileSync(join(DOCS, "evidence", "evidence.md"), "utf8");
  expected.forEach((phrase) => {
    assert.ok(chapter.includes(phrase), phrase);
  });
});

  // В тексте рамки диапазоны через дефис, в данных — через тире.
  const expected = fillData(
    [
      "длительность пилота ({{pilot.weeks}} недель)",
      "по {{pilot.taskClasses}} классам задач",
      "Дефекты за {{pilot.observationDays}} дней",
      "с полными {{pilot.observationDays}} днями",
    ].join("\n"),
  )
    .replaceAll("–", "-")
    .split("\n");
  expected.forEach((phrase) => {
    assert.ok(frame.includes(phrase), phrase);
  });
});

/** Text with non-breaking spaces and runs of spaces folded, so Markdown tables match by words. */
const plain = (text: string): string => text.replace(/\u00a0/gu, " ").replace(/[ \t]+/gu, " ");

const MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

/** "18.09.2026" -> "18 сентября 2026": the long Russian date the chapters write. */
function russianDate(dayMonthYear: string): string {
  const [day = "", month = "", year = ""] = dayMonthYear.split(".");
  const name = MONTHS[Number(month) - 1];
  if (!day || !name || !year) throw new Error("bad date " + dayMonthYear);
  return `${String(Number(day))} ${name} ${year}`;
}

test("evidence-part-2.md: пилот Магнита совпадает с data/cases.yaml", () => {
  const phrase = fillData(
    "По гистограмме слайда 16 в опросе участвовали {{cases.magnit.surveyed}} человека. " +
      "В среднем ответившие оценили экономию примерно в {{cases.magnit.hoursPerWeek}} часа в неделю. " +
      "Из них {{cases.magnit.zeroSavings}} указали нулевую экономию.",
  );
  const chapter = readFileSync(join(DOCS, "evidence", "evidence-part-2.md"), "utf8");
  assert.ok(chapter.includes(phrase), phrase);
  assert.ok(chapter.includes(`замер ${fillData("{{cases.prism.date}}")}`), "дата замера PRISM");
});

test("evidence.md: числа и дата PRISM совпадают с data/cases.yaml", () => {
  const filled = fillData(
    [
      "содержит {{cases.prism.tasks}} задач",
      "В наборе были {{cases.prism.algorithmicTasks}} алгоритмических и {{cases.prism.platformTasks}} платформенных задач",
      "| 1С:Напарник, агент EDT | {{cases.prism.napernikSolved}}/{{cases.prism.tasks}} |",
      "| GigaChat 3.5 Ultra | {{cases.prism.gigachatSolved}}/{{cases.prism.tasks}} |",
    ].join("\n"),
  ).split("\n");
  const chapter = plain(readFileSync(join(DOCS, "evidence", "evidence.md"), "utf8"));
  filled.forEach((phrase) => {
    assert.ok(chapter.includes(plain(phrase)), phrase);
  });
  assert.ok(
    chapter.includes(`Замер выполнен ${russianDate(fillData("{{cases.prism.date}}"))} года`),
  );
  const expectedSum =
    Number(fillData("{{cases.prism.algorithmicTasks}}")) +
    Number(fillData("{{cases.prism.platformTasks}}"));
  assert.equal(expectedSum, Number(fillData("{{cases.prism.tasks}}")));
});

test("decision.md: срок и цена публичного API совпадают с data/cases.yaml", () => {
  const chapter = plain(readFileSync(join(DOCS, "decision", "decision.md"), "utf8"));
  const until = russianDate(fillData("{{cases.api.pluginFreeUntil}}"));
  assert.ok(chapter.includes(`до ${until} года`), until);
  assert.ok(chapter.includes(`| Базовый | ${fillData("{{cases.api.priceFromRub}}")} ₽`));
});
