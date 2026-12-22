// Full chapter page: head, top bar with the chapter place, menu and contents, hero card, body card and scripts.
import { homePage, tabTitle } from "../course-pages.ts";
import { escapeHtml, relativeTo } from "../html-text.ts";

/** The links of a chapter page to its place in the contents and to the place it was opened from. */
export interface ChapterPageNavigation {
  home: string;
  return: string;
  context: string;
  place: string;
}

export interface ChapterPageParts {
  title: string;
  output: string;
  hero: string;
  body: string;
  afterHero: string;
  footer: string;
  navigation: ChapterPageNavigation;
  /** The course menu and the contents of the page. */
  panel: string;
  teamGuide: boolean;
}

function renderHead({ title, output, teamGuide }: ChapterPageParts): string {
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
  <meta name="color-scheme" content="light">
  <title>${escapeHtml(tabTitle(title))}</title>
${styles.join("\n")}
</head>
`;
}

function renderTopBar(navigation: ChapterPageNavigation): string {
  return `  <nav class="course-topbar" aria-label="Навигация курса">
    <a class="course-back" href="${navigation.home}" data-course-map>← Оглавление</a>
    <span class="course-name">${homePage.title}</span>
    <span class="course-step">${navigation.place}</span>
    ${navigation.return}
  </nav>`;
}

function renderMain({ hero, body, afterHero, footer, navigation }: ChapterPageParts): string {
  return `  <main class="reader course-shell" id="main">
    <header class="chapter-hero course-hero">
      <div class="chapter-context">${navigation.context}</div>
      ${hero}
    </header>
    ${afterHero}
    <article class="main-article course-card">
${body}
    </article>
    ${footer}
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
