import path from "node:path";
import type { Token } from "markdown-it";
import { at } from "./checked.ts";

export interface Anchor {
  output: string;
  id: string;
}

const existingHeadingIds = new Map([
  ["этапы-жизненного-цикла-разработки", "этапы-sdlc"],
  ["правила-слияния-и-тесты", "gates-и-тесты"],
  ["что-сообщил-интегратор-о-12-задачах-1с", "что-измерили-на-12-задачах-1с"],
  ["пилот-1снапарника-в-магните", "магнит-опыт-эксплуатации-1снапарника"],
  ["как-устроена-работа-команды", "как-организовать-разработку-1с-с-ии"],
  ["пилот-в-компании-магнит", "magnit"],
  ["тарифы-публичного-api", "доступ-и-цены"],
]);

/** A token attribute as text: markdown-it types numbers too (the start of a list), ids and hrefs are text. */
export function attrText(token: Token, name: string): string | null {
  const value = token.attrGet(name);
  return value === null ? null : String(value);
}

function headingSlug(token: Token): string {
  const text = token.children?.map((child) => child.content).join("") ?? "";
  return text
    .toLocaleLowerCase("ru")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/gu, "-");
}

export function assignHeadingIds(tokens: Token[]): void {
  const seen = new Map<string, number>();

  for (const [index, token] of tokens.entries()) {
    if (token.type !== "heading_open") continue;
    const heading = headingSlug(at(tokens, index + 1));
    const slug = existingHeadingIds.get(heading) ?? heading;
    if (!slug) continue;
    const occurrence = (seen.get(slug) ?? 0) + 1;
    seen.set(slug, occurrence);
    const id = occurrence === 1 ? slug : `${slug}-${occurrence}`;
    token.attrSet("id", id);
  }
}

export function chapterPageAnchors(
  pages: Token[][],
  pageOutputs: string[],
): Map<string, Anchor> {
  const anchors = new Map<string, Anchor>();
  for (const [index, tokens] of pages.entries()) {
    for (const [position, token] of tokens.entries()) {
      const id = attrText(token, "id");
      if (token.type !== "heading_open" || !id) continue;
      const target: Anchor = { output: at(pageOutputs, index), id };
      anchors.set(id, target);
      const sourceId = headingSlug(at(tokens, position + 1));
      if (!anchors.has(sourceId)) anchors.set(sourceId, target);
    }
  }
  return anchors;
}

export function rewriteChapterLinks(
  tokens: Token[],
  source: string,
  output: string,
  chapterAnchors: Map<string, Map<string, Anchor>>,
  outputForSource: Map<string, string>,
): void {
  const visit = (tokenList: Token[]) => {
    for (const token of tokenList) {
      if (token.children) visit(token.children);
      if (token.type !== "link_open") continue;

      const href = attrText(token, "href");
      if (href === null) throw new Error(`Link without href in ${source}`);
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) continue;

      const parsed = new URL(href, `https://publication.invalid/${source}`);
      const sourcePath = decodeURIComponent(parsed.pathname.slice(1));
      const anchors = chapterAnchors.get(sourcePath);
      const id = decodeURIComponent(parsed.hash.slice(1));
      const anchor = id ? anchors?.get(id) : undefined;
      const target = anchor?.output ?? outputForSource.get(sourcePath);
      if (!target) throw new Error(`Unmapped local link in ${source}: ${href}`);
      if (id && anchors && !anchor)
        throw new Error(`Missing chapter anchor in ${source}: ${href}`);

      const relative = path.posix.relative(path.posix.dirname(output), target);
      const fragment = anchor ? `#${anchor.id}` : parsed.hash;
      const samePageFragment = href.startsWith("#") && target === output;
      token.attrSet(
        "href",
        `${samePageFragment ? "" : relative}${parsed.search}${fragment}`,
      );
      if (anchors && !samePageFragment) token.attrSet("data-stage-link", "");
    }
  };

  visit(tokens);
}
