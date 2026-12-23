// The stage "code". Only this file holds its text and pictures.
// The BSL is cut from examples/order-address, so the page cannot drift from the tested example.
// The lines "// TS:" are the only addition: they explain the code to a TypeScript developer.

import { readFileSync } from "node:fs";

import { bslCode } from "../../components/code.ts";
import { onecWindow } from "../../components/onec-window.ts";
import { bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

const EXAMPLE = new URL("../../../../../../examples/order-address/", import.meta.url);

/** The lines of a module from the line that starts with `first` to the one that starts with `last`. */
function cut(file: string, first: string, last: string): string[] {
  const lines = readFileSync(new URL(file, EXAMPLE), "utf8").split("\n");
  const start = lines.findIndex((line) => line.trim().startsWith(first));
  const end = lines.findIndex((line, index) => index >= start && line.trim().startsWith(last));
  if (start === -1 || end === -1) throw new Error(`${file} has no lines "${first}" to "${last}"`);
  return lines.slice(start, end + 1);
}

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
  // A tab of 8 columns leaves no room for the code on a phone.
  return shown.join("\n").replaceAll("\t", "  ");
}

const rule = explain(cut("common-module.bsl", "Функция", "КонецФункции"), [
  ["Функция", "export function"],
  ["Возврат", "posting && !address.trim()"],
]);

const call = explain(cut("form-module.bsl", "Проведение =", "Сообщение.Сообщить"), [
  ["Если Не", "модуль.функция, без import"],
  ["Сообщение.Сообщить", "как toast, ответа не ждет"],
]);

export const code: StagePage = {
  id: "code",
  heading: "Код: правило на BSL",
  description: "Учебный код 1С для заказа без адреса с пояснениями для разработчика на TypeScript.",
  scene: {
    before: {
      who: "Разработчик",
      picture: bubble("Заказ без адреса проводи, но покажи предупреждение"),
    },
    ai:
      bslCode({ title: "Учебный пример: общий модуль", code: rule }) +
      bslCode({ title: "Модуль формы, перед записью", code: call }),
    decision: {
      who: "Разработчик",
      picture:
        onecWindow({
          title: "Заказ покупателя",
          commands: ["Провести", "Записать"],
          done: "Проведен",
          fields: [
            ["Клиент", "ООО «Ромашка»"],
            ["Адрес", ""],
          ],
          warning: "Адрес доставки не заполнен. Уточните его перед доставкой.",
        }) + decided("Код принят"),
    },
    result: {
      title: "Что проверено",
      items: ["Правило: тест OneScript", "Форма: только BSL\u00A0LS", "Запуск в 1С: еще нет"],
    },
    wide: "ai",
  },
};
