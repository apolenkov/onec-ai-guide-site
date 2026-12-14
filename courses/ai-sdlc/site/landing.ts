// The three pages of the site that are not chapters: the landing page, the journey map and the practice page.
// Old fragments of the landing page keep working through named links. No files, no network.

import { chapterOf, topics } from "./build-config.ts";
import { markdown, type Page } from "./chapter-pages.ts";
import { at } from "./checked.ts";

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

function escapeRegExp(pattern: string): string {
  return pattern.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

/** Ids of a page, in the order they appear. */
export function bookmarkIds(html: string): string[] {
  return Array.from(html.matchAll(/\bid="([^"]+)"/gu), (match) => at(match, 1));
}

// The link an old fragment falls back to when JavaScript is off, and the ids that lead there.
const fallbackLinks: [url: string, ids: string[]][] = [
  [
    "journey.html#stages",
    [
      "atlas-title",
      "stages",
      "stages-title",
      "phase-understand",
      "phase-change",
      "phase-release",
      "reading-position",
    ],
  ],
  ["journey.html#library", ["library", "library-title"]],
  [
    "practice.html#downloads",
    [
      "downloads",
      "downloads-title",
      "materials",
      "materials-title",
      "files",
      "decision-files-title",
      "process-files-title",
      "slides-title",
    ],
  ],
  [
    "practice.html#experience",
    [
      "main",
      "home",
      "page-title",
      "guide-steps",
      "experience",
      "experience-title",
      "cases",
      "cases-title",
      "order-demo-title",
      "practice-title",
    ],
  ],
  [
    "practice.html#choice",
    ["choice", "choice-title", "recommendation", "recommendation-title"],
  ],
  [
    "practice.html#workflow",
    [
      "workflow",
      "workflow-title",
      "process",
      "process-title",
      "example",
      "example-title",
    ],
  ],
];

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

/** Adds an invisible named link after every link old bookmarks fall back to, so an old fragment lands even without JavaScript. */
export function addBookmarks(
  home: string,
  atlas: string,
  practice: string,
): string {
  const claimed = new Set(bookmarkIds(home));
  const fallbackForId = new Map(
    fallbackLinks.flatMap(([url, ids]) =>
      ids.map((id): [string, string] => [id, url]),
    ),
  );
  const destinations: [id: string, url: string][] = [
    ...bookmarkIds(atlas)
      .filter((id) => !id.startsWith("library-") || id === "library-title")
      .map((id): [string, string] => [id, `journey.html#${id}`]),
    ...bookmarkIds(practice).map((id): [string, string] => [
      id,
      `practice.html#${id}`,
    ]),
    ["practice-title", "practice.html#page-title"],
    ["pilot", "docs/pilot.html"],
  ];
  const aliases = new Map<string, string[]>();
  for (const [id, url] of destinations) {
    if (claimed.has(id)) continue;
    claimed.add(id);
    const fallback = fallbackForId.get(id) ?? url;
    const markers = aliases.get(fallback) ?? [];
    markers.push(
      `<span id="${id}" data-bookmark="${url}" aria-hidden="true"></span>`,
    );
    aliases.set(fallback, markers);
  }
  let html = home;
  for (const [href, markers] of aliases) {
    const link = new RegExp(
      `<a\\b[^>]* href="${escapeRegExp(href)}"[^>]*>`,
      "u",
    );
    if (!link.test(html))
      throw new Error(`No named link for old bookmarks to ${href}`);
    html = html.replace(link, (openingTag) => openingTag + markers.join(""));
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
  const landing = addBookmarks(home, sources.atlas, practice).replace(
    "</body>",
    '<script src="legacy.js" defer></script></body>',
  );
  const pages: Page[] = [
    { output: "index.html", html: landing },
    { output: "journey.html", html: journey },
    { output: "practice.html", html: practice },
  ];
  for (const { output, html } of pages) {
    if (Buffer.byteLength(html) > pageBytes)
      throw new Error(`Page exceeds 20,000 bytes: ${output}`);
  }
  return pages;
}
