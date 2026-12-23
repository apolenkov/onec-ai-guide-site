// Chapters of the published site: markdown tokens → one page for each chapter. No files, no network.

import MarkdownIt, { type Env, type Token } from "markdown-it";

import { at } from "../checked.ts";
import { ownPages, pageAt, pageEntryId, sectionOf, typeNames } from "../course-pages.ts";
import { escapeHtml, relativeTo } from "../html-text.ts";
import { type Attribute, withAttrs, withFields } from "../markdown-tokens.ts";
import { PAGE_WEIGHT_LIMIT } from "../page-weight.ts";
import { type ChapterPageNavigation, renderChapterPage } from "./chapter-layout.ts";
import {
  addHeadingIds,
  type Anchor,
  attrText,
  chapterPageAnchors,
  headingText,
  rewriteChapterLinks,
} from "./chapter-links.ts";
import {
  contentsOf,
  courseMenu,
  coursePanel,
  pageContents,
  type TocHeading,
} from "./course-panel.ts";
import { readingFooter } from "./transitions.ts";

const tariffTable = "доступ-и-цены";
/** Short columns of prices fit a phone as they are; every other table turns into blocks of rows there. */
const compactTables = new Set([tariffTable]);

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

/** A parsed chapter: the introduction (set apart on the page of the team guide) and the body. */
export interface Edition {
  source: string;
  output: string;
  title: string;
  teamGuide: boolean;
  introTokens: Token[];
  bodyTokens: Token[];
  anchors: Map<string, Anchor>;
}

/** A file of the published site. */
export interface Page {
  output: string;
  html: string;
}

/** The place of a page in the course: its entry in the contents, its type and its number in the group. */
export function chapterNavigation(output: string): ChapterPageNavigation {
  const section = sectionOf(output);
  const pages = ownPages(section);
  const number = pages.findIndex((candidate) => candidate.output === output) + 1;
  const name = section.id === "ai-dlc" ? "AI-DLC" : section.title;
  return {
    home: `${relativeTo(output, "index.html")}#${pageEntryId(output)}`,
    context: typeNames[pageAt(output).type],
    place: `${name} · ${String(number)} из ${String(pages.length)}`,
  };
}

/** A cell with a column alignment gets a class instead of an inline style: pages carry no inline styles. */
function alignedCell(token: Token): Token {
  const align = /^text-align:\s*(\w+)$/u.exec(String(token.attrGet("style") ?? ""))?.[1];
  return align === undefined ? token : withFields(token, { attrs: [["class", `align-${align}`]] });
}

/** The start tag of a table, named by the heading above it. */
function tableTag(token: Token): string {
  const label: unknown = token.meta?.label;
  return typeof label === "string" ? `<table aria-label="${escapeHtml(label)}">` : "<table>";
}

/** A table sits in a block that scrolls: its first and last tokens become the HTML of the block's start and end. */
function wrapTables(tokens: Token[]): Token[] {
  return tokens.map((token) => {
    if (token.type === "th_open" || token.type === "td_open") return alignedCell(token);
    if (token.type === "table_open") {
      const start = `<div${markdown.renderer.renderAttrs(token)}>${tableTag(token)}\n`;
      return withFields(token, { type: "html_block", content: start });
    }
    return token.type === "table_close"
      ? withFields(token, { type: "html_block", content: "</table></div>\n" })
      : token;
  });
}

/** The HTML of the tokens; every page is rendered by this function. */
export function renderTokens(tokens: Token[], env: Env): string {
  const html = markdown.renderer.render(wrapTables(tokens), markdown.options, env);
  return html.replaceAll("<pre>", '<pre tabindex="0" aria-label="Код">');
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

/** The heading above a run of tokens: its id and its text. */
interface TableHeading {
  id: string;
  title: string;
}

function labelTable(table: Token[], heading: TableHeading | null): Token[] {
  const scoped = heading?.id === tariffTable ? scopeHeaders(table) : table;
  const start = withAttrs(at(scoped, 0), tableAttributes(heading?.id ?? null));
  const meta = heading === null ? null : { label: heading.title };
  return [withFields(start, { meta }), ...scoped.slice(1)];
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

/** The heading a run of tokens starts with, when it has an id. */
function headingOf(run: Token[]): TableHeading | null {
  const first = at(run, 0);
  const id = first.type === "heading_open" ? attrText(first, "id") : null;
  return id === null ? null : { id, title: headingText(at(run, 1)) };
}

/** Copies of the tokens in which a table is named and is a labelled region under the heading above it. */
export function labelTables(tokens: Token[]): Token[] {
  return splitBefore(tokens, (token) => token.type === "heading_open").flatMap((run) => {
    const heading = headingOf(run);
    return mapTables(run, (table) => labelTable(table, heading));
  });
}

const H1_CLOSE_TAG_LENGTH = 5;

const guideDestinations: [heading: string, label: string][] = [
  ["Четыре задания для ИИ, которые можно повторять", "Задания для ИИ"],
  ["Пример приемки при обновлении типовой конфигурации", "Пример со скидкой"],
  ["Как руководителю оценить результат", "Метрики команды"],
];

function guideLink(tokens: Token[], heading: string): string {
  const target = tokens.find(
    (token, position) =>
      token.type === "heading_open" &&
      token.tag === "h2" &&
      at(tokens, position + 1).content === heading,
  );
  if (!target) throw new Error(`Missing team guide heading: ${heading}`);
  const id = attrText(target, "id");
  if (id === null) throw new Error(`Team guide heading without an id: ${heading}`);
  return `#${id}`;
}

export function teamGuideNavigation(tokens: Token[]): string {
  const links = guideDestinations.map(
    ([heading, label]) => `<a href="${guideLink(tokens, heading)}">${label}</a>`,
  );
  return `<nav class="guide-topics" aria-label="Разделы руководства">${links.join("")}</nav>`;
}

/** The first section of a team guide starts after its introduction. */
function teamGuideBodyStart(tokens: Token[]): number {
  const start = tokens.findIndex(
    (token) => token.level === 0 && token.type === "heading_open" && token.tag === "h2",
  );
  if (start < 0) throw new Error("The team guide needs a first section after its introduction.");
  return start;
}

/** The first-level heading of a source is the name of its page in the list of pages. */
export function checkTitle(source: string, tokens: Token[], title: string): void {
  const index = tokens.findIndex((token) => token.type === "heading_open" && token.tag === "h1");
  const heading = tokens[index + 1]?.content ?? "";
  if (index < 0 || heading !== title)
    throw new Error(`The heading of ${source} is "${heading}", the page is named "${title}"`);
}

/** The quote of the introduction as a landmark of its own; the course menu is another one, so it has a name. */
function introAside(token: Token): Token {
  const attrs: Attribute[] = token.nesting === 1 ? [["aria-label", "Опыт интегратора"]] : [];
  return withFields(token, { tag: "aside", attrs });
}

/** Parses a chapter and gives its headings ids. */
export function parseChapter({ source, output, title, text }: ChapterText): Edition {
  const tokens = addHeadingIds(markdown.parse(text, { source, output }));
  const teamGuide = source === "docs/team/team.md";
  const bodyStart = teamGuide ? teamGuideBodyStart(tokens) : 0;
  const introTokens = tokens
    .slice(0, bodyStart)
    .map((token) => (token.tag === "blockquote" ? introAside(token) : token));
  const bodyTokens = tokens.slice(bodyStart);
  const anchors = chapterPageAnchors(tokens, output);
  return { source, output, title, teamGuide, introTokens, bodyTokens, anchors };
}

/** The menu of the course and the contents of the chapter. */
function chapterPanel(output: string, headings: TocHeading[]): string {
  return coursePanel(courseMenu(output), pageContents("Содержание главы", headings));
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

export interface RenderChapterOptions {
  chapterAnchors: Map<string, Map<string, Anchor>>;
  outputForSource: Map<string, string>;
}

function chapterContent(edition: Edition, options: RenderChapterOptions): ChapterContent {
  const { source, output, teamGuide, introTokens, bodyTokens } = edition;
  const env = { source, output };
  const rewritten = (tokens: Token[]) => rewriteChapterLinks(tokens, { ...env, ...options });
  const body = renderTokens(labelTables(rewritten(bodyTokens)), env);
  if (!teamGuide) return { ...splitArticle(body), afterHero: "" };
  return {
    hero: `<div class="team-intro">${renderTokens(rewritten(introTokens), env)}</div>`,
    body,
    afterHero: teamGuideNavigation(bodyTokens),
  };
}

/** Rewrites the links of a chapter to the pages they land on and renders its page. */
export function renderChapter(edition: Edition, options: RenderChapterOptions): Page {
  const { source, output, title, teamGuide, introTokens, bodyTokens } = edition;
  const html = renderChapterPage({
    title,
    description: pageAt(output).note,
    output,
    source,
    ...chapterContent(edition, options),
    footer: readingFooter("Навигация по главе", output),
    navigation: chapterNavigation(output),
    panel: chapterPanel(output, contentsOf([...introTokens, ...bodyTokens])),
    teamGuide,
  });
  if (Buffer.byteLength(html) > PAGE_WEIGHT_LIMIT) {
    throw new Error(`Generated page is heavier than ${String(PAGE_WEIGHT_LIMIT)} bytes: ${output}`);
  }
  return { output, html };
}
