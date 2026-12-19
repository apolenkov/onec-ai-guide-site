// Full chapter page: head, header with the chapter place, hero card, body card and scripts.
import path from "node:path";

import MarkdownIt from "markdown-it";

const markdown = new MarkdownIt();

interface ChapterPageNavigation {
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
  teamGuide: boolean;
}

function renderHead({ title, output, teamGuide }: ChapterPageParts): string {
  const stylesheet = path.posix.relative(path.posix.dirname(output), "site.css");
  const shared = path.posix.relative(path.posix.dirname(output), "course-look.css");
  const teamStyles = teamGuide ? '\n  <link rel="stylesheet" href="../team-reader.css">' : "";
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${markdown.utils.escapeHtml(title)} · ИИ в разработке 1С</title>
  <link rel="stylesheet" href="${shared}">
  <link rel="stylesheet" href="${stylesheet}">${teamStyles}
</head>
`;
}

function renderHeader(navigation: ChapterPageNavigation): string {
  return `  <header class="course-topbar" aria-label="Навигация курса">
    <a class="course-back chapter-return-link" href="${navigation.home}" data-course-map>← Карта курса</a>
    <span class="course-name">ИИ в разработке 1С</span>
    <span class="course-step">${navigation.place}</span>
    ${navigation.return}
  </header>`;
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
  const returnScript = path.posix.relative(path.posix.dirname(parts.output), "chapter-return.js");
  const scrollScript = path.posix.relative(path.posix.dirname(parts.output), "code-scroll.js");
  return `<body class="chapter${parts.teamGuide ? " team-reader" : ""}">
  <a class="skip-link" href="#main">К содержанию</a>
${renderHeader(parts.navigation)}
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
