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
  const chapter = readFileSync(join(DOCS, "evidence.md"), "utf8");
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
