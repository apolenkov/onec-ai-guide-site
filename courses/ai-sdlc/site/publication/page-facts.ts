import { SITE_URL } from "../../../../scripts/lib/site.ts";
import { HOME } from "../build-config.ts";
import { escapeHtml, relativeTo } from "../html-text.ts";

const ICON = "icon.svg";

export interface PageFacts {
  output: string;
  title: string;
  description: string;
  /** Поисковым системам указываем страницу, куда переехал материал. */
  movedTo?: string | undefined;
}

/** Для главной страницы используем адрес сайта. */
function publicUrl(output: string): string {
  return output.startsWith("https://") ? output : SITE_URL + (output === HOME ? "" : output);
}

/** Описание, адрес и значок страницы. */
export function headFacts({ output, title, description, movedTo }: PageFacts): string {
  if (description.trim() === "") throw new Error(`No description for ${output}`);
  const robots = movedTo === undefined ? "" : '\n<meta name="robots" content="noindex">';
  return `<meta name="description" property="og:description" content="${escapeHtml(description)}">
<meta property="og:title" content="${escapeHtml(title)}">${robots}
<link rel="canonical" href="${publicUrl(movedTo ?? output)}">
<link rel="icon" href="${relativeTo(output, ICON)}">`;
}

const HEAD_PARTS: readonly (readonly [part: string, pattern: RegExp])[] = [
  ["title", /<title>\s*[^<\s]/u],
  ["description", /<meta\s[^>]*name="description"[^>]*content="[^"\s]/u],
  ["og:description", /<meta\s[^>]*property="og:description"[^>]*content="[^"\s]/u],
  ["og:title", /<meta\s[^>]*property="og:title"[^>]*content="[^"\s]/u],
  ["canonical", /<link\s[^>]*rel="canonical"[^>]*href="[^"\s]/u],
  ["icon", /<link\s[^>]*rel="icon"[^>]*href="[^"\s]/u],
];

/** Отсутствующие или пустые элементы head. */
export function headProblems(file: string, html: string): string[] {
  return HEAD_PARTS.filter(([, pattern]) => !pattern.test(html)).map(
    ([part]) => `${file}: no ${part} in the head`,
  );
}
