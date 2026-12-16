// Chapters of the published site: markdown tokens → pages of at most 20 000 bytes. No files, no network.

import path from "node:path";

import MarkdownIt, { type Env, type Token } from "markdown-it";

import { chapterMapId, chapterOf, chapterOrder, type Topic, topics } from "../build-config.ts";
import { at } from "../checked.ts";
import { type Attribute, withAttrs, withFields } from "../markdown-tokens.ts";
import {
  addHeadingIds,
  type Anchor,
  attrText,
  chapterPageAnchors,
  type LinkContext,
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

/** The links of a chapter page to its topic and to the chapters next to it. */
interface ChapterNavigation {
  home: string;
  return: string;
  context: string;
  neighbors: string;
}

interface Neighbor {
  source: string;
  direction: string;
}

function relativeTo(output: string, target: string): string {
  return path.posix.relative(path.posix.dirname(output), target) || path.posix.basename(target);
}

function neighborsOf(topic: Topic, source: string): Neighbor[] {
  const index = topic.sources.indexOf(source);
  if (index < 0) return [];
  const previous = topic.sources[index - 1];
  return previous === undefined ? [] : [{ source: previous, direction: "Предыдущая глава" }];
}

function neighborLink(output: string, { source, direction }: Neighbor): string {
  const [, target, title] = chapterOf(source);
  return `<a href="${relativeTo(output, target)}" data-stage-link><span>${direction}</span>${markdown.utils.escapeHtml(title)}</a>`;
}

function nextNeighbor(topic: Topic, source: string): Neighbor | undefined {
  const topicIndex = topic.sources.indexOf(source);
  if (topicIndex >= 0) {
    const topicNext = topic.sources[topicIndex + 1];
    if (topicNext !== undefined) return { source: topicNext, direction: "Следующая глава" };
  }
  const index = chapterOrder.indexOf(source);
  if (index < 0) throw new Error(`No reading order is assigned to ${source}`);
  const next = chapterOrder[index + 1];
  return next === undefined ? undefined : { source: next, direction: "Следующая глава" };
}

function nextStepLink(topic: Topic, source: string, output: string): string {
  const next = nextNeighbor(topic, source);
  if (next !== undefined) return neighborLink(output, next);
  return `<a href="${relativeTo(output, "practice.html")}" data-next-step><span>Следующий шаг</span>Практика: как применять ИИ в разработке 1С</a>`;
}

export function chapterNavigation(
  source: string,
  output: string,
  includeNext = true,
): ChapterNavigation {
  const index = relativeTo(output, "index.html");
  const topic = topics.find(
    (group) => group.sources.includes(source) || group.parts?.includes(source),
  );
  if (!topic) throw new Error(`No topic is assigned to ${source}`);

  const topicTitle = markdown.utils.escapeHtml(topic.title);
  const entry = topic.sources.includes(source) ? chapterMapId(source) : `library-${topic.id}`;
  const home = `${index}#${entry}`;
  const returnHref = relativeTo(output, "journey.html");
  const links = [
    ...neighborsOf(topic, source).map((neighbor) => neighborLink(output, neighbor)),
    ...(includeNext ? [nextStepLink(topic, source, output)] : []),
  ];
  const neighbors = links.length
    ? `<details class="topic-neighbors" open><summary>Соседние главы курса</summary><nav aria-label="Соседние главы курса">${links.join("")}</nav></details>`
    : "";

  return {
    home,
    return: `<a class="chapter-return-link" href="${returnHref}" data-return-link hidden>К месту чтения</a>`,
    context: `<p>${topicTitle}</p>`,
    neighbors,
  };
}

/** What one page of a chapter is made of. */
interface PageParts {
  title: string;
  output: string;
  content: string;
  navigation: ChapterNavigation;
  teamGuide: boolean;
  introduction: string;
}

function renderHead({ title, output, teamGuide }: PageParts): string {
  const stylesheet = path.posix.relative(path.posix.dirname(output), "site.css");
  const teamStyles = teamGuide ? '\n  <link rel="stylesheet" href="../team-reader.css">' : "";
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${markdown.utils.escapeHtml(title)} · ИИ в разработке 1С</title>
  <link rel="stylesheet" href="${stylesheet}">${teamStyles}
</head>
`;
}

function renderBody({ output, content, navigation, teamGuide, introduction }: PageParts): string {
  const context = teamGuide
    ? introduction
    : `<div class="chapter-context">${navigation.context}</div>`;
  const script = path.posix.relative(path.posix.dirname(output), "chapter-return.js");
  return `<body class="chapter${teamGuide ? " team-reader" : ""}">
  <a class="skip-link" href="#main">К содержанию</a>
  <header class="site-header">
    <a class="chapter-return-link" href="${navigation.home}" data-course-map>← К карте курса</a>
    ${navigation.return}
  </header>
  <main class="reader" id="main">${context ? `\n    ${context}` : ""}
    <article class="main-article">
${content}
    </article>
    ${navigation.neighbors}
  </main>
  <footer class="site-footer"><span>Источники указаны в тексте</span></footer>
  <script src="${script}" defer></script>
</body>
</html>
`;
}

function renderPage(parts: PageParts): string {
  return renderHead(parts) + renderBody(parts);
}

/** A table sits in a block that scrolls: its first and last tokens become the HTML of the block's start and end. */
function wrapTables(tokens: Token[]): Token[] {
  return tokens.map((token) => {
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
  return markdown.renderer.render(wrapTables(tokens), markdown.options, env);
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
  links: Pick<LinkContext, "chapterAnchors" | "outputForSource">;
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

/** The article with the table of contents after its first heading, or before everything when it has none. */
function withPartNavigation(article: string, navigation: string): string {
  if (!navigation) return article;
  const headingEnd = article.indexOf("</h1>");
  const afterHeading = headingEnd + H1_CLOSE_TAG_LENGTH;
  return headingEnd < 0
    ? navigation + article
    : `${article.slice(0, afterHeading)}\n${navigation}${article.slice(afterHeading)}`;
}

function continueLink({ edition, titles }: ChapterRender, index: number): string {
  if (index + 1 >= edition.pageOutputs.length) return "";
  const nextPage = path.posix.basename(at(edition.pageOutputs, index + 1));
  const nextTitle = markdown.utils.escapeHtml(at(titles, index + 1));
  return `<p class="chapter-continue"><span>Дальше в этой главе</span><a href="${nextPage}" data-stage-link>${nextTitle} →</a></p>`;
}

function renderPart(context: ChapterRender, part: Token[], index: number): Page {
  const { edition, links } = context;
  const { source, title, teamGuide } = edition;
  const output = at(edition.pageOutputs, index);
  const env = { source, output };
  const render = (segment: Token[]): string => renderTokens(segment, env);
  const tokens = labelTables(rewriteChapterLinks(part, { ...env, ...links }));
  const showGuideIntro = teamGuide && index === 0;
  const introduction = showGuideIntro
    ? `<div class="guide-intro">${render(context.introTokens)}</div>${context.guideNav}`
    : "";
  const article = continuationHead(edition, index) + render(tokens);
  const navigation = showGuideIntro ? "" : partNavigation(context, index);
  const content = withPartNavigation(article, navigation) + continueLink(context, index);
  const html = renderPage({
    title,
    output,
    content,
    navigation: chapterNavigation(source, output, index + 1 >= edition.pageOutputs.length),
    teamGuide,
    introduction,
  });

  if (Buffer.byteLength(html) > pageBytes) {
    throw new Error(`Generated page exceeds the 20,000-byte limit: ${output}`);
  }
  return { output, html };
}

/** Rewrites the links of a chapter to the pages they land on and renders every page of it. */
export function renderChapter(
  edition: Edition,
  chapterAnchors: Map<string, Map<string, Anchor>>,
  outputForSource: Map<string, string>,
): Page[] {
  const { source, output, title, teamGuide, introTokens, chunks, pageOutputs } = edition;
  const links = { chapterAnchors, outputForSource };
  const context: ChapterRender = {
    edition,
    links,
    introTokens: rewriteChapterLinks(introTokens, { source, output, ...links }),
    titles: pageTitles(chunks, title),
    guideNav: teamGuide ? teamGuideNavigation(chunks, pageOutputs) : "",
  };
  return chunks.map((part, index) => renderPart(context, part, index));
}
