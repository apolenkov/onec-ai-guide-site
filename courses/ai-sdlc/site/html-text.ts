import path from "node:path";

const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/gu, (sign) => ENTITIES[sign] ?? sign);
}

/** В длинном имени объекта конфигурации разрешаем перенос. */
export function nameHtml(name: string): string {
  return escapeHtml(name).replace(/(?<=\p{Ll})(?=\p{Lu})/gu, "<wbr>");
}

/** Адрес target относительно страницы output. */
export function relativeTo(output: string, target: string): string {
  return path.posix.relative(path.posix.dirname(output), target) || path.posix.basename(target);
}
