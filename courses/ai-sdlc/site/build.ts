#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import MarkdownIt, { type Token } from "markdown-it";
import { chapters, copiedFiles, topics } from "./build-config.ts";
import { chapterParts, readChapter } from "./chapter-source.ts";
import {
  assignHeadingIds,
  chapterPageAnchors,
  rewriteChapterLinks,
} from "./chapter-links.ts";
import type { Anchor } from "./chapter-links.ts";
import { fillData } from "../slides/data-tokens.ts";

// Documents (docs/), decks (slides/) and the site (site/) live in one subject folder.
const subjectRoot = path.resolve(import.meta.dirname, "..");
const inputFor = (source: string) => path.join(subjectRoot, source);
const outputRoot = process.argv[2];

if (!outputRoot) {
  console.error(
    "Usage: node courses/ai-sdlc/site/build.ts <empty-output-directory>",
  );
  process.exit(2);
}

const absoluteOutput = path.resolve(outputRoot);

const outputForSource = new Map<string, string>([
  ...chapters.map(([source, output]): [string, string] => [source, output]),
  ...copiedFiles.map(([source, output]): [string, string] => [source, output]),
  ["site/atlas.html", "journey.html"],
]);
const pageLimit = 12_000;
const compactTables = new Set(["доступ-и-цены", "сторонний-прогон-prism"]);

const markdown = new MarkdownIt({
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
) => {
  const token = tokens[index];
  return `<div${renderer.renderAttrs(token)}><table>\n`;
};
markdown.renderer.rules.table_close = () => "</table></div>\n";

async function ensureEmptyOutput() {
  await fs.mkdir(absoluteOutput, { recursive: true });
  const entries = await fs.readdir(absoluteOutput);
  if (entries.length !== 0) {
    throw new Error(`Output directory must be empty: ${absoluteOutput}`);
  }
}

function escapeRegExp(pattern: string) {
  return pattern.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function chapterNavigation(source: string, output: string, title: string) {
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
                source: topic.sources[topicIndex - 1],
                direction: "Предыдущая глава",
              }
            : null,
          topicIndex < topic.sources.length - 1
            ? {
                source: topic.sources[topicIndex + 1],
                direction: "Следующая глава",
              }
            : null,
        ]
          .filter((link) => link !== null)
          .map(({ source: neighborSource, direction }) => {
            const [, target, neighborTitle] = chapters.find(
              ([candidate]) => candidate === neighborSource,
            )!;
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

function renderPage(
  title: string,
  output: string,
  content: string,
  navigation: ReturnType<typeof chapterNavigation>,
  teamGuide: boolean,
  introduction: string,
) {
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

function renderedSize(tokens: Token[], source: string, output: string) {
  return Buffer.byteLength(
    markdown.renderer.render(tokens, markdown.options, { source, output }),
  );
}

function scopeTableHeaders(tokens: Token[], tableIndex: number) {
  for (
    let index = tableIndex + 1;
    tokens[index].type !== "table_close";
    index++
  ) {
    const token = tokens[index];
    if (token.type === "th_open") token.attrSet("scope", "col");
    if (token.type === "td_open" && tokens[index - 1].type === "tr_open") {
      token.tag = "th";
      token.attrSet("scope", "row");
      // Markdown-it emits exactly one inline token between the cell tags.
      tokens[index + 2].tag = "th";
    }
  }
}

function labelTables(tokens: Token[]) {
  let heading;
  for (const [index, token] of tokens.entries()) {
    if (token.type === "heading_open")
      heading = token.attrGet("id") as string | null;
    if (token.type !== "table_open") continue;
    token.attrSet(
      "class",
      compactTables.has(heading!) ? "table-wrap compact-table" : "table-wrap",
    );
    if (!heading) continue;
    token.attrSet("role", "region");
    token.attrSet("aria-labelledby", heading);
    token.attrSet("tabindex", "0");
    if (heading === "доступ-и-цены") scopeTableHeaders(tokens, index);
  }
}

function splitAtHeading(tokens: Token[], level: number) {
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

function sectionUnits(tokens: Token[], source: string, output: string) {
  const sections = splitAtHeading(tokens, 2);

  return sections.flatMap((section) => {
    if (renderedSize(section, source, output) <= pageLimit) return [section];

    const subsections = splitAtHeading(section, 3);
    if (
      subsections.length < 2 ||
      subsections.some((part) => renderedSize(part, source, output) > pageLimit)
    ) {
      throw new Error(
        `A section in ${source} is too large to publish as one unit.`,
      );
    }
    return subsections;
  });
}

function teamGuideNavigation(chunks: Token[][], pageOutputs: string[]) {
  const destinations = [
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
          chunk[position + 1].content === heading,
      );
      if (target) {
        const href = `${path.posix.basename(pageOutputs[index])}#${target.attrGet("id")}`;
        return `<a href="${href}" data-stage-link>${label}</a>`;
      }
    }
    throw new Error(`Missing team guide heading: ${heading}`);
  });
  return `<nav class="guide-topics" aria-label="Разделы руководства">${links.join("")}</nav>`;
}

await ensureEmptyOutput();

const editions = [];
const chapterAnchors = new Map<string, Map<string, Anchor>>();
for (const [source, output, title] of chapters) {
  const sourceText = await readChapter(subjectRoot, source);
  const tokens = markdown.parse(sourceText, { source, output });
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
  const units = sectionUnits(tokens.slice(bodyStart), source, output);
  const chunks: Token[][] = [];
  let currentChunk: Token[] = [];

  for (const unit of units) {
    if (
      currentChunk.length > 0 &&
      renderedSize([...currentChunk, ...unit], source, output) > pageLimit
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
    [[...introTokens, ...chunks[0]], ...chunks.slice(1)],
    pageOutputs,
  );
  chapterAnchors.set(source, anchors);
  for (const part of await chapterParts(subjectRoot, source))
    chapterAnchors.set(part, anchors);
  editions.push({
    source,
    output,
    title,
    teamGuide,
    introTokens,
    chunks,
    pageOutputs,
  });
}

for (const {
  source,
  output,
  title,
  teamGuide,
  introTokens,
  chunks,
  pageOutputs,
} of editions) {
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
    return heading >= 0 ? part[heading + 1].content : title;
  });
  const guideNav = teamGuide ? teamGuideNavigation(chunks, pageOutputs) : "";

  for (let index = 0; index < chunks.length; index += 1) {
    const pageOutput = pageOutputs[index];

    const part = chunks[index];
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
        const partTitle = partTitles[pageIndex];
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
      const nextPage = path.posix.basename(pageOutputs[index + 1]);
      const nextTitle = markdown.utils.escapeHtml(partTitles[index + 1]);
      articleContent += `<p class="chapter-continue"><span>Дальше в этой главе</span><a href="${nextPage}" data-stage-link>${nextTitle} →</a></p>`;
    }
    const navigation = chapterNavigation(source, pageOutput, title);
    const page = renderPage(
      title,
      pageOutput,
      articleContent,
      navigation,
      teamGuide,
      introduction,
    );

    if (Buffer.byteLength(page) > 19_500) {
      throw new Error(
        `Generated page exceeds the 20,000-byte limit: ${pageOutput}`,
      );
    }

    const outputPath = path.join(absoluteOutput, pageOutput);
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, page);
  }
}

for (const [source, output] of copiedFiles) {
  const inputPath = inputFor(source);
  const outputPath = path.join(absoluteOutput, output);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  // Copied pages carry numbers from data/ as {{file.key}} marks; other files are copied as they are.
  if (source.endsWith(".html"))
    await fs.writeFile(
      outputPath,
      fillData(await fs.readFile(inputPath, "utf8")),
    );
  else await fs.copyFile(inputPath, outputPath);
}

let practice = await fs.readFile(
  path.join(subjectRoot, "site/practice.html"),
  "utf8",
);
for (const part of ["example", "choice", "project"]) {
  const marker = `<!-- lesson:${part} -->`;
  if (!practice.includes(marker))
    throw new Error(`Missing landing placeholder: ${marker}`);
  const content = await fs.readFile(
    path.join(subjectRoot, `site/lesson-${part}.html`),
    "utf8",
  );
  practice = practice.replace(marker, () => content.trim());
}
const library = topics
  .map(({ id, title, sources }) => {
    const chapterLinks = sources.map((source) => {
      const [, output, label] = chapters.find(
        ([candidate]) => candidate === source,
      )!;
      return `<li><a href="${output}">${markdown.utils.escapeHtml(label)}</a></li>`;
    });
    return `<section id="library-${id}" aria-labelledby="library-${id}-title">
        <h3 id="library-${id}-title">${markdown.utils.escapeHtml(title)}</h3>
        <ul>${chapterLinks.join("")}</ul>
      </section>`;
  })
  .join("\n      ");
const atlas = await fs.readFile(
  path.join(subjectRoot, "site/atlas.html"),
  "utf8",
);
const journey = atlas.replace("<!-- atlas:chapters -->", () => library);
const overview = await fs.readFile(
  path.join(subjectRoot, "site/overview.html"),
  "utf8",
);
let home = overview;
for (const part of ["figure", "work"]) {
  const marker = `<!-- overview:${part} -->`;
  if (!home.includes(marker))
    throw new Error(`Missing overview placeholder: ${part}`);
  const content = await fs.readFile(
    path.join(subjectRoot, `site/overview-${part}.html`),
    "utf8",
  );
  home = home.replace(marker, () => content.trim());
}

// An old fragment lands on a named link even in a browser without JavaScript.
const bookmarkIds = (html: string) =>
  Array.from(html.matchAll(/\bid="([^"]+)"/gu), (match) => match[1]);
const claimed = new Set(bookmarkIds(home));
const fallbackLinks: [url: string, ids: string[]][] = [
  [
    "journey.html#stages",
    [
      "atlas-title",
      "stages",
      "stages-title",
      "phase-understand",
      "phase-change",
      "phase-release",
      "reading-position",
    ],
  ],
  ["journey.html#library", ["library", "library-title"]],
  [
    "practice.html#downloads",
    [
      "downloads",
      "downloads-title",
      "materials",
      "materials-title",
      "files",
      "decision-files-title",
      "process-files-title",
      "slides-title",
    ],
  ],
  [
    "practice.html#experience",
    [
      "main",
      "home",
      "page-title",
      "guide-steps",
      "experience",
      "experience-title",
      "cases",
      "cases-title",
      "order-demo-title",
      "practice-title",
    ],
  ],
  [
    "practice.html#choice",
    ["choice", "choice-title", "recommendation", "recommendation-title"],
  ],
  [
    "practice.html#workflow",
    [
      "workflow",
      "workflow-title",
      "process",
      "process-title",
      "example",
      "example-title",
    ],
  ],
];
const fallbackForId = new Map(
  fallbackLinks.flatMap(([url, ids]) =>
    ids.map((id): [string, string] => [id, url]),
  ),
);
const destinations = [
  ...bookmarkIds(atlas)
    .filter((id) => !id.startsWith("library-") || id === "library-title")
    .map((id) => [id, `journey.html#${id}`]),
  ...bookmarkIds(practice).map((id) => [id, `practice.html#${id}`]),
  ["practice-title", "practice.html#page-title"],
  ["pilot", "docs/pilot.html"],
];
const aliases = new Map<string, string[]>();
for (const [id, url] of destinations) {
  if (claimed.has(id)) continue;
  claimed.add(id);
  const fallback = fallbackForId.get(id) ?? url;
  const markers = aliases.get(fallback) ?? [];
  markers.push(
    `<span id="${id}" data-bookmark="${url}" aria-hidden="true"></span>`,
  );
  aliases.set(fallback, markers);
}
for (const [href, markers] of aliases) {
  const link = new RegExp(`<a\\b[^>]* href="${escapeRegExp(href)}"[^>]*>`, "u");
  if (!link.test(home))
    throw new Error(`No named link for old bookmarks to ${href}`);
  home = home.replace(link, (openingTag) => openingTag + markers.join(""));
}
const landing = home.replace(
  "</body>",
  '<script src="legacy.js" defer></script></body>',
);
for (const [filename, html] of [
  ["index.html", landing],
  ["journey.html", journey],
  ["practice.html", practice],
]) {
  if (Buffer.byteLength(html) > 20_000)
    throw new Error(`Page exceeds 20,000 bytes: ${filename}`);
  await fs.writeFile(path.join(absoluteOutput, filename), html);
}

console.log(`Built public site in ${absoluteOutput}`);
