// The stage "tests". Only this file holds its text and pictures.
// The lines of the terminal come from the run shown on the page of installation; "…" stands for the lines left out.

import { papers } from "../../components/lists.ts";
import { bslCode, terminal, type TerminalLine } from "../../components/screens/code.ts";
import { bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";
import { runs } from "../../start-page-run.ts";

const CUT: TerminalLine = ["output", "…"];

/** The line of a run that starts with `start`; a new run without it stops the build. */
function lineOf(run: readonly TerminalLine[], start: string): TerminalLine {
  const line = run.find(([, text]) => text.startsWith(start));
  if (line === undefined) throw new Error(`The run has no line "${start}"`);
  return line;
}

const TEST = lineOf(runs.broken, "../onescript");

export const tests: StagePage = {
  id: "tests",
  heading: "Тесты: ловят ли ошибку",
  description: "Как ИИ пишет черновик теста для 1С, а тестировщик его запускает.",
  scene: {
    before: { who: "Тестировщик", picture: papers(["Адрес есть", "Адреса нет", "Черновик"]) },
    ai: bslCode({
      title: "Черновик теста, пример",
      code: `// Адрес есть: молчать
Проверить("Заполнен",
  "ул. Учебная, 1",
  // проведение: да, предупреждать: нет
  Истина, Ложь);`,
      ai: true,
    }),
    decision: {
      who: "Тестировщик",
      picture:
        bubble("Нарочно сломал: И на Или") +
        terminal(
          [
            TEST,
            lineOf(runs.broken, "FAIL"),
            CUT,
            lineOf(runs.broken, "Не совпало"),
            lineOf(runs.restored, "git restore"),
            TEST,
            lineOf(runs.example, "ok"),
            CUT,
            lineOf(runs.restored, "Проверено"),
            lineOf(runs.restored, "Форма"),
          ],
          "OneScript: запуск кода 1С без 1С, как Node.js",
        ) +
        decided("Тесту можно верить"),
    },
    result: {
      title: "Код примут после проверки в тестовой базе",
      items: [
        { text: "YAxUnit: правило в модуле", done: false },
        { text: "Vanessa: провести без адреса", done: false },
        { text: "Vanessa: записать черновик", done: false },
      ],
    },
    wide: "last-two",
  },
};
