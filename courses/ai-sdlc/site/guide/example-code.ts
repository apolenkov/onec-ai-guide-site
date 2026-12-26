// Фрагменты берём из файлов примера, чтобы код на страницах не расходился с ними.

import { readFileSync } from "node:fs";

const EXAMPLE = new URL("./reference/", import.meta.url);

/** Начало фрагмента определяем по префиксу строки. */
export function cut(file: string, first: string, last: string): string[] {
  const lines = readFileSync(new URL(file, EXAMPLE), "utf8").split("\n");
  const start = lines.findIndex((line) => line.trim().startsWith(first));
  const end = lines.findIndex((line, index) => index >= start && line.trim().startsWith(last));
  if (start === -1 || end === -1) throw new Error(`${file} has no lines "${first}" to "${last}"`);
  return lines.slice(start, end + 1);
}

/** В конце вызова выводим сообщение менеджеру. */
export const messageCall: readonly string[] = [
  "\t// …",
  ...cut("form.bsl", "СообщениеОТелефоне.Текст", "СообщениеОТелефоне.Сообщить"),
];

/** Вызов правила из формы для этапа разработки. */
export const formCall: readonly string[] = cut("form.bsl", "Проведение =", "КонецЕсли");
