// Links to the previous and the next page: what the target belongs to, then the name of the target.
import { chapters, readingLines } from "../build-config.ts";
import { at } from "../checked.ts";
import { pageAt, sectionOf } from "../course-pages.ts";
import { escapeHtml, relativeTo } from "../html-text.ts";

export interface Transition {
  direction: "Назад" | "Далее";
  /** The group or the chapter of the target; nothing for the contents of the course. */
  place: string;
  title: string;
  href: string;
  /** Marks for the browser code of the page. */
  marks?: string;
}

/** The label above, the name under it; the arrow never leaves the last word of the name. */
export function transitionLink(link: Transition): string {
  const quiet = link.direction === "Назад" ? " course-button-quiet" : "";
  const arrow = link.direction === "Назад" ? "" : "\u00A0→";
  const place = link.place === "" ? "" : ` · ${escapeHtml(link.place)}`;
  const marks = link.marks === undefined ? "" : ` ${link.marks}`;
  return `<a class="course-button${quiet}" href="${link.href}"${marks}><span>${link.direction}${place}</span> ${escapeHtml(link.title)}${arrow}</a>`;
}

export function footerNav(label: string, links: readonly Transition[]): string {
  return `<nav class="course-footer" aria-label="${label}">${links.map(transitionLink).join("")}</nav>`;
}

function contentsLink(output: string, direction: Transition["direction"]): Transition {
  return {
    direction,
    place: direction === "Далее" ? "весь курс" : "",
    title: "Оглавление",
    href: `${relativeTo(output, "index.html")}#library`,
    ...(direction === "Далее" ? { marks: "data-next-step" } : {}),
  };
}

const chapterOutputs = new Set(chapters.map(([, output]) => output));

/** A link from the page `output` to a page of the course; `landing` is the part of the target it opens. */
export function pageLink(
  output: string,
  target: string,
  { direction, landing = target }: { direction: Transition["direction"]; landing?: string },
): Transition {
  return {
    direction,
    place: sectionOf(target).title,
    title: pageAt(target).title,
    href: relativeTo(output, landing),
    ...(chapterOutputs.has(target) ? { marks: "data-stage-link" } : {}),
  };
}

function lineOf(output: string): readonly string[] {
  const line = readingLines.find((outputs) => outputs.includes(output));
  if (!line) throw new Error(`No reading order is assigned to ${output}`);
  return line;
}

/** The page after `target` in its line of reading, linked from `output`. */
export function linkAfter(output: string, target = output): Transition {
  const line = lineOf(target);
  const next = line[line.indexOf(target) + 1];
  return next === undefined
    ? contentsLink(output, "Далее")
    : pageLink(output, next, { direction: "Далее" });
}

/** The page before `target`; a chapter of several pages opens at its last one. */
export function linkBefore(
  output: string,
  target: string,
  lastPages: ReadonlyMap<string, string>,
): Transition {
  const line = lineOf(target);
  const previous = line[line.indexOf(target) - 1];
  if (previous === undefined) return contentsLink(output, "Назад");
  const landing = lastPages.get(previous) ?? previous;
  return pageLink(output, previous, { direction: "Назад", landing });
}

/** The pages of one chapter: their addresses and the theme each of them starts with. */
export interface ChapterParts {
  title: string;
  pageOutputs: readonly string[];
  themes: readonly string[];
}

function partLink(parts: ChapterParts, index: number, direction: Transition["direction"]) {
  const { title, pageOutputs, themes } = parts;
  const from = at(pageOutputs, direction === "Назад" ? index + 1 : index - 1);
  return {
    direction,
    place: `${title}, часть ${String(index + 1)}`,
    title: at(themes, index),
    href: relativeTo(from, at(pageOutputs, index)),
    marks: "data-stage-link",
  };
}

/** The footer of page `index` of a chapter: its neighbors in the chapter, then in the line of reading. */
export function chapterFooter(
  parts: ChapterParts,
  index: number,
  lastPages: ReadonlyMap<string, string>,
): string {
  const { pageOutputs } = parts;
  const first = at(pageOutputs, 0);
  const output = at(pageOutputs, index);
  return footerNav("Навигация по главе", [
    index > 0 ? partLink(parts, index - 1, "Назад") : linkBefore(output, first, lastPages),
    index + 1 < pageOutputs.length ? partLink(parts, index + 1, "Далее") : linkAfter(output, first),
  ]);
}
