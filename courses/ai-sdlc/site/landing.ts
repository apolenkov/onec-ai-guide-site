// The three pages of the site that are not chapters: the landing page, the journey map and the practice page.
// No files, no network.

import { chapterMapId, chapterOf, optionalTrack, topics } from "./build-config.ts";
import { markdown, type Page } from "./chapters/chapter-pages.ts";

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

/** The library of chapters by topic and the optional track, inserted into the course map on the home page. */
export function libraryHtml(): string {
  const mandatory = topics.map(({ id, title, sources }) => {
    const chapterLinks = sources.map((source) => {
      const [, output, label] = chapterOf(source);
      return `<li><a id="${chapterMapId(source)}" href="${output}">${markdown.utils.escapeHtml(label)}</a></li>`;
    });
    return `<section id="library-${id}" aria-labelledby="library-${id}-title">
        <h3 id="library-${id}-title">${markdown.utils.escapeHtml(title)}</h3>
        <ul>${chapterLinks.join("")}</ul>
      </section>`;
  });
  const optionalLinks = optionalTrack.sources.map((source) => {
    const [, output, label] = chapterOf(source);
    return `<li><a id="${chapterMapId(source)}" href="${output}">${markdown.utils.escapeHtml(label)}</a></li>`;
  });
  const optional = `<section id="library-${optionalTrack.id}" aria-labelledby="library-${optionalTrack.id}-title">
        <h3 id="library-${optionalTrack.id}-title">${markdown.utils.escapeHtml(optionalTrack.title)}</h3>
        <p>${markdown.utils.escapeHtml(optionalTrack.note)}</p>
        <ul>${optionalLinks.join("")}</ul>
      </section>`;
  return [...mandatory, optional].join("\n      ");
}

/** What a page is filled with: `parts` go in place of the `<!-- <prefix>:<name> -->` marks of the template. */
interface MarkFill {
  template: string;
  prefix: string;
  parts: [name: string, content: string][];
  /** The words of the error for an absent mark. */
  missing: (name: string, marker: string) => string;
}

function fillMarks({ template, prefix, parts, missing }: MarkFill): string {
  return parts.reduce((html, [name, content]) => {
    const marker = `<!-- ${prefix}:${name} -->`;
    if (!html.includes(marker)) throw new Error(missing(name, marker));
    return html.replace(marker, () => content.trim());
  }, template);
}

const missingLanding = (_name: string, marker: string): string =>
  `Missing landing placeholder: ${marker}`;

function composePractice(sources: LandingSources): string {
  return fillMarks({
    template: sources.practice,
    prefix: "lesson",
    parts: [
      ["example", sources.lessonExample],
      ["choice", sources.lessonChoice],
      ["project", sources.lessonProject],
    ],
    missing: missingLanding,
  });
}

function composeAtlas(sources: LandingSources): string {
  const shortcuts = topics.map(
    ({ id, title }) =>
      `<a id="library-${id}" href="index.html#library-${id}"><span id="library-${id}-title">${markdown.utils.escapeHtml(title)}</span></a>`,
  );
  return fillMarks({
    template: sources.atlas,
    prefix: "atlas",
    parts: [["chapters", shortcuts.join("\n      ")]],
    missing: missingLanding,
  });
}

function composeOverview(sources: LandingSources): string {
  return fillMarks({
    template: sources.overview,
    prefix: "overview",
    parts: [
      ["figure", sources.overviewFigure],
      ["work", sources.overviewWork],
      ["chapters", libraryHtml()],
    ],
    missing: (name) => `Missing overview placeholder: ${name}`,
  });
}

/** The landing page, the journey map and the practice page. */
export function composeLanding(sources: LandingSources): Page[] {
  const practice = composePractice(sources);
  const journey = composeAtlas(sources);
  const home = composeOverview(sources);
  const pages: Page[] = [
    { output: "index.html", html: home },
    { output: "journey.html", html: journey },
    { output: "practice.html", html: practice },
  ];
  const oversized = pages.find(({ html }) => Buffer.byteLength(html) > pageBytes);
  if (oversized) throw new Error(`Page exceeds 20,000 bytes: ${oversized.output}`);
  return pages;
}
