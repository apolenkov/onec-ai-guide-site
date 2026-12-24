// The stage "tests" without the AI and with it. Only this file holds its texts and pictures.

// The lines of the terminal come from the run shown on the page of installation; "…" stands for the lines left out.

import { escapeHtml } from "../../../html-text.ts";
import { bslCode, terminal, type TerminalLine } from "../../components/screens/code.ts";
import { onecWindow } from "../../components/screens/onec-window.ts";
import { bubble, decided } from "../../components/speech.ts";
import { recommended, type StageView } from "../../components/walk.ts";
import { runs } from "../../start-page-run.ts";

const TITLE = "Заказ покупателя";

/** The line of a run that starts with `start`; a new run without it stops the build. */
function lineOf(run: readonly TerminalLine[], start: string): TerminalLine {
  const line = run.find(([, text]) => text.startsWith(start));
  if (line === undefined) throw new Error(`The run has no line "${start}"`);
  return line;
}

const cases: readonly (readonly [name: string, picture: string])[] = [
  [
    "Адрес есть",
    onecWindow({ title: TITLE, done: "Проведен", fields: [["Адрес", "ул. Учебная, 1"]] }),
  ],
  [
    "Адреса нет",
    onecWindow({
      title: TITLE,
      done: "Проведен",
      fields: [["Адрес", ""]],
      warning: "Адрес доставки не заполнен",
    }),
  ],
  ["Черновик", onecWindow({ title: TITLE, done: "Записан", fields: [["Адрес", ""]] })],
];

const shownCases = cases
  .map(([name, picture]) => `<div><h4>${escapeHtml(name)}</h4>${picture}</div>`)
  .join("");

export const tests: StageView = {
  standard: {
    does: "проходит три случая в тестовой базе",
    tool: "YAxUnit, Vanessa",
    picture: `<div class="cases">${shownCases}</div>`,
    tried: {
      ran: "три случая в форме, само правило в YAxUnit",
      not: "Vanessa, ей нужны два сеанса, а учебная версия дает один",
    },
    result: ["Все три случая сошлись с проектом"],
    source: recommended("вносить в основную версию после тестов"),
  },
  withAi: {
    picture: bslCode({
      title: "Черновик теста, пример",
      code: `// Адрес есть: молчать
Проверить("Заполнен",
  "ул. Учебная, 1",
  // проведение: да, предупреждать: нет
  Истина, Ложь);`,
      ai: true,
    }),
    decision:
      bubble("Нарочно сломал: И на Или") +
      terminal(
        [
          lineOf(runs.broken, "../onescript"),
          lineOf(runs.broken, "FAIL"),
          ["output", "…"],
          lineOf(runs.restored, "git restore"),
          lineOf(runs.example, "ok"),
          lineOf(runs.restored, "Проверено"),
        ],
        "OneScript: запуск кода 1С без 1С, как Node.js",
      ) +
      decided("Тесту можно верить"),
  },
};
