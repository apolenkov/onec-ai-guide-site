// Fragments of the real work behind the stages, cut from its files in guide/reference/.
// Reads the files, no network.

import { readFileSync } from "node:fs";

const EXAMPLE = new URL("./reference/", import.meta.url);

/** The lines of an example file from the first one that starts with `first` to the next one with `last`. */
export function cut(file: string, first: string, last: string): string[] {
  const lines = readFileSync(new URL(file, EXAMPLE), "utf8").split("\n");
  const start = lines.findIndex((line) => line.trim().startsWith(first));
  const end = lines.findIndex((line, index) => index >= start && line.trim().startsWith(last));
  if (start === -1 || end === -1) throw new Error(`${file} has no lines "${first}" to "${last}"`);
  return lines.slice(start, end + 1);
}

/** The end of the call: the message to the manager. The stage "review" shows only these lines. */
export const messageCall: readonly string[] = [
  "\t// …",
  ...cut("form.bsl", "СообщениеОТелефоне.Текст", "СообщениеОТелефоне.Сообщить"),
];

/** The call of the rule from the form, as the stage "code" shows it: from the posting flag to
 * the end of the block about the phone. */
export const formCall: readonly string[] = cut("form.bsl", "Проведение =", "КонецЕсли");
