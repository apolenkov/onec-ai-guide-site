// The frame of every page: head, menu of six items and the line of seven stages.

import { AI, HOME } from "../../build-config.ts";
import { escapeHtml, relativeTo } from "../../html-text.ts";
import { headFacts } from "../../publication/page-facts.ts";
import { stageAfter, stageBefore, type StageId, stageOutput, stages } from "../stages.ts";
import { icon } from "./icons.ts";

/** The look of the site: "light" or "blue". Both are sets of variables in styles/tokens.css. */
const LOOK = "light";
const SITE_NAME = "ИИ в разработке 1С";

const menu: readonly (readonly [output: string, title: string])[] = [
  [HOME, "Стандарт"],
  [AI, "Процесс с ИИ"],
  ["team.html", "Команде"],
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

/** The menu item a page belongs to: the stages are parts of the process with the AI. */
function menuItemOf(output: string): string {
  if (output.startsWith("start-")) return "start.html";
  if (output === "adp.html") return "infra.html";
  return output.startsWith("process/") || output === "price.html" ? AI : output;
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

/** The names of the stages beside this one, for a screen where the line of stages has only icons. */
function neighborsHtml(current: StageId): string {
  const before = stageBefore(current);
  const after = stageAfter(current);
  const linkTo = (id: StageId): string => relativeTo(stageOutput(current), stageOutput(id));
  return [
    before &&
      `<a class="back" rel="prev" href="${linkTo(before.id)}">${icon("left")}${before.title}</a>`,
    after &&
      `<a class="back" rel="next" href="${linkTo(after.id)}">${after.title}${icon("right")}</a>`,
  ]
    .filter(Boolean)
    .join("");
}

/** The seven stages on one line; on a phone the names are read aloud and the icons stay. */
export function rail(current: StageId): string {
  const output = stageOutput(current);
  const items = stages.map(({ id, title, icon: name }) => {
    const mark = id === current ? ' aria-current="page"' : "";
    return `<li><a href="${relativeTo(output, stageOutput(id))}"${mark}><span class="dot">${icon(name)}</span><span class="rail-name">${title}</span></a></li>`;
  });
  return `<nav class="rail" aria-label="Этапы"><a class="back" href="${relativeTo(output, AI)}">${icon("left")}Весь процесс</a>
<ol>${items.join("")}</ol>
<p class="neighbors">${neighborsHtml(current)}</p></nav>`;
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
