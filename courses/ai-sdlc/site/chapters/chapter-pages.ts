// Chapters of the published site: markdown tokens → pages of at most 20 000 bytes. No files, no network.

import path from "node:path";

import MarkdownIt, { type Env, type Token } from "markdown-it";

import {
  chapterMapId,
  chapterOf,
  chapterOrder,
  optionalChapterOrder,
  type RouteGroup,
  routeGroupOf,
} from "../build-config.ts";
import { at } from "../checked.ts";
import { type Attribute, withAttrs, withFields } from "../markdown-tokens.ts";
import { chapterFooter } from "./chapter-footer.ts";
import { renderChapterPage } from "./chapter-layout.ts";
import {
  addHeadingIds,
  type Anchor,
  attrText,
  chapterPageAnchors,
  rewriteChapterLinks,
} from "./chapter-links.ts";

/** A chapter page is split before its rendered markup grows past this many bytes. */
const pageLimit = 12_000;
/** A whole page, with the site chrome, must fit the 20 000-byte file limit. */
const pageBytes = 19_500;
const compactTables = new Set(["доступ-и-цены", "сторонний-прогон-prism"]);
const tariffTable = "доступ-и-цены";

export const markdown = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: false,
  breaks: false,
});

/** A chapter text and the place it is published at. */
export interface ChapterText {
  source: string;
  output: string;
  title: string;
  text: string;
}

/** The chapter a token stream is rendered for: the renderer passes it to every render rule. */
interface RenderEnv extends Env {
  source: string;
  output: string;
}

/** A chapter cut into pages: the introduction (shown on the first page of the team guide) and the page bodies. */
export interface Edition {
  source: string;
  output: string;
  title: string;
  teamGuide: boolean;
  introTokens: Token[];
  chunks: Token[][];
  pageOutputs: string[];
  anchors: Map<string, Anchor>;
}

/** A file of the published site. */
export interface Page {
  output: string;
  html: string;
}

/** The links of a chapter page to the map, its topic and the reading order. */
export interface ChapterNavigation {
  home: string;
  return: string;
  context: string;
  place: string;
  back: string;
  next: string;
}

export interface ChapterNavigationOptions {
  includeNext?: boolean;
  lastPages?: ReadonlyMap<string, string> | undefined;
}

interface Neighbor {
  source: string;
  direction: string;
}

function relativeTo(output: string, target: string): string {
  return path.posix.relative(path.posix.dirname(output), target) || path.posix.basename(target);
}

interface ChapterRoute {
  order: readonly string[];
  index: number;
  optional: boolean;
}

function routeOf(source: string): ChapterRoute {
  const mandatoryIndex = chapterOrder.indexOf(source);
  if (mandatoryIndex >= 0) return { order: chapterOrder, index: mandatoryIndex, optional: false };
  const optionalIndex = optionalChapterOrder.indexOf(source);
  if (optionalIndex >= 0)
    return { order: optionalChapterOrder, index: optionalIndex, optional: true };
  throw new Error(`No reading order is assigned to ${source}`);
}

function neighborAt(source: string, offset: number, direction: string): Neighbor | undefined {
  const route = routeOf(source);
  const neighbor = route.order[route.index + offset];
  return neighbor === undefined ? undefined : { source: neighbor, direction };
}

function neighborLink(
  output: string,
  { source, direction }: Neighbor,
  lastPages?: ReadonlyMap<string, string>,
): string {
  const [, first, title] = chapterOf(source);
  const target = lastPages?.get(source) ?? first;
  const style = direction === "Назад" ? "course-button course-button-quiet" : "course-button";
  const arrow = direction === "Назад" ? "" : " →";
  return `<a class="${style}" href="${relativeTo(output, target)}" data-stage-link><span>${direction}</span> ${markdown.utils.escapeHtml(title)}${arrow}</a>`;
}

function nextStepLink(source: string, output: string): string {
  const next = neighborAt(source, 1, "Далее");
  if (next !== undefined) return neighborLink(output, next);
  const finish = routeOf(source).optional ? "Карта курса" : "Завершить курс и вернуться к карте";
  return `<a class="course-button" href="${relativeTo(output, "index.html")}#map" data-next-step><span>Далее</span> ${finish} →</a>`;
}

function routeGroup(source: string): RouteGroup {
  const group = routeGroupOf(source);
  if (!group) throw new Error(`No topic is assigned to ${source}`);
  return group;
}

function chapterPlace(route: ChapterRoute): string {
  // The badge counts chapters in the reading order of the route, the same order the next links follow.
  const badge = `${String(route.index + 1)} из ${String(route.order.length)}`;
  return route.optional ? `По желанию · глава ${badge}` : `Глава ${badge}`;
}

export function chapterNavigation(
  source: string,
  output: string,
  options: ChapterNavigationOptions = {},
): ChapterNavigation {
  const index = relativeTo(output, "index.html");
  const group = routeGroup(source);
  const route = routeOf(source);
  const topicTitle = markdown.utils.escapeHtml(group.title);
  const entry = group.sources.includes(source) ? chapterMapId(source) : `library-${group.id}`;
  const home = `${index}#${entry}`;
  const returnHref = relativeTo(output, "journey.html");
  const previous = neighborAt(source, -1, "Назад");
  const back =
    previous === undefined
      ? `<a class="course-button course-button-quiet" href="${index}#map">← Карта курса</a>`
      : neighborLink(output, previous, options.lastPages);
  const next = (options.includeNext ?? true) ? nextStepLink(source, output) : "";

  return {
    home,
    return: `<a class="course-back course-return-context" href="${returnHref}" data-return-link hidden>К месту чтения</a>`,
    context: `<p>${topicTitle}</p>`,
    place: chapterPlace(route),
    back,
    next,
  };
}

/** A cell with a column alignment gets a class instead of an inline style: pages carry no inline styles. */
function alignedCell(token: Token): Token {
  const align = /^text-align:\s*(\w+)$/u.exec(String(token.attrGet("style") ?? ""))?.[1];
  return align === undefined ? token : withFields(token, { attrs: [["class", `align-${align}`]] });
}

/** A table sits in a block that scrolls: its first and last tokens become the HTML of the block's start and end. */
function wrapTables(tokens: Token[]): Token[] {
  return tokens.map((token) => {
    if (token.type === "th_open" || token.type === "td_open") return alignedCell(token);
    if (token.type === "table_open") {
      const start = `<div${markdown.renderer.renderAttrs(token)}><table>\n`;
      return withFields(token, { type: "html_block", content: start });
    }
    return token.type === "table_close"
      ? withFields(token, { type: "html_block", content: "</table></div>\n" })
      : token;
  });
}

/** The HTML of the tokens; every page and every measure of a page is rendered by this function. */
export function renderTokens(tokens: Token[], env: Env): string {
  const html = markdown.renderer.render(wrapTables(tokens), markdown.options, env);
  return html.replaceAll("<pre>", '<pre tabindex="0" aria-label="Код">');
}

function renderedSize(tokens: Token[], env: RenderEnv): number {
  return Buffer.byteLength(renderTokens(tokens, env));
}

/** A table, from its table_open to its table_close, whose header cells say what they head. */
function scopeHeaders(table: Token[]): Token[] {
  const startsRow = (token: Token | undefined, index: number): boolean =>
    token?.type === "td_open" && table[index - 1]?.type === "tr_open";
  return table.map((token, index) => {
    if (token.type === "th_open") return withAttrs(token, [["scope", "col"]]);
    if (startsRow(token, index))
      return withAttrs(withFields(token, { tag: "th" }), [["scope", "row"]]);
    // Markdown-it emits exactly one inline token between the cell tags.
    return startsRow(table[index - 2], index - 2) ? withFields(token, { tag: "th" }) : token;
  });
}

function tableAttributes(heading: string | null): Attribute[] {
  const wrap = heading !== null && compactTables.has(heading);
  const labelled: Attribute[] = heading
    ? [
        ["role", "region"],
        ["aria-labelledby", heading],
        ["tabindex", "0"],
      ]
    : [];
  return [["class", wrap ? "table-wrap compact-table" : "table-wrap"], ...labelled];
}

function labelTable(table: Token[], heading: string | null): Token[] {
  const scoped = heading === tariffTable ? scopeHeaders(table) : table;
  return [withAttrs(at(scoped, 0), tableAttributes(heading)), ...scoped.slice(1)];
}

/** The tokens with each table replaced by what `label` makes of its tokens, from table_open to table_close. */
function mapTables(tokens: Token[], label: (table: Token[]) => Token[]): Token[] {
  const start = tokens.findIndex((token) => token.type === "table_open");
  if (start < 0) return tokens;
  const close = tokens.findIndex((token, index) => index > start && token.type === "table_close");
  const end = close < 0 ? tokens.length : close + 1;
  return [
    ...tokens.slice(0, start),
    ...label(tokens.slice(start, end)),
    ...mapTables(tokens.slice(end), label),
  ];
}

/** Cuts the tokens before every token that `starts` a segment; the first segment starts with the first token. */
function splitBefore(tokens: Token[], starts: (token: Token) => boolean): Token[][] {
  const bounds = [
    0,
    ...tokens.flatMap((token, index) => (index > 0 && starts(token) ? [index] : [])),
    tokens.length,
  ];
  return tokens.length === 0
    ? []
    : bounds.slice(0, -1).map((start, index) => tokens.slice(start, at(bounds, index + 1)));
}

/** Copies of the tokens in which a table is a labelled region under the heading above it. */
export function labelTables(tokens: Token[]): Token[] {
  return splitBefore(tokens, (token) => token.type === "heading_open").flatMap((run) => {
    const first = at(run, 0);
    const heading = first.type === "heading_open" ? attrText(first, "id") : null;
    return mapTables(run, (table) => labelTable(table, heading));
  });
}

const SUBSECTION_HEADING_LEVEL = 3;
const H1_CLOSE_TAG_LENGTH = 5;

export function splitAtHeading(tokens: Token[], level: number): Token[][] {
  return splitBefore(
    tokens,
    (token) => token.type === "heading_open" && token.tag === `h${String(level)}`,
  );
}

function cutSection(section: Token[], env: RenderEnv, limit: number): Token[][] {
  if (renderedSize(section, env) <= limit) return [section];

  const subsections = splitAtHeading(section, SUBSECTION_HEADING_LEVEL);
  if (subsections.length < 2 || subsections.some((part) => renderedSize(part, env) > limit)) {
    throw new Error(`A section in ${env.source} is too large to publish as one unit.`);
  }
  return subsections;
}

export function sectionUnits(tokens: Token[], env: RenderEnv, limit = pageLimit): Token[][] {
  return splitAtHeading(tokens, 2).flatMap((section) => cutSection(section, env, limit));
}

const guideDestinations: [heading: string, label: string][] = [
  ["Четыре задания для ИИ, которые можно повторять", "Задания для ИИ"],
  ["Пример приемки при обновлении типовой конфигурации", "Пример со скидкой"],
  ["Как руководителю оценить результат", "Метрики команды"],
];

function findSection(chunk: Token[], heading: string): Token | undefined {
  return chunk.find(
    (token, position) =>
      token.type === "heading_open" &&
      token.tag === "h2" &&
      at(chunk, position + 1).content === heading,
  );
}

function guideLink(chunks: Token[][], pageOutputs: string[], heading: string): string {
  const index = chunks.findIndex((chunk) => findSection(chunk, heading) !== undefined);
  const target = findSection(chunks[index] ?? [], heading);
  if (!target) throw new Error(`Missing team guide heading: ${heading}`);
  const id = attrText(target, "id");
  if (id === null) throw new Error(`Team guide heading without an id: ${heading}`);
  return `${path.posix.basename(at(pageOutputs, index))}#${id}`;
}

export function teamGuideNavigation(chunks: Token[][], pageOutputs: string[]): string {
  const links = guideDestinations.map(
    ([heading, label]) =>
      `<a href="${guideLink(chunks, pageOutputs, heading)}" data-stage-link>${label}</a>`,
  );
  return `<nav class="guide-topics" aria-label="Разделы руководства">${links.join("")}</nav>`;
}

/** Joins the units into chunks of at most `limit` rendered bytes; a unit that does not fit starts a chunk. */
function packUnits(units: Token[][], env: RenderEnv, limit: number): Token[][] {
  return units.reduce<Token[][]>((chunks, unit) => {
    const current = chunks.at(-1);
    if (current === undefined || renderedSize([...current, ...unit], env) > limit)
      return [...chunks, unit];
    return [...chunks.slice(0, -1), [...current, ...unit]];
  }, []);
}

function pageOutputsOf(output: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) =>
    index === 0
      ? output
      : output.replace(/\.html$/u, `-${String(index + 1).padStart(2, "0")}.html`),
  );
}

/** The first section of a team guide starts after its introduction. */
function teamGuideBodyStart(tokens: Token[]): number {
  const start = tokens.findIndex(
    (token) => token.level === 0 && token.type === "heading_open" && token.tag === "h2",
  );
  if (start < 0) throw new Error("The team guide needs a first section after its introduction.");
  return start;
}

/** Parses a chapter, gives its headings ids and cuts it into pages of at most `limit` rendered bytes. */
export function paginateChapter(chapter: ChapterText, limit = pageLimit): Edition {
  const { source, output, title, text } = chapter;
  const tokens = addHeadingIds(markdown.parse(text, { source, output }));
  const teamGuide = source === "docs/team/team.md";
  const bodyStart = teamGuide ? teamGuideBodyStart(tokens) : 0;
  const introTokens = tokens
    .slice(0, bodyStart)
    .map((token) => (token.tag === "blockquote" ? withFields(token, { tag: "aside" }) : token));
  const units = sectionUnits(tokens.slice(bodyStart), { source, output }, limit);
  const chunks = packUnits(units, { source, output }, limit);
  const pageOutputs = pageOutputsOf(output, chunks.length);
  const anchors = chapterPageAnchors(
    [[...introTokens, ...at(chunks, 0)], ...chunks.slice(1)],
    pageOutputs,
  );
  return { source, output, title, teamGuide, introTokens, chunks, pageOutputs, anchors };
}

/** What the pages of one chapter share while they are rendered. */
interface ChapterRender {
  edition: Edition;
  links: RenderChapterOptions;
  /** The introduction with its links rewritten. */
  introTokens: Token[];
  /** The title of every page: its first heading, or the title of the chapter. */
  titles: string[];
  guideNav: string;
}

function pageTitles(chunks: Token[][], title: string): string[] {
  return chunks.map((part) => {
    const heading = part.findIndex(
      (token) => token.type === "heading_open" && /^h[23]$/u.test(token.tag),
    );
    return heading >= 0 ? at(part, heading + 1).content : title;
  });
}

/** The link back to the first page of a chapter, and the title of its continuation. */
function continuationHead(edition: Edition, index: number): string {
  if (index === 0) return "";
  const title = markdown.utils.escapeHtml(edition.title);
  return `<p class="chapter-start"><a href="${path.posix.basename(edition.output)}" data-stage-link>К началу главы: ${title}</a></p>\n<h1>${title} <span>· продолжение</span></h1>\n`;
}

/** The table of contents of a chapter of several pages, with the page `index` marked as current. */
function partNavigation({ edition, titles }: ChapterRender, index: number): string {
  const { pageOutputs } = edition;
  if (pageOutputs.length < 2) return "";
  const from = path.posix.dirname(at(pageOutputs, index));
  const items = pageOutputs.map((target, pageIndex) => {
    const label = markdown.utils.escapeHtml(at(titles, pageIndex));
    if (pageIndex === index) return `<li><span aria-current="page">${label}</span></li>`;
    return `<li><a href="${path.posix.relative(from, target)}" data-stage-link>${label}</a></li>`;
  });
  return `<details class="part-navigation"><summary>Содержание главы · часть ${String(index + 1)} из ${String(pageOutputs.length)}</summary><nav aria-label="Части главы"><ol>\n${items.join("\n")}\n</ol></nav></details>\n`;
}

function pageFooter(context: ChapterRender, index: number, navigation: ChapterNavigation): string {
  const { edition, titles } = context;
  const output = at(edition.pageOutputs, index);
  return chapterFooter({
    pageOutputs: edition.pageOutputs,
    titles,
    index,
    output,
    back: navigation.back,
    next: navigation.next,
  });
}

function splitArticle(html: string): { hero: string; body: string } {
  const end = html.indexOf("</h1>");
  if (end < 0) return { hero: "", body: html };
  const cut = end + H1_CLOSE_TAG_LENGTH;
  return { hero: html.slice(0, cut), body: html.slice(cut) };
}

interface ChapterContent {
  hero: string;
  body: string;
  afterHero: string;
}

function chapterContent(context: ChapterRender, part: Token[], index: number): ChapterContent {
  const { edition, links } = context;
  const { source, teamGuide } = edition;
  const output = at(edition.pageOutputs, index);
  const env = { source, output };
  const render = (segment: Token[]): string => renderTokens(segment, env);
  const tokens = labelTables(rewriteChapterLinks(part, { ...env, ...links }));
  if (teamGuide && index === 0) {
    return {
      hero: `<div class="guide-intro">${render(context.introTokens)}</div>`,
      body: render(tokens),
      afterHero: context.guideNav,
    };
  }
  const article = continuationHead(edition, index) + render(tokens);
  const split = splitArticle(article);
  return { hero: split.hero + partNavigation(context, index), body: split.body, afterHero: "" };
}

function renderPart(context: ChapterRender, part: Token[], index: number): Page {
  const { edition } = context;
  const { source, title, teamGuide } = edition;
  const output = at(edition.pageOutputs, index);
  const chapterLinks = chapterNavigation(source, output, {
    lastPages: context.links.lastPages,
    includeNext: index + 1 >= edition.pageOutputs.length,
  });
  const html = renderChapterPage({
    title,
    output,
    ...chapterContent(context, part, index),
    footer: pageFooter(context, index, chapterLinks),
    navigation: chapterLinks,
    teamGuide,
  });
  if (Buffer.byteLength(html) > pageBytes) {
    throw new Error(`Generated page exceeds the 20,000-byte limit: ${output}`);
  }
  return { output, html };
}

export interface RenderChapterOptions {
  lastPages?: ReadonlyMap<string, string>;
  chapterAnchors: Map<string, Map<string, Anchor>>;
  outputForSource: Map<string, string>;
}

/** Rewrites the links of a chapter to the pages they land on and renders every page of it. */
export function renderChapter(edition: Edition, options: RenderChapterOptions): Page[] {
  const { source, output, title, teamGuide, introTokens, chunks, pageOutputs } = edition;
  const links = options;
  const context: ChapterRender = {
    edition,
    links,
    introTokens: rewriteChapterLinks(introTokens, { source, output, ...links }),
    titles: pageTitles(chunks, title),
    guideNav: teamGuide ? teamGuideNavigation(chunks, pageOutputs) : "",
  };
  return chunks.map((part, index) => renderPart(context, part, index));
}
