import { readdir } from "node:fs/promises";
import path from "node:path";

import { attribute, elements, parseHtmlFragment } from "./html.ts";

export const ROOT = path.resolve(import.meta.dirname, "..", "..");
export const SITE_URL = "https://apolenkov.github.io/onec-ai-guide-site/";
export const REPOSITORY_URL = "https://github.com/apolenkov/onec-ai-guide-site/";
/** Публичный пример по стандарту сайта. */
export const EXAMPLE_URL = "https://github.com/apolenkov/onec-order-reference";

/** Продолжения старых глав, например docs/pilot-02.html. */
export const PART_SUFFIX = /-\d{2}(?=\.html$)/u;

// В courses/ и tools/ лежат исходники и инструменты сборки.
const SKIPPED_DIRS = new Set([
  ".cache",
  ".git",
  "courses",
  "gif",
  "tools",
  "node_modules",
  "test-results",
  "playwright-report",
  "openspec",
]);
const ENTITY_PATTERN = /&(?:#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi;

/** Во всех системах используем разделитель пути «/». */
export function toPosix(file: string, separator = path.sep): string {
  return file.split(separator).join("/");
}

/** Сортируем пути от корня для воспроизводимого результата. */
export async function listFiles(extensions: readonly string[], root = ROOT): Promise<string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && extensions.includes(path.extname(entry.name)))
    .map((entry) => toPosix(path.relative(root, path.join(entry.parentPath, entry.name))))
    .filter((file) => !file.split("/").some((part) => SKIPPED_DIRS.has(part)))
    .sort();
}

/** Декодируем только полные ссылки на символы. Неоднозначные имена в атрибутах HTML оставляем как есть. */
function decodeEntity(match: string): string {
  const [element] = elements(parseHtmlFragment(`<a href="${match}"></a>`));
  return element === undefined ? match : (attribute(element, "href") ?? match);
}

export function decodeEntities(text: string): string {
  return text.replace(ENTITY_PATTERN, decodeEntity);
}

export function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}
