// Full chapter page: head, top bar with the chapter place, menu and contents, hero card, body card and scripts.
import { homePage, tabTitle } from "../course-pages.ts";
import { escapeHtml, relativeTo } from "../html-text.ts";
import { factsFooter, headFacts } from "../page-facts.ts";

/** The place of a chapter page: the link to the contents, its type and its number in the group. */
export interface ChapterPageNavigation {
  home: string;
  context: string;
  place: string;
}

export interface ChapterPageParts {
  /** The name of the page in the tab: a part of a chapter adds its number. */
  title: string;
  /** One line for search and for a link in a chat. */
  description: string;
  output: string;
  /** The Markdown file the page is made from. */
  source: string;
  hero: string;
  body: string;
  afterHero: string;
  footer: string;
  navigation: ChapterPageNavigation;
  /** The course menu and the contents of the page. */
  panel: string;
  teamGuide: boolean;
}

function renderHead({ title, description, output, teamGuide }: ChapterPageParts): string {
  const names = [
    "course-look.css",
    "site.css",
    ...(teamGuide ? ["team-reader.css"] : []),
    "course-menu.css",
  ];
  const styles = names.map(
    (name) => `  <link rel="stylesheet" href="${relativeTo(output, name)}">`,
  );
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(tabTitle(title))}</title>
  ${headFacts({ output, title, description })}
${styles.join("\n")}
</head>
`;
}

function renderTopBar(navigation: ChapterPageNavigation): string {
  return `  <nav class="course-topbar" aria-label="Навигация курса">
    <a class="course-back" href="${navigation.home}" data-course-map>← Оглавление</a>
    <a class="course-name" href="${navigation.home.replace(/#.*$/u, "")}">${homePage.title}</a>
    <span class="course-step">${navigation.place}</span>
  </nav>`;
}

function renderMain(parts: ChapterPageParts): string {
  const { hero, body, afterHero, footer, navigation, output, source } = parts;
  // The text stands right in <main>: one more level of indentation costs a long page 600 bytes.
  return `  <main class="reader course-shell main-article" id="main">
    <header class="chapter-hero course-hero">
      <p class="chapter-context">${navigation.context}</p>
      ${hero}
    </header>
    ${afterHero}
${body}
    ${footer}
    ${factsFooter(output, source)}
  </main>`;
}

function renderBody(parts: ChapterPageParts): string {
  const returnScript = relativeTo(parts.output, "chapter-return.js");
  const scrollScript = relativeTo(parts.output, "code-scroll.js");
  return `<body class="chapter${parts.teamGuide ? " team-reader" : ""}">
  <a class="skip-link" href="#main">К содержанию</a>
${renderTopBar(parts.navigation)}
${parts.panel}
${renderMain(parts)}
  <script src="${scrollScript}" defer></script>
  <script src="${returnScript}" defer></script>
</body>
</html>
`;
}

/** Renders one chapter page from its prepared parts. */
export function renderChapterPage(parts: ChapterPageParts): string {
  return renderHead(parts) + renderBody(parts);
}
