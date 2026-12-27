import { AI, HOME } from "../../build-config.ts";
import { escapeHtml, relativeTo } from "../../html-text.ts";
import { headFacts } from "../../publication/page-facts.ts";
import { icon } from "./icons.ts";

/** Обе темы заданы переменными в styles/tokens.css. */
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

/** Сколько последних пунктов перенести в «Ещё». */
const EXTRA = 2;

/** Путь от корня сайта и содержимое страницы. */
export interface Page {
  output: string;
  html: string;
}

export interface GuidePage {
  output: string;
  /** Заголовок страницы и название вкладки. */
  heading: string;
  description: string;
  /** Содержимое <main> вместе с заголовком. */
  main: string;
  /** Под ссылку назад всегда оставляем 44 пикселя. */
  back?: string;
  style?: string;
  /** Только для старого адреса. Указывает, куда переехал материал. */
  movedTo?: string;
}

/** Страницы установки для разных систем относятся к одному пункту меню. */
function menuItemOf(output: string): string {
  return output.startsWith("start-") ? "start.html" : output;
}

function menuHtml(output: string): string {
  const items = menu.map(([target, title]) => {
    const kind = target === output ? "page" : "true";
    const current = target === menuItemOf(output) ? ` aria-current="${kind}"` : "";
    return `<li><a href="${relativeTo(output, target)}"${current}>${title}</a></li>`;
  });
  // Без скрипта последние пункты дублируются в «Ещё», а в строке их скрывают стили.
  const extra = items.slice(items.length - EXTRA);
  return `<header class="top"><a class="logo" href="${relativeTo(output, HOME)}">${SITE_NAME}</a>
<nav class="menu" aria-label="Основное меню">
<details class="fold fold-menu"><summary class="menu-button">${icon("menu")}<span class="hidden-text">Меню</span></summary>
<ul class="menu-list">${items.join("")}</ul></details>
<details class="fold fold-more"><summary class="more-button">Еще</summary>
<ul class="menu-extra">${extra.join("")}</ul></details>
</nav></header>`;
}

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
