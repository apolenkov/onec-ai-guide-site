// The stage "tests" without the AI and with it. Only this file holds its texts and pictures.

// The lines of the terminal come from the runs of the reference repository shown as data in
// guide/reference-run.ts; "…" stands for the lines left out.

import { escapeHtml } from "../../../html-text.ts";
import { bslCode, terminal } from "../../components/screens/code.ts";
import { onecWindow } from "../../components/screens/onec-window.ts";
import { bubble, decided } from "../../components/speech.ts";
import { recommended, type StageView } from "../../components/walk.ts";
import { aiProofs, standardProofs } from "../../reference.ts";
import { referenceRun } from "../../reference-run.ts";

const TITLE = "Заказ покупателя";

const cases: readonly (readonly [name: string, picture: string])[] = [
  [
    "Телефон есть",
    onecWindow({ title: TITLE, done: "Проведен", fields: [["Телефон", "+7 900 000-00-00"]] }),
  ],
  [
    "Телефона нет",
    onecWindow({
      title: TITLE,
      done: "Проведен",
      fields: [["Телефон", ""]],
      warning: "Нет телефона",
    }),
  ],
  ["Черновик", onecWindow({ title: TITLE, done: "Записан", fields: [["Телефон", ""]] })],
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
      ran: "все случаи правила в YAxUnit, без телефона и в форме",
      not: "в форме заказ с телефоном и черновик; Vanessa, ей нужны два сеанса, а учебная версия дает один",
    },
    result: ["Все три случая сошлись с проектом"],
    source: recommended("вносить в основную версию после тестов"),
    proof: standardProofs.tests,
  },
  withAi: {
    picture: bslCode({
      title: "Черновик теста, пример",
      code: `// Телефон есть: молчать
Проверить("Заполнен",
  "+7 900 000-00-00",
  // проведение: да, предупреждать: нет
  Истина, Ложь);`,
      ai: true,
    }),
    decision:
      bubble("Нарочно сломал: И на Или") +
      terminal(referenceRun, "OneScript: отдельная копия onec-order-reference (README)") +
      decided("Тесту можно верить"),
    proof: aiProofs.tests,
  },
};
