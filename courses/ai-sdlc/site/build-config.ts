// Здесь перечислены страницы, копируемые файлы и исключения из сборки.

import { EXAMPLE_URL } from "../../../scripts/lib/site.ts";
import { recorded } from "../../../scripts/recorded-addresses.ts";

export const HOME = "index.html";
export const AI = "ai.html";

/** Страницы руководства из guide/guide-pages.ts. */
export const guideOutputs: readonly string[] = [
  HOME,
  AI,
  "faq.html",
  "start.html",
  "start-windows.html",
  "start-debian.html",
  "infra.html",
  "price.html",
  "sources.html",
];

/** Эти страницы поддерживаем вручную. */
export const keptFiles: readonly string[] = ["404.html"];

/** Старый адрес и якоря, которые нужно сохранить. */
export interface FormerPage {
  output: string;
  ids: readonly string[];
}

/** Сохранённые адреса читателей из scripts/recorded-addresses.ts обрабатывает moved-pages.ts. */
export const formerPages: readonly FormerPage[] = Object.entries(recorded.pages)
  .filter(([output]) => !guideOutputs.includes(output) && !keptFiles.includes(output))
  .map(([output, ids]) => ({ output, ids: ids.filter((id) => id !== "main") }));

export const copiedFiles: readonly (readonly [source: string, output: string])[] = [
  ["icon.svg", "icon.svg"],
  ["guide/styles/tokens.css", "styles/tokens.css"],
  ["guide/styles/guide.css", "styles/guide.css"],
  ["guide/styles/process.css", "styles/process.css"],
  ["guide/styles/pictures.css", "styles/pictures.css"],
  ["guide/styles/sections.css", "styles/sections.css"],
  ["guide/styles/start.css", "styles/start.css"],
  ["guide/styles/faq.css", "styles/faq.css"],
  ["browser/moved-page.browser.ts", "moved-page.js"],
  ["browser/menu.browser.ts", "menu.js"],
  ["browser/page-controls.browser.ts", "page-controls.js"],
];

/** На эти папки репозитория можно ссылаться с сайта. */
export const linkedFolders: readonly string[] = ["examples/", "openspec/"];

/** Куда ведёт старый адрес курса и что сообщить читателю. */
export interface CourseMove {
  output: string;
  /** Только EXAMPLE_URL может вести за пределы сайта. */
  to: string;
  name: string;
  description: string;
}

const SLIDES = "courses/onec-learning/slides";
const ON_GITHUB = "Пример на GitHub";
const TUTORIAL = `${EXAMPLE_URL}/blob/main/docs/tutorial.md`;
const AI_DOCUMENT = `${EXAMPLE_URL}/blob/main/docs/ai.md`;
const PHONE = "Пример «Телефон» на GitHub";
/** Общий текст для ссылок на сам пример. */
const IN_EXAMPLE = "Теперь об этом пример на GitHub: он сделан по тому же стандарту.";
/** Текст для ссылки на отдельный документ примера. */
const inDocument = (file: string): string =>
  `Теперь об этом ${file} в примере на GitHub: он сделан по тому же стандарту.`;

const courseMove = (page: string, place: Omit<CourseMove, "output">): CourseMove => ({
  output: `${SLIDES}/${page}.html`,
  ...place,
});

/** По каждому старому адресу оставляем страницу со ссылкой на пример. */
export const courseMoves: readonly CourseMove[] = [
  courseMove("index", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("setup", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("lab", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("audit", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("primer", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("phone", { to: TUTORIAL, name: PHONE, description: inDocument("tutorial.md") }),
  courseMove("phone-checks", { to: TUTORIAL, name: PHONE, description: inDocument("tutorial.md") }),
  courseMove("phone-ai", {
    to: AI_DOCUMENT,
    name: "Пример «Телефон» с ИИ на GitHub",
    description: inDocument("ai.md"),
  }),
];

/** Сборка переносит в корень только файлы этих типов. */
export const publishedExtensions: readonly string[] = [".html", ".css", ".js", ".svg"];

/** Проверка сборки и локальный просмотр используют один список файлов. */
export const publishedFiles: ReadonlySet<string> = new Set([
  ...guideOutputs,
  ...keptFiles,
  ...copiedFiles.map(([, output]) => output),
  ...formerPages.map(({ output }) => output),
  ...courseMoves.map(({ output }) => output),
]);
