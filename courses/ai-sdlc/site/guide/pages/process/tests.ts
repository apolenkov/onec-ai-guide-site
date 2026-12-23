// The stage "tests". Only this file holds its text and pictures.
// The lines of the terminal come from the run shown on the page of installation; "…" stands for the lines left out.

import { bslCode, terminal, type TerminalLine } from "../../components/code.ts";
import { decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";
import { runs } from "../../start-page-run.ts";

const RIGHT_LINE = "И ПустаяСтрока(";
const BROKEN_LINE = "Или ПустаяСтрока(";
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
  heading: "Тесты: все ли случаи",
  description: "Как ИИ пишет черновик теста для 1С, а тестировщик его запускает.",
  scene: {
    before: {
      who: "Тестировщик",
      picture: bslCode({
        title: "Правило нарочно сломано",
        code: `Возврат Проведение
  ${RIGHT_LINE}
  ${BROKEN_LINE}
    АдресДоставки);`,
        removed: [RIGHT_LINE],
        added: [BROKEN_LINE],
      }),
    },
    ai: bslCode({
      title: "Черновик теста, пример",
      code: `// Адрес есть: молчать
Проверить("Заполнен",
  "ул. Учебная, 1",
  Истина, Ложь);`,
    }),
    decision: {
      who: "Тестировщик запускает сам",
      picture:
        terminal([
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
        ]) + decided("Тесту можно верить"),
    },
    result: {
      title: "Осталось проверить в тестовой базе",
      items: ["Предупреждение видно в форме", "Заказ проводится", "Черновик сохраняется"],
    },
  },
};
