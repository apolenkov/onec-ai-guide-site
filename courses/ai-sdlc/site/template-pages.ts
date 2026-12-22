// Template and sample pages of the course: normal chapter-like pages rendered from docs/templates/*.md.

import fs from "node:fs/promises";
import path from "node:path";

import {
  chapterMapId,
  type TemplatePage,
  templatePages,
  topicHasSource,
  topics,
} from "./build-config.ts";
import { renderChapterPage } from "./chapters/chapter-layout.ts";
import { addHeadingIds, type Anchor, rewriteChapterLinks } from "./chapters/chapter-links.ts";
import { labelTables, markdown, type Page, renderTokens } from "./chapters/chapter-pages.ts";
import { markCheckLists } from "./chapters/check-lists.ts";

export interface TemplateLinks {
  chapterAnchors: Map<string, Map<string, Anchor>>;
  outputForSource: Map<string, string>;
}

function relativeTo(output: string, target: string): string {
  return path.posix.relative(path.posix.dirname(output), target);
}

function splitArticle(html: string, title: string): { hero: string; body: string } {
  const end = html.indexOf("</h1>");
  if (end < 0) return { hero: `<h1>${markdown.utils.escapeHtml(title)}</h1>`, body: html };
  const cut = end + "</h1>".length;
  return { hero: html.slice(0, cut), body: html.slice(cut) };
}

function topicTitleOf(page: TemplatePage): string {
  const topic = topics.find((group) => topicHasSource(group, page.chapter));
  if (!topic) throw new Error(`No topic is assigned to ${page.chapter}`);
  return topic.title;
}

function downloadLink(page: TemplatePage): string {
  if (page.download === undefined) return "";
  const href = path.posix.basename(page.download);
  return `<p class="template-download"><a class="course-button" href="${href}" download>Скачать шаблон в .md</a></p>\n`;
}

function templateFooter(page: TemplatePage, chapterHref: string, topic: string): string {
  const nextHref = path.posix.relative(path.posix.dirname(page.output), page.next.output);
  const nextTitle = markdown.utils.escapeHtml(page.next.title);
  const back = `<a class="course-button course-button-quiet" data-exercise-back href="${chapterHref}"><span>Назад</span> К разделу «${topic}»</a>`;
  const next = `<a class="course-button" data-exercise-next href="${nextHref}"><span>Далее</span> ${nextTitle} →</a>`;
  return `<nav class="course-footer" aria-label="Навигация по шаблону">${back}${next}</nav>`;
}

function chapterReturnHref(
  page: TemplatePage,
  chapterAnchors: Map<string, Map<string, Anchor>>,
): string {
  const anchors = chapterAnchors.get(page.chapter);
  if (!anchors) throw new Error(`No chapter anchors for ${page.chapter} in ${page.source}`);
  const anchor = anchors.get(page.section);
  if (!anchor) {
    throw new Error(`Missing chapter anchor in ${page.source}: ${page.chapter}#${page.section}`);
  }
  return `${relativeTo(page.output, anchor.output)}#${anchor.id}`;
}

function renderTemplatePage(page: TemplatePage, text: string, links: TemplateLinks): Page {
  const env = { source: page.source, output: page.output };
  const parsed = markCheckLists(addHeadingIds(markdown.parse(text, env)));
  const tokens = labelTables(rewriteChapterLinks(parsed, { ...env, ...links }));
  const split = splitArticle(renderTokens(tokens, env), page.title);
  const chapterHref = chapterReturnHref(page, links.chapterAnchors);
  const topic = markdown.utils.escapeHtml(topicTitleOf(page));
  const returnLink = `<p class="chapter-start"><a data-exercise-back href="${chapterHref}">← К разделу «${topic}»</a></p>\n`;
  const html = renderChapterPage({
    title: page.title,
    output: page.output,
    hero: split.hero,
    body: `${returnLink}${downloadLink(page)}${split.body}`,
    afterHero: "",
    footer: templateFooter(page, chapterHref, topic),
    navigation: {
      home: `${relativeTo(page.output, "index.html")}#${chapterMapId(page.chapter)}`,
      return: "",
      context: `<p>${topic}</p>`,
      place: page.kind === "template" ? "Шаблон" : "Образец",
    },
    teamGuide: false,
  });
  return { output: page.output, html };
}

/** Reads and renders the template and sample pages of the course. */
export async function renderTemplatePages(root: string, links: TemplateLinks): Promise<Page[]> {
  return Promise.all(
    templatePages.map(async (page) => {
      const text = await fs.readFile(path.join(root, page.source), "utf8");
      return renderTemplatePage(page, text, links);
    }),
  );
}
