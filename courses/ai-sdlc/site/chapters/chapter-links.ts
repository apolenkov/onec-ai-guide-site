// Heading ids, the page that holds each heading and the links between chapters, on markdown-it tokens.
// No files, no network.

import path from "node:path";

import type { Token } from "markdown-it";

import { at } from "../checked.ts";
import { withAttrs, withFields } from "../markdown-tokens.ts";

export interface Anchor {
  output: string;
  id: string;
}

/** What the links of one page resolve against: the page, the anchors of every chapter, the output of every source. */
export interface LinkContext {
  source: string;
  output: string;
  chapterAnchors: Map<string, Map<string, Anchor>>;
  outputForSource: Map<string, string>;
}

const existingHeadingIds = new Map([
  ["этапы-жизненного-цикла-разработки", "этапы-sdlc"],
  ["правила-слияния-и-тесты", "gates-и-тесты"],
  ["что-сообщил-интегратор-о-12-задачах-1с", "что-измерили-на-12-задачах-1с"],
  ["пилот-1снапарника-в-магните", "магнит-опыт-эксплуатации-1снапарника"],
  ["пилот-в-компании-магнит", "magnit"],
  ["упражнение-разработчика-и-тестировщика", "упражнение-разработчика-и-qa"],
  ["тарифы-публичного-api", "доступ-и-цены"],
]);

// First-level headings follow the names in course-pages.ts; their ids stay as they were published.
const existingTitleIds = new Map([
  ["своя-заявка-по-семи-этапам", "разработка-1с-с-ии-семь-этапов-и-проверяемый-результат"],
  ["как-выбрать-вариант-работы-с-ии", "как-выбрать-решение-и-процесс-для-команды-1с"],
  ["первое-занятие-и-упражнения-по-ролям", "учебная-дорожка-ии-в-разработке-на-1с"],
  ["доработка-по-шагам", "порядок-разработки-доработок-1с"],
  ["задания-для-ии-и-глубина-проверок", "как-организовать-разработку-1с-с-ии"],
  ["кто-за-что-отвечает", "как-организовать-разработку-1с-с-ии"],
  ["как-измерить-результат", "как-смотреть-на-процесс-и-использование-ии"],
  ["карточка-задачи", "карточка-изменения-1с"],
  ["каталог-инструментов", "каталог-инструментов-для-разработки-1с-с-ии"],
  ["astra-developer-platform-и-1с", "astra-developer-platform-и-разработка-на-1с"],
  ["кейсы-и-бенчмарки", "кейсы-ии-в-1с-в-россии"],
  ["ии-в-бизнес-процессах-1с", "конечные-пользователи-и-бизнес"],
  ["ai-dlc-итог-и-пять-шагов", "переход-команды-1с-на-aws-ai-dlc"],
  ["ai-dlc-по-первоисточникам", "3-ai-dlc-по-первоисточникам-a1"],
  ["ai-dlc-в-команде-1с", "4-ai-dlc-в-команде-1с-a2"],
  ["ai-dlc-этапы-перехода", "5-как-перейти-от-обычного-sdlc-к-ai-dlc-a3"],
  ["ai-dlc-фон-и-нерешенное", "6-фон"],
  ["ai-dlc-источники", "8-источники"],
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

/** The slug a heading is published under: the old one when the heading was renamed. */
function publishedSlug(tokens: Token[], index: number): string {
  const heading = headingSlug(at(tokens, index + 1));
  const existing = at(tokens, index).tag === "h1" ? existingTitleIds : existingHeadingIds;
  return existing.get(heading) ?? heading;
}

/** Copies of the tokens in which every heading has an id: its slug, numbered when the slug repeats. */
export function addHeadingIds(tokens: Token[]): Token[] {
  const slugs = tokens.map((token, index) =>
    token.type === "heading_open" ? publishedSlug(tokens, index) : "",
  );
  return tokens.map((token, index) => {
    const slug = at(slugs, index);
    if (!slug) return token;
    const occurrence = slugs.slice(0, index).filter((earlier) => earlier === slug).length + 1;
    return withAttrs(token, [["id", occurrence === 1 ? slug : `${slug}-${String(occurrence)}`]]);
  });
}

/** The text of a heading, without its markup, from the inline token between its tags. */
export function headingText(inline: Token): string {
  return inline.children?.map((child) => child.content).join("") ?? inline.content;
}

interface PageHeading {
  id: string;
  sourceId: string;
  target: Anchor;
}

function pageHeadings(tokens: Token[], output: string): PageHeading[] {
  return tokens.flatMap((token, position) => {
    const id = attrText(token, "id");
    if (token.type !== "heading_open" || !id) return [];
    return [{ id, sourceId: headingSlug(at(tokens, position + 1)), target: { output, id } }];
  });
}

/**
 * The anchor of every heading of a page, by its id and by its slug in the source. An id wins over a slug:
 * of equal ids the last one stays, of equal slugs the first one.
 */
export function chapterPageAnchors(tokens: Token[], output: string): Map<string, Anchor> {
  const headings = pageHeadings(tokens, output);
  const bySourceId = headings.map(({ sourceId, target }): [string, Anchor] => [sourceId, target]);
  const byId = headings.map(({ id, target }): [string, Anchor] => [id, target]);
  return new Map([...bySourceId.toReversed(), ...byId]);
}

const outsideLink = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;
/** Percent-encoded Russian letters: a browser encodes the letters itself, and they take a third of the bytes. */
const encodedLetters = /(?:%D[01]%[89AB][\dA-F])+/gu;

interface ResolvedLink {
  anchors: Map<string, Anchor> | undefined;
  anchor: Anchor | undefined;
  target: string;
  url: URL;
}

function resolveLink(href: string, context: LinkContext): ResolvedLink {
  const { source, chapterAnchors, outputForSource } = context;
  const url = new URL(href, `https://publication.invalid/${source}`);
  const sourcePath = decodeURIComponent(url.pathname.slice(1));
  const anchors = chapterAnchors.get(sourcePath);
  const id = decodeURIComponent(url.hash.slice(1));
  const anchor = id ? anchors?.get(id) : undefined;
  const target = anchor?.output ?? outputForSource.get(sourcePath);
  if (!target) throw new Error(`Unmapped local link in ${source}: ${href}`);
  if (id && anchors && !anchor) throw new Error(`Missing chapter anchor in ${source}: ${href}`);
  return { anchors, anchor, target, url };
}

/** The address a link gets: the page the target is on, then the query and the fragment. */
function linkHref(
  { anchor, target, url }: ResolvedLink,
  output: string,
  samePage: boolean,
): string {
  const relative = samePage ? "" : path.posix.relative(path.posix.dirname(output), target);
  return `${relative}${url.search}${anchor ? `#${anchor.id}` : url.hash}`;
}

/** A section of the open page is reached by its fragment alone, also when the source links another file of the chapter. */
function staysOnPage({ anchor, target, url }: ResolvedLink, context: LinkContext, href: string) {
  const toSection = href.startsWith("#") || (anchor !== undefined && url.search === "");
  return toSection && target === context.output;
}

function rewriteLink(token: Token, context: LinkContext): Token {
  const href = attrText(token, "href");
  if (href === null) throw new Error(`Link without href in ${context.source}`);
  if (outsideLink.test(href)) {
    return withAttrs(token, [["href", href.replace(encodedLetters, decodeURIComponent)]]);
  }

  const link = resolveLink(href, context);
  const samePage = staysOnPage(link, context, href);
  return withAttrs(token, [["href", linkHref(link, context.output, samePage)]]);
}

/** Copies of the tokens whose links point to the pages the chapters are published on. */
export function rewriteChapterLinks(tokens: Token[], context: LinkContext): Token[] {
  return tokens.map((token) => {
    const inner = token.children
      ? withFields(token, { children: rewriteChapterLinks(token.children, context) })
      : token;
    return inner.type === "link_open" ? rewriteLink(inner, context) : inner;
  });
}
