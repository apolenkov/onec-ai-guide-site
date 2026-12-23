// The pages at the former addresses of chapter parts: each section they held, linked into the chapter.
// Without JavaScript and from a disk a reader follows a link; moved-page.js takes a reader of the site there at once.
// No files, no network.

import { type FormerPart, formerParts } from "./build-config.ts";
import type { Page } from "./chapters/chapter-pages.ts";
import { pageAt, tabTitle } from "./course-pages.ts";
import { escapeHtml, relativeTo } from "./html-text.ts";
import { headFacts } from "./page-facts.ts";

/** The inner HTML of the heading with this id on the chapter page; a lost section stops the build. */
function headingIn(chapter: Page, id: string): string {
  const start = chapter.html.indexOf(` id="${id}"`);
  const heading = /^[^>]*>([\s\S]*?)<\/h[1-6]>/u.exec(
    start < 0 ? "" : chapter.html.slice(start),
  )?.[1];
  if (heading === undefined) throw new Error(`${chapter.output} has no section #${id}`);
  return heading.replace(/<[^>]+>/gu, "");
}

function movedHead({ output, chapter }: FormerPart, title: string): string {
  const description = `Раздел теперь на странице главы «${title}».`;
  const styles = ["course-look.css", "site.css"].map(
    (name) => `  <link rel="stylesheet" href="${relativeTo(output, name)}">`,
  );
  return `<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeHtml(tabTitle(title))}</title>
  ${headFacts({ output: chapter, title, description })}
${styles.join("\n")}
</head>`;
}

function movedBody(part: FormerPart, chapter: Page, title: string): string {
  const href = relativeTo(part.output, part.chapter);
  const [first] = part.ids;
  const start = first === undefined ? href : `${href}#${first}`;
  const sections = part.ids.map(
    (id) => `<li id="${id}"><a href="${href}#${id}">${headingIn(chapter, id)}</a></li>`,
  );
  return `<body class="chapter">
  <main class="reader course-shell main-article" id="main">
    <h1>Раздел переехал</h1>
    <p>Глава «${escapeHtml(title)}» теперь читается одной страницей.</p>
    <p><a href="${start}" data-moved>Открыть этот раздел в главе</a></p>
    <ul>
${sections.join("\n")}
    </ul>
  </main>
  <script src="${relativeTo(part.output, "moved-page.js")}" defer></script>
</body>`;
}

function movedPage(part: FormerPart, pages: readonly Page[]): Page {
  const chapter = pages.find(({ output }) => output === part.chapter);
  if (!chapter) throw new Error(`No chapter for the former address ${part.output}`);
  const { title } = pageAt(part.chapter);
  const head = movedHead(part, title);
  const body = movedBody(part, chapter, title);
  return {
    output: part.output,
    html: `<!doctype html>\n<html lang="ru">\n${head}\n${body}\n</html>\n`,
  };
}

/** The pages for the former addresses, built from the chapter pages. They are in no menu and no contents. */
export function movedPages(pages: readonly Page[], parts = formerParts): Page[] {
  return parts.map((part) => movedPage(part, pages));
}
