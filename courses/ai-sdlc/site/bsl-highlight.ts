// Highlights a fragment of 1C code for a page: keywords, strings and comments become spans with short classes.
// No files, no network, no dependencies.

import { escapeHtml } from "./html-text.ts";

const KEYWORDS = new Set(
  (
    "если тогда иначе иначеесли конецесли для каждого из по пока цикл конеццикла " +
    "процедура конецпроцедуры функция конецфункции возврат продолжить прервать экспорт перем знач новый " +
    "и или не истина ложь неопределено попытка исключение конецпопытки"
  ).split(" "),
);

/** A string, a comment or a word; a preprocessor line stays plain. */
const TOKEN = /("(?:[^"\n]|"")*"?)|(\/\/[^\n]*)|([\p{L}_][\p{L}\p{N}_]*)/gu;

function span(kind: "k" | "s" | "c", text: string): string {
  return `<span class="${kind}">${escapeHtml(text)}</span>`;
}

function tokenHtml(match: RegExpExecArray): string {
  const [found, string, comment] = match;
  if (string !== undefined) return span("s", found);
  if (comment !== undefined) return span("c", found);
  return KEYWORDS.has(found.toLowerCase()) ? span("k", found) : escapeHtml(found);
}

/** The code as safe HTML; the text a reader copies stays the same as the source. */
export function highlightBsl(code: string): string {
  let done = 0;
  const parts = Array.from(code.matchAll(TOKEN), (match) => {
    const before = escapeHtml(code.slice(done, match.index));
    done = match.index + match[0].length;
    return before + tokenHtml(match);
  });
  return parts.join("") + escapeHtml(code.slice(done));
}
