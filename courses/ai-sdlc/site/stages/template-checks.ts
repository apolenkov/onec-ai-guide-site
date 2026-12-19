// Checks that the case-card and training-plan templates stay blank and their filled samples match the task.
import assert from "node:assert/strict";

import { tableRows } from "./stage-text.ts";

const CASE_CARD_COLUMNS = 3;
const PLAN_COLUMNS = 5;
const CANON_COLUMNS = 4;
const MIN_SAMPLE_SOURCE_LINKS = 3;

const caseQuestions = [
  "Что измерили",
  "С чем сравнили",
  "Кто оценивал",
  "Чего не проверяли",
  "Годится ли нам и почему",
];

const caseAnswers: readonly (readonly [string, readonly string[]])[] = [
  ["Что измерили", ["12 задач", "22,85", "155,75", "1,25", "4 ч", "1,5", "32 ч"]],
  ["С чем сравнили", ["экспертной оценкой", "от заявки до приемки", "25–75%", "до двух раз"]],
  [
    "Кто оценивал",
    ["Цифровизация производства", "13.10.2026", "Независимой оценки", "не проверено"],
  ],
  [
    "Чего не проверяли",
    ["Время от заявки до приемки", "постановку и проверку", "контрольный замер"],
  ],
  ["Годится ли нам и почему", ["ориентир", "12 похожих задач", "нельзя"]],
];

function checkCaseCardRows(template: string, example: string): void {
  const header = ["Вопрос", "Ответ на кейсе", "Ссылка или пометка «не проверено»"];
  assert.deepEqual(tableRows(template)[0], header);
  assert.deepEqual(tableRows(example)[0], header);
  for (const question of caseQuestions) {
    const blank = tableRows(template).find((row) => row[0] === question);
    assert.ok(blank, `в шаблоне карточки нет поля ${question}`);
    assert.deepEqual(blank.slice(1), ["", ""], `в шаблоне карточки заполнено ${question}`);
    const filled = tableRows(example).find((row) => row[0] === question);
    assert.ok(filled, `в образце карточки нет поля ${question}`);
    assert.equal(filled.length, CASE_CARD_COLUMNS);
    assert.ok(filled.slice(1).every(Boolean), `образец карточки: пусто в ${question}`);
    assert.ok(
      /https?:\/\/|\]\(|не проверено/u.test(filled[2] ?? ""),
      `образец карточки: нет источника в ${question}`,
    );
  }
}

function checkCaseAnswers(example: string): void {
  for (const [question, phrases] of caseAnswers) {
    const filled = tableRows(example).find((row) => row[0] === question);
    assert.ok(filled, `в образце карточки нет поля ${question}`);
    for (const phrase of phrases) {
      assert.ok(
        (filled[1] ?? "").includes(phrase),
        `образец карточки: ${question} без «${phrase}»`,
      );
    }
  }
}

export function checkCaseCardTemplate(template: string, example: string): void {
  checkCaseCardRows(template, example);
  checkCaseAnswers(example);
  for (const text of [template, example]) {
    assert.ok(text.includes("«не проверено»"), "нет пометки «не проверено»");
  }
  assert.ok(
    [...example.matchAll(/https?:\/\/\S+/gu)].length >= MIN_SAMPLE_SOURCE_LINKS,
    "в образце мало ссылок",
  );
}

function rowsWithHeader(text: string, header: readonly string[]): string[][] {
  const rows = tableRows(text);
  const index = rows.findIndex((row) => JSON.stringify(row) === JSON.stringify(header));
  assert.ok(index >= 0, `нет таблицы ${header.join(" / ")}`);
  return rows.slice(index + 1).filter((row) => row.length === header.length);
}

const planHeader = [
  "Время",
  "Этап",
  "Кто ведет",
  "Что делаем",
  "Рабочий результат и проверка T1–T5",
];
const canonHeader = ["ID", "Роль", "Сценарий", "Ожидаемый результат"];
const planTimes = ["0:00-0:20", "0:20-0:50", "0:50-1:35", "1:35-2:10", "2:10-2:40", "2:40-3:00"];
const canonPhrases = [
  "Предупреждение не появляется",
  "подтверждает проведение",
  "Черновик сохраняется",
  "провести документ нельзя",
  "правилу, которое подтвердил заказчик",
];

function planRows(text: string): string[][] {
  return rowsWithHeader(text, planHeader).filter((row) => planTimes.includes(row[0] ?? ""));
}

function canonRows(text: string): string[][] {
  return rowsWithHeader(text, canonHeader).filter((row) => /^T[1-5]$/u.test(row[0] ?? ""));
}

function checkPlanRows(template: string, example: string): void {
  for (const text of [template, example]) {
    const rows = planRows(text);
    assert.equal(rows.length, planTimes.length, "не шесть этапов плана");
    planTimes.forEach((time) => {
      assert.ok(
        rows.some((row) => row[0] === time),
        `нет времени ${time}`,
      );
    });
  }
  for (const row of planRows(template)) {
    assert.ok(row[1], "в шаблоне плана не указан этап");
    assert.deepEqual(row.slice(2), ["", "", ""], `в шаблоне плана заполнено ${row[0] ?? ""}`);
  }
  for (const row of planRows(example)) {
    assert.equal(row.length, PLAN_COLUMNS);
    assert.ok(row.slice(1).every(Boolean), `в образце плана пусто ${row[0] ?? ""}`);
  }
}

function checkCanonRows(template: string, example: string): void {
  for (const text of [template, example]) {
    assert.deepEqual(
      canonRows(text).map((row) => row[0]),
      ["T1", "T2", "T3", "T4", "T5"],
    );
  }
  canonRows(template).forEach((row) => {
    assert.deepEqual(row.slice(1), ["", "", ""], `в шаблоне плана заполнено ${row[0] ?? ""}`);
  });
  canonRows(example).forEach((row) => {
    assert.equal(row.length, CANON_COLUMNS);
    assert.ok(row.slice(1).every(Boolean), `в образце плана пусто ${row[0] ?? ""}`);
  });
}

export function checkTrainingPlanTemplate(template: string, example: string): void {
  checkPlanRows(template, example);
  checkCanonRows(template, example);
  for (const phrase of canonPhrases) {
    assert.ok(example.includes(phrase), `образец плана противоречит канону: нет «${phrase}»`);
  }
  for (const text of [template, example]) {
    assert.ok(text.includes("«не проверено»"), "нет пометки «не проверено»");
  }
  // T4 is the case of a user without the posting right, so the manager alone cannot run T1–T5.
  assert.ok(!example.includes("T1–T5 под ролью менеджера"), "T4 проверяют без права проведения");
  const review = ["Что помогло:", "Что пришлось исправить:", "Что учесть в следующей задаче:"];
  assert.ok(
    review.every((phrase) => example.includes(phrase)),
    "образец плана: нет разбора после занятия",
  );
}
