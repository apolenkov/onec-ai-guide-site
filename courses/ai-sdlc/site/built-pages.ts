// Reads a built page the way the tests need it: its links, its places and the text a reader sees.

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
