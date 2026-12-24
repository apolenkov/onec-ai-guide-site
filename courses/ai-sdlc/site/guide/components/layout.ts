// The frame of every page: head and menu of five items.

import { AI, HOME } from "../../build-config.ts";
import { escapeHtml, relativeTo } from "../../html-text.ts";
import { headFacts } from "../../publication/page-facts.ts";

/** The look of the site: "light" or "blue". Both are sets of variables in styles/tokens.css. */
const LOOK = "light";
const SITE_NAME = "ИИ в разработке 1С";

const menu: readonly (readonly [output: string, title: string])[] = [
  [HOME, "Стандарт"],
  [AI, "Процесс с ИИ"],
  ["infra.html", "Инфраструктура"],
  ["sources.html", "Источники"],
  ["start.html", "Новичку"],
];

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
  /** A stylesheet only this page needs. */
  style?: string;
  /** Only a former address has it: the page that has the subject now. */
  movedTo?: string;
}

/** The menu item a page belongs to: the prices are opened from the process with the AI. */
function menuItemOf(output: string): string {
  if (output.startsWith("start-")) return "start.html";
  return output === "price.html" ? AI : output;
}

function menuHtml(output: string): string {
  const items = menu.map(([target, title]) => {
    const kind = target === output ? "page" : "true";
    const current = target === menuItemOf(output) ? ` aria-current="${kind}"` : "";
    return `<li><a href="${relativeTo(output, target)}"${current}>${title}</a></li>`;
  });
  return `<header class="top"><a class="logo" href="${relativeTo(output, HOME)}">${SITE_NAME}</a>
<nav aria-label="Разделы"><ul>${items.join("")}</ul></nav></header>`;
}

export function pageHtml(page: GuidePage): string {
  const { output, heading, description, main, style, movedTo } = page;
  const styles = [
    "styles/tokens.css",
    "styles/guide.css",
    "styles/process.css",
    "styles/pictures.css",
    ...(style === undefined ? [] : [style]),
  ].map((name) => `<link rel="stylesheet" href="${relativeTo(output, name)}">`);
  const title = output === HOME ? SITE_NAME : `${heading} · ${SITE_NAME}`;
  return `<!doctype html>
<html lang="ru" data-look="${LOOK}" data-section="${output === HOME ? "standard" : "ai"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
${headFacts({ output, title: heading, description, movedTo })}
${styles.join("\n")}
</head>
<body>
<a class="skip" href="#main">К содержанию</a>
${menuHtml(output)}
<main id="main">
${main}
</main>
</body>
</html>
`;
}
