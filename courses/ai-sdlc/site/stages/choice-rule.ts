// The option choice of the decision chapter: reads the published matrix of answers and options and applies its rule.
import assert from "node:assert/strict";

import { tableRows } from "./stage-text.ts";

/** Options in the order of comparison: each next one changes the work of the team more. */
const compared = ["А", "Б", "В", "Г"];
/** The current way of work without AI: always allowed, chosen when nothing offers a gain. */
const CURRENT_WORK = "Д";
const options = [...compared, CURRENT_WORK];

/** What the team knows besides the four answers. */
export interface Conditions {
  requestText: boolean;
  internalModel: boolean;
  integration: boolean;
  integrationOwner: boolean;
}

export interface Choice {
  allowed: string;
  gain: string;
  chosen: string;
}

/** The cells of the matrix by the numbered name of the answer. */
export type ChoiceMatrix = ReadonlyMap<string, readonly string[]>;

const verdicts = new Map([
  ["выигрыш", true],
  ["нет выигрыша", false],
  ["можно", true],
  ["нельзя", false],
  ["нельзя без 1С:EDT", false],
]);

const conditionChecks = new Map<string, (known: Conditions) => boolean>([
  ["если разрешен текст заявки", (known) => known.requestText],
  ["если есть внутренняя модель", (known) => known.internalModel],
  [
    "если разрешен текст заявки или есть внутренняя модель",
    (known) => known.requestText || known.internalModel,
  ],
  ["если есть интеграция и ответственный", (known) => known.integration && known.integrationOwner],
]);

export function readMatrix(chapter: string): ChoiceMatrix {
  const rows = tableRows(chapter).filter((row) => row.length === options.length + 1);
  const header = rows.findIndex((row) => row.slice(1).join() === options.join());
  assert.ok(header >= 0, "в главе нет матрицы ответов и вариантов");
  return new Map(
    rows
      .slice(header + 1)
      .map(([answer = "", ...cells]) => [answer, cells.map((cell) => cell.replaceAll("**", ""))]),
  );
}

/** Whether the verdict of a cell and its condition hold; unknown wording is an error. */
function holds(cell: string, known: Conditions): boolean {
  const [verdict = "", condition] = cell.split(", ");
  const positive = verdicts.get(verdict);
  assert.ok(positive !== undefined, `неизвестный ответ в матрице: "${cell}"`);
  if (condition === undefined) return positive;
  const check = conditionChecks.get(condition);
  assert.ok(check, `неизвестное условие в матрице: "${cell}"`);
  return positive && check(known);
}

/** The first answer shows a gain; the other answers forbid options. */
export function choose(
  matrix: ChoiceMatrix,
  answers: readonly string[],
  known: Conditions,
): Choice {
  const [gainRow = [], ...banRows] = answers.map((answer) => {
    const cells = matrix.get(answer);
    assert.ok(cells, `в матрице нет ответа "${answer}"`);
    return cells.map((cell) => holds(cell, known));
  });
  const allowed = options.filter((_, index) => banRows.every((row) => row[index]));
  const gain = allowed.filter((option) => gainRow[options.indexOf(option)]);
  const chosen = compared.find((option) => gain.includes(option)) ?? CURRENT_WORK;
  return { allowed: allowed.join(""), gain: gain.join(""), chosen };
}
