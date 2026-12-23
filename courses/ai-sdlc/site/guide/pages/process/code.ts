// The stage "code". Only this file holds its text and pictures.
// The BSL is cut from examples/order-address, so the page cannot drift from the tested example.
// The lines "// TS:" are the only addition: they explain the code to a TypeScript developer.

import { bslCode } from "../../components/code.ts";
import { bubble, decided } from "../../components/speech.ts";
import { cut, formCall } from "../../example-code.ts";
import type { StagePage } from "../../stage-page.ts";

/** Puts a note over the line that starts with `start`, with the indentation of that line. */
function explain(lines: readonly string[], notes: readonly (readonly [string, string])[]): string {
  const shown = [...lines];
  for (const [start, note] of notes) {
    const index = shown.findIndex((line) => line.trim().startsWith(start));
    const line = shown[index];
    if (line === undefined) throw new Error(`No line "${start}" to explain`);
    const indent = line.slice(0, line.length - line.trimStart().length);
    shown.splice(index, 0, `${indent}// TS: ${note}`);
  }
  // Empty lines and tabs of 8 columns leave no room for the code.
  return shown
    .filter((line) => line.trim() !== "")
    .join("\n")
    .replaceAll("\t", "  ");
}

const rule = explain(cut("common-module.bsl", "Функция", "КонецФункции"), [
  ["Функция", "export function"],
  ["Возврат", "posting && !address.trim()"],
]);

const call = explain(formCall, [
  ["Проведение =", "posting = mode === Posting"],
  ["Если Не", "модуль.функция, без import"],
  ["Сообщение.Сообщить", "как toast, ответа не ждет"],
]);

export const code: StagePage = {
  id: "code",
  heading: "Код: правило на языке 1С (BSL)",
  description: "Учебный код 1С для заказа без адреса с пояснениями для разработчика на TypeScript.",
  scene: {
    before: {
      who: "Разработчик",
      picture: bubble("Заказ без адреса проводи, но покажи предупреждение"),
    },
    ai:
      bslCode({ title: "Учебный пример: общий модуль", code: rule, ai: true }) +
      bslCode({ title: "Модуль формы, перед записью", code: call, ai: true }),
    decision: {
      who: "Разработчик",
      picture: bubble("Прочитал: заказ не блокируется") + decided("Код принят, отдаю на ревью"),
    },
    result: {
      title: "Что проверено",
      items: [
        { text: "Модуль и форма: BSL\u00A0LS = ESLint", done: true },
        { text: "Тесты: после ревью", done: false },
        { text: "Запуск в 1С: еще нет", done: false },
      ],
    },
    wide: "ai",
  },
  task: `Добавь в заказ предупреждение о пустом адресе доставки.

Дано: документ ЗаказПокупателя с реквизитом АдресДоставки и общий модуль ЗаказыПокупателейКлиентСервер. Если чего-то нет, остановись и напиши.

Верни:
1. В общем модуле: экспортная функция НужноПредупреждение(АдресДоставки, Проведение). Истина, если заказ проводят, а адрес пустой.
2. В модуле формы, ПередЗаписью: если функция вернула Истина, показать сообщение.

Нельзя: менять Отказ, задавать вопрос менеджеру, трогать другие объекты.`,
};
