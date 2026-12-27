import { textOfHtml } from "../../../scripts/lib/html.ts";

/** Если фрагмента нет, тест должен упасть. */
export function partOf(html: string, pattern: RegExp): string {
  const part = pattern.exec(html)?.[1];
  if (part === undefined) throw new Error(`The page has no ${pattern.source}`);
  return part;
}

/** Текст без тегов с одиночными пробелами. */
export function textOf(html: string): string {
  return textOfHtml(html)
    .replace(/[ \n]+/gu, " ")
    .trim();
}

export interface PageLink {
  href: string;
  text: string;
  tag: string;
}

export function linksIn(html: string): PageLink[] {
  return [...html.matchAll(/(<a\b[^>]*href="([^"]+)"[^>]*>)([\s\S]*?)<\/a\s*>/gu)].map(
    ([, tag = "", href = "", text = ""]) => ({ tag, href, text: textOf(text) }),
  );
}

/** Разбираем путь относительно output и отделяем якорь. */
export function targetOf(output: string, href: string): { output: string; id: string } | undefined {
  const target = new URL(href, `file:///course/${output}`);
  if (target.protocol !== "file:") return undefined;
  return {
    output: decodeURIComponent(target.pathname.slice("/course/".length)),
    id: decodeURIComponent(target.hash.slice(1)),
  };
}

export function idsOf(html: string): string[] {
  return [...html.matchAll(/\sid="([^"]+)"/gu)].map(([, id = ""]) => id);
}
