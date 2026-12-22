// Template and sample pages of the course: normal chapter-like pages rendered from docs/templates/*.md.

import fs from "node:fs/promises";
import path from "node:path";

import type { Token } from "markdown-it";

import { chapterOf, type TemplatePage, templatePages } from "./build-config.ts";
import { renderChapterPage } from "./chapters/chapter-layout.ts";
import { addHeadingIds, type Anchor, rewriteChapterLinks } from "./chapters/chapter-links.ts";
import {
  chapterNavigation,
  checkTitle,
  labelTables,
  markdown,
  type Page,
  renderTokens,
} from "./chapters/chapter-pages.ts";
import { markCheckLists } from "./chapters/check-lists.ts";
import { contentsOf, courseMenu, coursePanel, pageContents } from "./chapters/course-panel.ts";
import { footerNav, linkAfter, pageLink, type Transition } from "./chapters/transitions.ts";
import { pageAt } from "./course-pages.ts";
import { escapeHtml, relativeTo } from "./html-text.ts";

export interface TemplateLinks {
  chapterAnchors: Map<string, Map<string, Anchor>>;
  outputForSource: Map<string, string>;
}

function splitArticle(html: string): { hero: string; body: string } {
  const cut = html.indexOf("</h1>") + "</h1>".length;
  return { hero: html.slice(0, cut), body: html.slice(cut) };
}

/** The name of the chapter that assigns the task. */
function chapterTitle(page: TemplatePage): string {
  const [, , title] = chapterOf(page.chapter);
  return title;
}

function downloadLink(page: TemplatePage): string {
  if (page.download === undefined) return "";
  const href = path.posix.basename(page.download);
  return `<p class="template-download"><a class="course-button" href="${href}" download>Скачать шаблон в .md</a></p>\n`;
}

/** Marks a link back to the exercise; the browser code names the part of the chapter with the title in it. */
function exerciseBack(page: TemplatePage): string {
  return `data-exercise-back="${escapeHtml(chapterTitle(page))}"`;
}

/** A template leads to its sample, a sample to the page after the chapter of its exercise. */
function nextStep(page: TemplatePage): Transition {
  if (page.kind === "example") return linkAfter(page.output, chapterOf(page.chapter)[1]);
  const sample = page.output.replace(/\.html$/u, "-example.html");
  return {
    ...pageLink(page.output, pageAt(sample).output, { direction: "Далее" }),
    place: "образец",
  };
}

function templateFooter(page: TemplatePage, chapterHref: string): string {
  const back: Transition = {
    direction: "Назад",
    place: "задание в главе",
    title: chapterTitle(page),
    href: chapterHref,
    marks: exerciseBack(page),
  };
  return footerNav("Навигация по шаблону", [
    back,
    { ...nextStep(page), marks: "data-exercise-next" },
  ]);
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

function returnLink(page: TemplatePage, chapterHref: string): string {
  return `<p class="chapter-start"><a ${exerciseBack(page)} href="${chapterHref}">← К заданию в главе «${escapeHtml(chapterTitle(page))}»</a></p>\n`;
}

function templatePanel({ output }: TemplatePage, tokens: Token[]): string {
  const contents = {
    label: "Содержание страницы",
    pageOutputs: [output],
    headings: contentsOf([tokens]),
    index: 0,
  };
  return coursePanel(courseMenu({ output, page: output }), pageContents(contents));
}

function renderTemplatePage(page: TemplatePage, text: string, links: TemplateLinks): Page {
  const env = { source: page.source, output: page.output };
  const headed = markCheckLists(addHeadingIds(markdown.parse(text, env)));
  checkTitle(page.source, headed, page.title);
  const tokens = labelTables(rewriteChapterLinks(headed, { ...env, ...links }));
  const split = splitArticle(renderTokens(tokens, env));
  const chapterHref = chapterReturnHref(page, links.chapterAnchors);
  const html = renderChapterPage({
    title: page.title,
    description: pageAt(page.output).note,
    output: page.output,
    source: page.source,
    hero: split.hero,
    body: `${returnLink(page, chapterHref)}${downloadLink(page)}${split.body}`,
    afterHero: "",
    footer: templateFooter(page, chapterHref),
    navigation: {
      ...chapterNavigation(page.output, page.output),
      place: page.kind === "template" ? "Шаблон" : "Образец",
    },
    panel: templatePanel(page, headed),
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
