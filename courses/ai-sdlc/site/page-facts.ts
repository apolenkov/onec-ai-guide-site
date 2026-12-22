// What a page says about itself: the head for search, bookmarks and links in a chat, and the last line with the
// date of the link check, the license, the source and the address for a mistake.
import { REPOSITORY_URL, SITE_URL } from "../../../scripts/lib/site.ts";
import { outputForSource } from "./build-config.ts";
import { homePage, pageAt } from "./course-pages.ts";
import { escapeHtml, relativeTo } from "./html-text.ts";

/** The day all links of the site, the external ones too, were last checked. It says nothing about the facts. */
const LINKS_CHECKED_ON = "22.12.2026";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/deed.ru";
const ICON = "icon.svg";

/** The pages that are not chapters have a longer description than the line in the list of pages. */
const descriptions: ReadonlyMap<string, string> = new Map([
  [
    homePage.output,
    "Как применять ИИ в разработке 1С: процесс, инструменты и организация команды.",
  ],
  ["journey.html", "Пример применения ИИ в разработке 1С: от требований до сопровождения."],
  [
    "practice.html",
    "Разберитесь, как применять ИИ в разработке 1С. Измените условия заказа, выберите среду команды и проследите путь задачи до выпуска.",
  ],
]);

export interface PageFacts {
  output: string;
  title: string;
  description: string;
}

/** The public address of a page; the home page is the address of the site. */
function publicUrl(output: string): string {
  return SITE_URL + (output === homePage.output ? "" : output);
}

/** The description, the address and the icon of a page; an empty description stops the build. */
export function headFacts({ output, title, description }: PageFacts): string {
  if (description.trim() === "") throw new Error(`No description for ${output}`);
  return `<meta name="description" property="og:description" content="${escapeHtml(description)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <link rel="canonical" href="${publicUrl(output)}">
  <link rel="icon" href="${relativeTo(output, ICON)}">`;
}

/** The last line of a page made from `source`. */
export function factsFooter(output: string, source: string): string {
  return `<footer class="page-facts"><span>Ссылки проверены ${LINKS_CHECKED_ON}</span>
<a rel="license" href="${LICENSE_URL}">Лицензия CC BY 4.0</a>
<a href="${REPOSITORY_URL}blob/main/courses/ai-sdlc/${source}">Исходник</a>
<a href="${REPOSITORY_URL}issues/new?title=${output}">Сообщить об ошибке</a></footer>`;
}

function sourceOf(output: string): string {
  const source = [...outputForSource].find(([, published]) => published === output)?.[0];
  if (source === undefined) throw new Error(`No source is described for ${output}`);
  return source;
}

const FACTS_MARK = /<!-- (head|facts):(\S+) -->/gu;

/** Fills the `<!-- head:practice.html -->` and `<!-- facts:practice.html -->` marks of a page kept as HTML. */
export function fillFacts(html: string): string {
  return html.replace(FACTS_MARK, (_mark, kind: string, output: string) => {
    if (kind === "facts") return factsFooter(output, sourceOf(output));
    const { title, note } = pageAt(output);
    return headFacts({ output, title, description: descriptions.get(output) ?? note });
  });
}

const HEAD_PARTS: readonly (readonly [part: string, pattern: RegExp])[] = [
  ["title", /<title>\s*[^<\s]/u],
  ["description", /<meta\s[^>]*name="description"[^>]*content="[^"\s]/u],
  ["og:description", /<meta\s[^>]*property="og:description"[^>]*content="[^"\s]/u],
  ["og:title", /<meta\s[^>]*property="og:title"[^>]*content="[^"\s]/u],
  ["canonical", /<link\s[^>]*rel="canonical"[^>]*href="[^"\s]/u],
  ["icon", /<link\s[^>]*rel="icon"[^>]*href="[^"\s]/u],
];

/** The parts of the head that a page lacks or leaves empty. */
export function headProblems(file: string, html: string): string[] {
  return HEAD_PARTS.filter(([, pattern]) => !pattern.test(html)).map(
    ([part]) => `${file}: no ${part} in the head`,
  );
}
