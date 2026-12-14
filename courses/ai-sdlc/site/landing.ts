// The three pages of the site that are not chapters: the landing page, the journey map and the practice page.
// No files, no network.

import { chapterOf, topics } from "./build-config.ts";
import { markdown, type Page } from "./chapter-pages.ts";

/** The texts the three pages are made of. */
export interface LandingSources {
  overview: string;
  overviewFigure: string;
  overviewWork: string;
  atlas: string;
  practice: string;
  lessonExample: string;
  lessonChoice: string;
  lessonProject: string;
}

const pageBytes = 20_000;

/** The library of chapters by topic, inserted into the journey map. */
export function libraryHtml(): string {
  return topics
    .map(({ id, title, sources }) => {
      const chapterLinks = sources.map((source) => {
        const [, output, label] = chapterOf(source);
        return `<li><a href="${output}">${markdown.utils.escapeHtml(label)}</a></li>`;
      });
      return `<section id="library-${id}" aria-labelledby="library-${id}-title">
        <h3 id="library-${id}-title">${markdown.utils.escapeHtml(title)}</h3>
        <ul>${chapterLinks.join("")}</ul>
      </section>`;
    })
    .join("\n      ");
}

/** Puts `parts` in place of their `<!-- <prefix>:<name> -->` marks; `missing` words the error for an absent mark. */
function fillMarks(
  template: string,
  prefix: string,
  parts: [name: string, content: string][],
  missing: (name: string, marker: string) => string,
): string {
  let html = template;
  for (const [name, content] of parts) {
    const marker = `<!-- ${prefix}:${name} -->`;
    if (!html.includes(marker)) throw new Error(missing(name, marker));
    html = html.replace(marker, () => content.trim());
  }
  return html;
}

/** The landing page, the journey map and the practice page. */
export function composeLanding(sources: LandingSources): Page[] {
  const practice = fillMarks(
    sources.practice,
    "lesson",
    [
      ["example", sources.lessonExample],
      ["choice", sources.lessonChoice],
      ["project", sources.lessonProject],
    ],
    (_name, marker) => `Missing landing placeholder: ${marker}`,
  );
  const journey = sources.atlas.replace("<!-- atlas:chapters -->", () =>
    libraryHtml(),
  );
  const home = fillMarks(
    sources.overview,
    "overview",
    [
      ["figure", sources.overviewFigure],
      ["work", sources.overviewWork],
    ],
    (name) => `Missing overview placeholder: ${name}`,
  );
  const pages: Page[] = [
    { output: "index.html", html: home },
    { output: "journey.html", html: journey },
    { output: "practice.html", html: practice },
  ];
  for (const { output, html } of pages) {
    if (Buffer.byteLength(html) > pageBytes)
      throw new Error(`Page exceeds 20,000 bytes: ${output}`);
  }
  return pages;
}
