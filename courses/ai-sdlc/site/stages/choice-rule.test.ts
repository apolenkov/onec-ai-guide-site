// Guards of the option choice: every combination of answers and conditions, the option sheet and its filled sample.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { type Choice, choose, type Conditions, readMatrix } from "./choice-rule.ts";
import { sectionOf, tableRows } from "./stage-text.ts";

const projectRoot = path.resolve(import.meta.dirname, "..", "..");
const read = (source: string): Promise<string> =>
  fs.readFile(path.join(projectRoot, source), "utf8");
const matrix = readMatrix(await read("docs/decision/decision.md"));

const delays = ["1. Уточнения", "1. Поиск по коду или метаданным", "1. Очередь на тестовую базу"];
const releases = ["2. Ручной выпуск и Конфигуратор", "2. Есть 1С:EDT, Git и проверки в CI"];
const risks = ["4. Обратимые изменения", "4. Проведение, права, расчеты, обмены"];
/** The data answers; a ban on code leaves open whether the text of a request may be sent. */
const dataRules = [
  { answer: "3. Внешняя передача разрешена", requestText: true },
  { answer: "3. Внешняя передача кода запрещена", requestText: true },
  { answer: "3. Внешняя передача кода запрещена", requestText: false },
  { answer: "3. Разрешен только обезличенный текст заявки", requestText: true },
];
const yesNo = [false, true];

/**
 * The agreed results, written by hand from the wording of the rule: "allowed / gain / chosen".
 * Rows follow `delays`, then `dataRules`. Columns: Configurator, Configurator with a ready
 * integration, EDT, EDT with a ready integration; first without an internal model, then with it.
 */
const expected = [
  // Clarifications.
  "АГД/АГ/А АВГД/АГ/А АБГД/АГ/А АБВГД/АГ/А | АГД/АГ/А АВГД/АГ/А АБГД/АГ/А АБВГД/АГ/А",
  "АГД/АГ/А АГД/АГ/А АГД/АГ/А АГД/АГ/А | АГД/АГ/А АГД/АГ/А АГД/АГ/А АГД/АГ/А",
  "ГД//Д ГД//Д ГД//Д ГД//Д | ГД/Г/Г ГД/Г/Г ГД/Г/Г ГД/Г/Г",
  "АГД/АГ/А АГД/АГ/А АГД/АГ/А АГД/АГ/А | АГД/АГ/А АГД/АГ/А АГД/АГ/А АГД/АГ/А",
  // Search in code.
  "АГД//Д АВГД/В/В АБГД/Б/Б АБВГД/БВ/Б | АГД/Г/Г АВГД/ВГ/В АБГД/БГ/Б АБВГД/БВГ/Б",
  "АГД//Д АГД//Д АГД//Д АГД//Д | АГД/Г/Г АГД/Г/Г АГД/Г/Г АГД/Г/Г",
  "ГД//Д ГД//Д ГД//Д ГД//Д | ГД/Г/Г ГД/Г/Г ГД/Г/Г ГД/Г/Г",
  "АГД//Д АГД//Д АГД//Д АГД//Д | АГД/Г/Г АГД/Г/Г АГД/Г/Г АГД/Г/Г",
  // The queue for the test base.
  "АГД//Д АВГД//Д АБГД//Д АБВГД//Д | АГД//Д АВГД//Д АБГД//Д АБВГД//Д",
  "АГД//Д АГД//Д АГД//Д АГД//Д | АГД//Д АГД//Д АГД//Д АГД//Д",
  "ГД//Д ГД//Д ГД//Д ГД//Д | ГД//Д ГД//Д ГД//Д ГД//Д",
  "АГД//Д АГД//Д АГД//Д АГД//Д | АГД//Д АГД//Д АГД//Д АГД//Д",
].map((row) => row.split(/[ |]+/u));

interface Combination {
  answers: string[];
  known: Conditions;
  agreed: string;
}

/** Every combination of the answers and the conditions with its agreed result. */
const combinations: Combination[] = delays.flatMap((delay, delayIndex) =>
  dataRules.flatMap(({ answer, requestText }, dataIndex) =>
    releases.flatMap((release, releaseIndex) =>
      yesNo.flatMap((internalModel) =>
        yesNo.flatMap((integration) =>
          yesNo.flatMap((integrationOwner) => {
            const ready = integration && integrationOwner;
            const column = Number(internalModel) * 4 + releaseIndex * 2 + Number(ready);
            const agreed = expected[delayIndex * dataRules.length + dataIndex]?.[column] ?? "";
            const known = { requestText, internalModel, integration, integrationOwner };
            return risks.map((risk) => ({
              answers: [delay, release, answer, risk],
              known,
              agreed,
            }));
          }),
        ),
      ),
    ),
  ),
);

const written = ({ allowed, gain, chosen }: Choice): string => [allowed, gain, chosen].join("/");

test("матрица главы дает согласованный результат для всех 384 сочетаний", () => {
  assert.equal(combinations.length, 384);
  for (const { answers, known, agreed } of combinations) {
    const label = `${answers.join("; ")}; ${JSON.stringify(known)}`;
    assert.equal(written(choose(matrix, answers, known)), agreed, label);
  }
});

test("выигрыш есть в 186 сочетаниях, в остальных 198 выбран Д", () => {
  const results = combinations.map(({ answers, known }) => choose(matrix, answers, known));
  assert.equal(results.filter(({ gain }) => gain !== "").length, 186);
  assert.equal(results.filter(({ gain, chosen }) => gain === "" && chosen === "Д").length, 198);
  assert.ok(results.every(({ allowed }) => allowed.endsWith("Д")));
});

test("в матрице нет ответов, которых не проверяет перебор", () => {
  const checked = [...delays, ...releases, ...dataRules.map(({ answer }) => answer), ...risks];
  assert.deepEqual([...matrix.keys()].toSorted(), [...new Set(checked)].toSorted());
});

test("неизвестная формулировка в матрице останавливает проверку", () => {
  const known = combinations[0]?.known;
  assert.ok(known);
  const broken = (cell: string) => new Map([["1. Ответ", [cell, cell, cell, cell, cell]]]);
  assert.throws(() => choose(broken("наверное"), ["1. Ответ"], known), /неизвестный ответ/u);
  assert.throws(() => choose(broken("можно, если повезет"), ["1. Ответ"], known), /условие/u);
  assert.throws(() => choose(matrix, ["5. Другое"], known), /нет ответа/u);
});

/** The value of a sheet line: the text after the first colon with a space. */
function sheetValue(sheet: string, label: string): string {
  const line = sheet.split("\n").find((item) => item.startsWith(`- ${label}`)) ?? "";
  return line.split(": ").slice(1).join(": ");
}

test("образец листа выбора следует правилу для учебного заказа", async () => {
  const sample = await read("docs/templates/choice-sheet-example.md");
  const answers = tableRows(sample)
    .filter((row) => /^[1-4]$/u.test(row[0] ?? ""))
    .map((row) => `${row[0] ?? ""}. ${/^\*\*([^*]+)\.\*\*/u.exec(row[2] ?? "")?.[1] ?? ""}`);
  assert.match(sample, /1С:EDT, HTTPS-интеграции и ответственного за нее нет/u);
  assert.match(sample, /Внутренней модели нет/u);
  const known = {
    requestText: true,
    internalModel: false,
    integration: false,
    integrationOwner: false,
  };
  assert.equal(written(choose(matrix, answers, known)), "АГД/АГ/А");
  assert.equal(sheetValue(sample, "Допустимые варианты"), "А, Г, Д.");
  assert.equal(sheetValue(sample, "Возможный выигрыш"), "А, Г.");
  assert.match(
    sheetValue(sample, "Выбранный вариант"),
    /^А — текстовый помощник уже согласован, а внутренней модели нет\./u,
  );
});

test("глава и шаблон называют правило, выбор из нескольких и случай Д", async () => {
  const chapter = sectionOf(await read("docs/decision/decision.md"), "Задание");
  const template = await read("docs/templates/choice-sheet.md");
  for (const text of [chapter, template]) {
    assert.match(text, /запрещает хотя бы один ответ/u);
    assert.match(text, /условия уже подтверждены и который меньше меняет работу/u);
    assert.match(text, /[Ее]сли выигрыша нет ни у одного, выберите Д/u);
  }
  assert.match(chapter, /в порядке А, Б, В, Г/u);
});
