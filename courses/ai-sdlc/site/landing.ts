// The three pages of the site that are not chapters: the home page with the contents, the stage page and the practice page.
// No files, no network.

import { type Page } from "./chapters/chapter-pages.ts";
import { courseMenu, coursePanel } from "./chapters/course-panel.ts";
import { footerNav, linkAfter, linkBefore } from "./chapters/transitions.ts";
import {
  type CourseEntry,
  courseGroups,
  type CourseSection,
  isSection,
  pageEntryId,
  sectionEntryId,
} from "./course-pages.ts";
import { escapeHtml } from "./html-text.ts";
import { routesHtml } from "./routes.ts";

/** The texts the three pages are made of. */
export interface LandingSources {
  overview: string;
  overviewFigure: string;
  atlas: string;
  practice: string;
  lessonExample: string;
  lessonChoice: string;
  lessonProject: string;
}

const pageBytes = 20_000;
/** The stage and practice pages carry code and prompts; .gitattributes marks them as built files. */
const builtPageBytes = 120_000;
const STAGE_PAGE = "journey.html";
const PRACTICE_PAGE = "practice.html";
const generatedPages: ReadonlySet<string> = new Set([STAGE_PAGE, PRACTICE_PAGE]);

/** The most bytes a page composed here may take. */
export function pageLimit(output: string): number {
  return generatedPages.has(output) ? builtPageBytes : pageBytes;
}

/** Published ids of a former group: its links open the group that has most of its pages now. */
const formerGroups: ReadonlyMap<string, string> = new Map([["map", "library-choice"]]);

function groupTitle(section: CourseSection): string {
  const title = escapeHtml(section.title);
  const former = formerGroups.get(section.id);
  return former === undefined
    ? title
    : `<span id="${former}"><span id="${former}-title">${title}</span></span>`;
}

/** Published ids of a former block of the home page: its links open the page that has its text now. */
const formerBlocks: ReadonlyMap<string, string> = new Map([["docs/tools.html", "tools"]]);

function entryHtml(entry: CourseEntry): string {
  if (isSection(entry)) return `<li>${sectionHtml(entry, "h4")}</li>`;
  const { output, title, note } = entry;
  const former = formerBlocks.get(output);
  const [item, line] =
    former === undefined ? ["", ""] : [` id="${former}"`, ` id="${former}-title"`];
  return `<li${item}><a id="${pageEntryId(output)}" href="${output}">${escapeHtml(title)}</a><span${line}>${escapeHtml(note)}</span></li>`;
}

function sectionHtml(section: CourseSection, heading: "h3" | "h4"): string {
  const id = sectionEntryId(section);
  const note = section.note === undefined ? "" : `<p>${escapeHtml(section.note)}</p>\n`;
  return `<section id="${id}" aria-labelledby="${id}-title">
<${heading} id="${id}-title">${groupTitle(section)}</${heading}>
${note}<ul>${section.entries.map(entryHtml).join("\n")}</ul>
</section>`;
}

/** Every page of the course by group, with its explanation: the contents on the home page. */
export function libraryHtml(): string {
  return courseGroups.map((group) => sectionHtml(group, "h3")).join("\n");
}

/** What a page is filled with: `parts` go in place of the `<!-- <prefix>:<name> -->` marks of the template. */
interface MarkFill {
  template: string;
  prefix: string;
  parts: [name: string, content: string][];
}

function fillMarks({ template, prefix, parts }: MarkFill): string {
  return parts.reduce((html, [name, content]) => {
    const marker = `<!-- ${prefix}:${name} -->`;
    if (!html.includes(marker)) throw new Error(`Missing landing placeholder: ${marker}`);
    return html.replace(marker, () => content.trim());
  }, template);
}

const PREFORMATTED = /(<pre[\s\S]*?<\/pre>)/u;

/** The text without indentation, empty lines and line breaks at the edges of a tag, a paragraph or an item. */
function compact(html: string): string {
  return html
    .replace(/^[ \t]+/gmu, "")
    .replace(/\n+(?=[>\n]|<\/(?:p|li)>)/gu, "")
    .replace(/(<(?:p|li)(?: [^>]*)?>)\n/gu, "$1");
}

/** These pages are published as built, and every byte counts. */
function withoutIndent(html: string): string {
  return html
    .split(PREFORMATTED)
    .map((piece) => (piece.startsWith("<pre") ? piece : compact(piece)))
    .join("");
}

/** The menu and the footer of a page that stands in the reading order but is not a chapter. */
function navigationParts(output: string): [name: string, content: string][] {
  const links = [linkBefore(output, output, new Map()), linkAfter(output)];
  return [
    ["menu", coursePanel(courseMenu({ output, page: output }))],
    ["footer", footerNav("Навигация по курсу", links)],
  ];
}

function composePractice(sources: LandingSources): string {
  return fillMarks({
    template: sources.practice,
    prefix: "lesson",
    parts: [
      ["example", sources.lessonExample],
      ["choice", sources.lessonChoice],
      ["project", sources.lessonProject],
      ...navigationParts(PRACTICE_PAGE),
    ],
  });
}

/** The groups of the contents for old links to the stage page that named a group. */
function groupLink(section: CourseSection): string {
  const id = sectionEntryId(section);
  return `<a id="${id}" href="index.html#${id}"><span id="${id}-title">${groupTitle(section)}</span></a>`;
}

function composeAtlas(sources: LandingSources): string {
  return fillMarks({
    template: sources.atlas,
    prefix: "atlas",
    parts: [["chapters", courseGroups.map(groupLink).join("\n")], ...navigationParts(STAGE_PAGE)],
  });
}

function composeOverview(sources: LandingSources): string {
  return fillMarks({
    template: sources.overview,
    prefix: "overview",
    parts: [
      ["figure", sources.overviewFigure],
      ["routes", routesHtml()],
      ["chapters", libraryHtml()],
    ],
  });
}

/** The home page, the stage page and the practice page. */
export function composeLanding(sources: LandingSources): Page[] {
  const pages: Page[] = [
    { output: "index.html", html: withoutIndent(composeOverview(sources)) },
    { output: STAGE_PAGE, html: withoutIndent(composeAtlas(sources)) },
    { output: PRACTICE_PAGE, html: withoutIndent(composePractice(sources)) },
  ];
  const oversized = pages.find(({ output, html }) => Buffer.byteLength(html) > pageLimit(output));
  if (oversized) {
    const limit = pageLimit(oversized.output).toLocaleString("en-US");
    throw new Error(`Page exceeds ${limit} bytes: ${oversized.output}`);
  }
  return pages;
}
