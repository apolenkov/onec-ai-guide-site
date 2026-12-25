// The frame of every page: the bar of the menu, its seven items and the place of the back link.

import { AI, HOME } from "../../build-config.ts";
import { escapeHtml, relativeTo } from "../../html-text.ts";
import { headFacts } from "../../publication/page-facts.ts";
import { icon } from "./icons.ts";

/** The look of the site: "light" or "blue". Both are sets of variables in styles/tokens.css. */
const LOOK = "light";
const SITE_NAME = "ИИ в разработке 1С";

const menu: readonly (readonly [output: string, title: string])[] = [
  [HOME, "Стандарт"],
  [AI, "Процесс с ИИ"],
  ["faq.html", "Вопросы"],
  ["price.html", "Цены"],
  ["infra.html", "Инфраструктура"],
  ["sources.html", "Источники"],
  ["start.html", "Новичку"],
];

/** How many of the last items stand under the more button when a row cannot hold all of them. */
const EXTRA = 2;

/** A built page: its path from the root of the site and its text. */
export interface Page {
  output: string;
  html: string;
}

export interface GuidePage {
  output: string;
  /** The heading of the page and the name of its tab. */
  heading: string;
  description: string;
  /** Everything in <main>, the heading too. */
  main: string;
  /** The link one goes back by; its place of 44 px stands on every page, this link or none. */
  back?: string;
  /** A stylesheet only this page needs. */
  style?: string;
  /** Only a former address has it: the page that has the subject now. */
  movedTo?: string;
}

/** The menu item a page belongs to: the systems of a newcomer are parts of one page. */
function menuItemOf(output: string): string {
  return output.startsWith("start-") ? "start.html" : output;
}

function menuHtml(output: string): string {
  const items = menu.map(([target, title]) => {
    const kind = target === output ? "page" : "true";
    const current = target === menuItemOf(output) ? ` aria-current="${kind}"` : "";
    return `<li><a href="${relativeTo(output, target)}"${current}>${title}</a></li>`;
  });
  // The more button repeats the last items: the row hides them there, its list shows them here.
  // The copies keep the mark of the current page: a reader without scripts sees it at a narrow
  // width too, and the script throws these copies away before it moves the names themselves.
  const extra = items.slice(items.length - EXTRA);
  return `<header class="top"><a class="logo" href="${relativeTo(output, HOME)}">${SITE_NAME}</a>
<nav class="menu" aria-label="Основное меню">
<details class="fold fold-menu"><summary class="menu-button">${icon("menu")}<span class="hidden-text">Меню</span></summary>
<ul class="menu-list">${items.join("")}</ul></details>
<details class="fold fold-more"><summary class="more-button">Еще</summary>
<ul class="menu-extra">${extra.join("")}</ul></details>
</nav></header>`;
}

/** The <head> of a page: its title, what search engines keep about it, its stylesheets. */
function headHtml(page: GuidePage): string {
  const { output, heading, description, style, movedTo } = page;
  const title = output === HOME ? SITE_NAME : `${heading} · ${SITE_NAME}`;
  const styles = [
    "styles/tokens.css",
    "styles/guide.css",
    "styles/process.css",
    "styles/pictures.css",
    ...(style === undefined ? [] : [style]),
  ].map((name) => `<link rel="stylesheet" href="${relativeTo(output, name)}">`);
  return `<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
${headFacts({ output, title: heading, description, movedTo })}
${styles.join("\n")}
</head>`;
}

export function pageHtml(page: GuidePage): string {
  return `<!doctype html>
<html lang="ru" data-look="${LOOK}" data-section="${page.output === HOME ? "standard" : "ai"}">
${headHtml(page)}
<body>
<a class="skip" href="#main">К содержанию</a>
${menuHtml(page.output)}
<main id="main">
<div class="back-line">${page.back ?? ""}</div>
${page.main}
</main>
<script src="${relativeTo(page.output, "menu.js")}" defer></script>
</body>
</html>
`;
}
