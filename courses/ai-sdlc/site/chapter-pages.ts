// Chapters of the published site: markdown tokens → pages of at most 20 000 bytes. No files, no network.

import path from "node:path";
import MarkdownIt, { type Token } from "markdown-it";
import { chapterOf, topics } from "./build-config.ts";
import {
  assignHeadingIds,
  attrText,
  chapterPageAnchors,
  rewriteChapterLinks,
  type Anchor,
} from "./chapter-links.ts";
import { at } from "./checked.ts";

/** A chapter page is split before its rendered markup grows past this many bytes. */
export const pageLimit = 12_000;
/** A whole page, with the site chrome, must fit the 20 000-byte file limit. */
const pageBytes = 19_500;
const compactTables = new Set(["доступ-и-цены", "сторонний-прогон-prism"]);

export const markdown = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: false,
  breaks: false,
});

markdown.renderer.rules.table_open = (
  tokens,
  index,
  _options,
  _env,
  renderer,
) => `<div${renderer.renderAttrs(at(tokens, index))}><table>\n`;
markdown.renderer.rules.table_close = () => "</table></div>\n";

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

export function chapterNavigation(source: string, output: string) {
  const relative = (target: string) =>
    path.posix.relative(path.posix.dirname(output), target) ||
    path.posix.basename(target);
  const home = relative("journey.html");
  const topic = topics.find(
    (group) => group.sources.includes(source) || group.parts?.includes(source),
  );
  if (!topic) throw new Error(`No topic is assigned to ${source}`);

  const topicIndex = topic.sources.indexOf(source);
  // A part of a split chapter has no neighbors in the library list.
  const neighborLinks =
    topicIndex < 0
      ? []
      : [
          topicIndex > 0
            ? {
                source: at(topic.sources, topicIndex - 1),
                direction: "Предыдущая глава",
              }
            : null,
          topicIndex < topic.sources.length - 1
            ? {
                source: at(topic.sources, topicIndex + 1),
                direction: "Следующая глава",
              }
            : null,
        ]
          .filter((link) => link !== null)
          .map(({ source: neighborSource, direction }) => {
            const [, target, neighborTitle] = chapterOf(neighborSource);
            return `<a href="${relative(target)}" data-stage-link><span>${direction}</span>${markdown.utils.escapeHtml(neighborTitle)}</a>`;
          });
  const topicTitle = markdown.utils.escapeHtml(topic.title);
  const returnHref = `${home}#library-${topic.id}`;
  const returnText = `К теме: ${topicTitle}`;
  const neighbors = neighborLinks.length
    ? `<details class="topic-neighbors"><summary>Другие главы темы: ${topicTitle}</summary><nav aria-label="Другие главы темы: ${topicTitle}">${neighborLinks.join("")}</nav></details>`
    : "";

  return {
    home: returnHref,
    returnText,
    return: `<a class="chapter-return-link" href="${returnHref}" data-return-link>← ${returnText}</a>`,
    context: `<p>${topicTitle}</p>`,
    neighbors,
  };
}

export function renderPage(
  title: string,
  output: string,
  content: string,
  navigation: ReturnType<typeof chapterNavigation>,
  teamGuide: boolean,
  introduction: string,
): string {
  const context = teamGuide
    ? introduction
    : `<div class="chapter-context">${navigation.context}</div>`;
  const stylesheet = path.posix.relative(
    path.posix.dirname(output),
    "site.css",
  );

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${markdown.utils.escapeHtml(title)} · ИИ в разработке 1С</title>
  <link rel="stylesheet" href="${stylesheet}">${teamGuide ? '\n  <link rel="stylesheet" href="../team-reader.css">' : ""}
</head>
<body class="chapter${teamGuide ? " team-reader" : ""}">
  <a class="skip-link" href="#main">К содержанию</a>
  <header class="site-header">${teamGuide ? '\n    <a class="guide-home" href="../index.html">Обзор 1С и ИИ</a>' : ""}
    ${navigation.return}
  </header>
  <main class="reader" id="main">${context ? `\n    ${context}` : ""}
    <article class="main-article">
${content}
    </article>
    ${navigation.neighbors}
  </main>
  <footer class="site-footer"><a href="${navigation.home}" data-return-link>${navigation.returnText}</a><span>Источники указаны в тексте</span></footer>
  <script src="${path.posix.relative(path.posix.dirname(output), "chapter-return.js")}" defer></script>
</body>
</html>
`;
}

function renderedSize(tokens: Token[], source: string, output: string): number {
  return Buffer.byteLength(
    markdown.renderer.render(tokens, markdown.options, { source, output }),
  );
}

export function scopeTableHeaders(tokens: Token[], tableIndex: number): void {
  for (
    let index = tableIndex + 1;
    at(tokens, index).type !== "table_close";
    index++
  ) {
    const token = at(tokens, index);
    if (token.type === "th_open") token.attrSet("scope", "col");
    if (token.type === "td_open" && at(tokens, index - 1).type === "tr_open") {
      token.tag = "th";
      token.attrSet("scope", "row");
      // Markdown-it emits exactly one inline token between the cell tags.
      at(tokens, index + 2).tag = "th";
    }
  }
}

export function labelTables(tokens: Token[]): void {
  let heading: string | null = null;
  for (const [index, token] of tokens.entries()) {
    if (token.type === "heading_open") heading = attrText(token, "id");
    if (token.type !== "table_open") continue;
    token.attrSet(
      "class",
      heading !== null && compactTables.has(heading)
        ? "table-wrap compact-table"
        : "table-wrap",
    );
    if (!heading) continue;
    token.attrSet("role", "region");
    token.attrSet("aria-labelledby", heading);
    token.attrSet("tabindex", "0");
    if (heading === "доступ-и-цены") scopeTableHeaders(tokens, index);
  }
}

export function splitAtHeading(tokens: Token[], level: number): Token[][] {
  const segments: Token[][] = [];
  let current: Token[] = [];

  for (const token of tokens) {
    if (
      token.type === "heading_open" &&
      token.tag === `h${level}` &&
      current.length > 0
    ) {
      segments.push(current);
      current = [];
    }
    current.push(token);
  }
  if (current.length > 0) segments.push(current);
  return segments;
}

export function sectionUnits(
  tokens: Token[],
  source: string,
  output: string,
  limit = pageLimit,
): Token[][] {
  const sections = splitAtHeading(tokens, 2);

  return sections.flatMap((section) => {
    if (renderedSize(section, source, output) <= limit) return [section];

    const subsections = splitAtHeading(section, 3);
    if (
      subsections.length < 2 ||
      subsections.some((part) => renderedSize(part, source, output) > limit)
    ) {
      throw new Error(
        `A section in ${source} is too large to publish as one unit.`,
      );
    }
    return subsections;
  });
}

export function teamGuideNavigation(
  chunks: Token[][],
  pageOutputs: string[],
): string {
  const destinations: [heading: string, label: string][] = [
    ["Четыре задания для ИИ, которые можно повторять", "Задания для ИИ"],
    ["Пример приемки при обновлении типовой конфигурации", "Пример со скидкой"],
    ["Как руководителю оценить результат", "Метрики команды"],
  ];
  const links = destinations.map(([heading, label]) => {
    for (const [index, chunk] of chunks.entries()) {
      const target = chunk.find(
        (token, position) =>
          token.type === "heading_open" &&
          token.tag === "h2" &&
          at(chunk, position + 1).content === heading,
      );
      if (target) {
        const href = `${path.posix.basename(at(pageOutputs, index))}#${attrText(target, "id")}`;
        return `<a href="${href}" data-stage-link>${label}</a>`;
      }
    }
    throw new Error(`Missing team guide heading: ${heading}`);
  });
  return `<nav class="guide-topics" aria-label="Разделы руководства">${links.join("")}</nav>`;
}

/** Parses a chapter, gives its headings ids and cuts it into pages of at most `limit` rendered bytes. */
export function paginateChapter(
  source: string,
  output: string,
  title: string,
  text: string,
  limit = pageLimit,
): Edition {
  const tokens = markdown.parse(text, { source, output });
  assignHeadingIds(tokens);
  const teamGuide = source === "docs/team-patterns.md";
  const bodyStart = teamGuide
    ? tokens.findIndex(
        (token) =>
          token.level === 0 &&
          token.type === "heading_open" &&
          token.tag === "h2",
      )
    : 0;
  if (bodyStart < 0)
    throw new Error(
      "The team guide needs a first section after its introduction.",
    );
  const introTokens = tokens.slice(0, bodyStart);
  for (const token of introTokens) {
    if (token.tag === "blockquote") token.tag = "aside";
  }
  const units = sectionUnits(tokens.slice(bodyStart), source, output, limit);
  const chunks: Token[][] = [];
  let currentChunk: Token[] = [];

  for (const unit of units) {
    if (
      currentChunk.length > 0 &&
      renderedSize([...currentChunk, ...unit], source, output) > limit
    ) {
      chunks.push(currentChunk);
      currentChunk = [];
    }
    currentChunk.push(...unit);
  }
  if (currentChunk.length > 0) chunks.push(currentChunk);

  const pageOutputs = chunks.map((_, index) =>
    index === 0
      ? output
      : output.replace(
          /\.html$/u,
          `-${String(index + 1).padStart(2, "0")}.html`,
        ),
  );

  const anchors = chapterPageAnchors(
    [[...introTokens, ...at(chunks, 0)], ...chunks.slice(1)],
    pageOutputs,
  );
  return {
    source,
    output,
    title,
    teamGuide,
    introTokens,
    chunks,
    pageOutputs,
    anchors,
  };
}

/** Rewrites the links of a chapter to the pages they land on and renders every page of it. */
export function renderChapter(
  edition: Edition,
  chapterAnchors: Map<string, Map<string, Anchor>>,
  outputForSource: Map<string, string>,
): Page[] {
  const { source, output, title, teamGuide, introTokens, chunks, pageOutputs } =
    edition;
  rewriteChapterLinks(
    introTokens,
    source,
    output,
    chapterAnchors,
    outputForSource,
  );
  const partTitles = chunks.map((part) => {
    const heading = part.findIndex(
      (token) => token.type === "heading_open" && /^h[23]$/u.test(token.tag),
    );
    return heading >= 0 ? at(part, heading + 1).content : title;
  });
  const guideNav = teamGuide ? teamGuideNavigation(chunks, pageOutputs) : "";
  const pages: Page[] = [];

  for (const [index, part] of chunks.entries()) {
    const pageOutput = at(pageOutputs, index);
    rewriteChapterLinks(
      part,
      source,
      pageOutput,
      chapterAnchors,
      outputForSource,
    );
    labelTables(part);
    const render = (segment: Token[]) =>
      markdown.renderer.render(segment, markdown.options, {
        source,
        output: pageOutput,
      });
    const showGuideIntro = teamGuide && index === 0;
    const introduction = showGuideIntro
      ? `<div class="guide-intro">${render(introTokens)}</div>${guideNav}`
      : "";
    const content = render(part);
    const continuation =
      index === 0
        ? ""
        : `<p class="chapter-start"><a href="${path.posix.basename(output)}" data-stage-link>К началу главы: ${markdown.utils.escapeHtml(title)}</a></p>\n<h1>${markdown.utils.escapeHtml(title)} <span>· продолжение</span></h1>\n`;
    const pageLinks = pageOutputs
      .map((target, pageIndex) => {
        const partTitle = at(partTitles, pageIndex);
        const relativeTarget = path.posix.relative(
          path.posix.dirname(pageOutput),
          target,
        );
        const current = pageIndex === index ? ' aria-current="page"' : "";
        return `<li><a href="${relativeTarget}" data-stage-link${current}>${markdown.utils.escapeHtml(partTitle)}</a></li>`;
      })
      .join("\n");
    const partNavigation =
      pageOutputs.length > 1
        ? `<details class="part-navigation"><summary>Содержание главы · часть ${index + 1} из ${pageOutputs.length}</summary><nav aria-label="Части главы"><ol>\n${pageLinks}\n</ol></nav></details>\n`
        : "";
    let articleContent = continuation + content;
    if (partNavigation && !showGuideIntro) {
      const firstHeadingEnd = articleContent.indexOf("</h1>");
      articleContent =
        firstHeadingEnd < 0
          ? partNavigation + articleContent
          : `${articleContent.slice(0, firstHeadingEnd + 5)}\n${partNavigation}${articleContent.slice(firstHeadingEnd + 5)}`;
    }
    if (index + 1 < pageOutputs.length) {
      const nextPage = path.posix.basename(at(pageOutputs, index + 1));
      const nextTitle = markdown.utils.escapeHtml(at(partTitles, index + 1));
      articleContent += `<p class="chapter-continue"><span>Дальше в этой главе</span><a href="${nextPage}" data-stage-link>${nextTitle} →</a></p>`;
    }
    const navigation = chapterNavigation(source, pageOutput);
    const html = renderPage(
      title,
      pageOutput,
      articleContent,
      navigation,
      teamGuide,
      introduction,
    );

    if (Buffer.byteLength(html) > pageBytes) {
      throw new Error(
        `Generated page exceeds the 20,000-byte limit: ${pageOutput}`,
      );
    }
    pages.push({ output: pageOutput, html });
  }
  return pages;
}
