// Подсветка кода 1С для страницы.

import { escapeHtml } from "./html-text.ts";

const KEYWORDS = new Set(
  (
    "если тогда иначе иначеесли конецесли для каждого из по пока цикл конеццикла " +
    "процедура конецпроцедуры функция конецфункции возврат продолжить прервать экспорт перем знач новый " +
    "и или не истина ложь неопределено попытка исключение конецпопытки"
  ).split(" "),
);

/** Строки препроцессора оставляем без подсветки. */
const TOKEN = /("(?:[^"\n]|"")*"?)|(\/\/[^\n]*)|([\p{L}_][\p{L}\p{N}_]*)/gu;

/** Разрешаем переносы в местах, где они не разрывают лексемы. */
const LINE_END = /[.(,=][ \t]*(?=[^\s)]|$)|(?:\)|(?<!&(?:amp|lt|gt|quot));)[ \t]+(?=\S|$)/gu;
/** На телефоне длинному имени после ключевого слова может понадобиться вся строка. */
const AFTER_KEYWORD = /(<span class="k">[^<]+<\/span>[ \t]+)(?=\S)/gu;

function codeHtml(text: string): string {
  return escapeHtml(text).replace(LINE_END, "$&<wbr>");
}

function span(kind: "k" | "s" | "c", text: string): string {
  return `<span class="${kind}">${kind === "s" ? escapeHtml(text) : codeHtml(text)}</span>`;
}

function tokenHtml(match: RegExpExecArray): string {
  const [found, string, comment] = match;
  if (string !== undefined) return span("s", found);
  if (comment !== undefined) return span("c", found);
  return KEYWORDS.has(found.toLowerCase()) ? span("k", found) : codeHtml(found);
}

/** Экранируем HTML, сохраняя исходный текст для копирования. */
export function highlightBsl(code: string): string {
  let done = 0;
  const parts = Array.from(code.matchAll(TOKEN), (match) => {
    const before = codeHtml(code.slice(done, match.index));
    done = match.index + match[0].length;
    return before + tokenHtml(match);
  });
  const html = parts.join("") + codeHtml(code.slice(done));
  return html.replace(AFTER_KEYWORD, "$1<wbr>");
}
