// The published pages as the tests read them: built from the real texts, with the copied briefing.
import path from "node:path";

import { buildPages, readCopied } from "./build.ts";

export const subjectRoot = path.resolve(import.meta.dirname, "..");

const BRIEFING = "slides/training/briefing.html";

/** Every page of the course by its address. */
export async function builtPages(): Promise<ReadonlyMap<string, string>> {
  const pages = await buildPages(subjectRoot);
  const briefing = String(await readCopied(subjectRoot, BRIEFING));
  return new Map([
    ...pages.map(({ output, html }): [string, string] => [output, html]),
    ["training/briefing.html", briefing],
  ]);
}

/** The part of a page a pattern captures; a page without it fails the test. */
export function partOf(html: string, pattern: RegExp): string {
  const part = pattern.exec(html)?.[1];
  if (part === undefined) throw new Error(`The page has no ${pattern.source}`);
  return part;
}

/** The text a reader sees: no tags, one space between words. */
export function textOf(html: string): string {
  return html
    .replace(/<[^>]+>/gu, "")
    .replaceAll("&nbsp;", "\u00A0")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&")
    .replace(/[ \n]+/gu, " ")
    .trim();
}

export interface PageLink {
  href: string;
  text: string;
  /** The opening tag, for its marks. */
  tag: string;
}

export function linksIn(html: string): PageLink[] {
  return [...html.matchAll(/(<a\b[^>]*href="([^"]+)"[^>]*>)([\s\S]*?)<\/a\s*>/gu)].map(
    ([, tag = "", href = "", text = ""]) => ({ tag, href, text: textOf(text) }),
  );
}

/** The page a link on `output` opens and the place on it; an address outside the course has no page. */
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

/** The address of the first page of a chapter: docs/pilot-02.html is a part of docs/pilot.html. */
export function chapterPage(output: string): string {
  return output.replace(/-\d{2}\.html$/u, ".html");
}
