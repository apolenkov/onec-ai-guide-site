// Links to the previous and the next page: what the target belongs to, then the name of the target.
import { readingLines } from "../build-config.ts";
import { pageAt, sectionOf } from "../course-pages.ts";
import { escapeHtml, relativeTo } from "../html-text.ts";

export interface Transition {
  direction: "Назад" | "Далее";
  /** The group of the target; nothing for the contents of the course. */
  place: string;
  title: string;
  href: string;
  /** Marks for the browser code of the page. */
  marks?: string;
}

/** The label above, the name under it; the arrow never leaves the last word of the name. */
export function transitionLink(link: Transition): string {
  const [rel, arrow] = link.direction === "Назад" ? ['rel="prev" ', ""] : ["", "\u00A0→"];
  const place = link.place === "" ? "" : ` · ${escapeHtml(link.place)}`;
  const marks = link.marks === undefined ? "" : ` ${link.marks}`;
  return `<a ${rel}href="${link.href}"${marks}><span>${link.direction}${place}</span> ${escapeHtml(link.title)}${arrow}</a>`;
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

/** A link from the page `output` to a page of the course. */
export function pageLink(
  output: string,
  target: string,
  { direction }: { direction: Transition["direction"] },
): Transition {
  return {
    direction,
    place: sectionOf(target).title,
    title: pageAt(target).title,
    href: relativeTo(output, target),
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

/** The page before `output` in its line of reading. */
function linkBefore(output: string): Transition {
  const line = lineOf(output);
  const previous = line[line.indexOf(output) - 1];
  if (previous === undefined) return contentsLink(output, "Назад");
  return pageLink(output, previous, { direction: "Назад" });
}

/** The footer of a page that stands in a line of reading: its neighbors there. */
export function readingFooter(label: string, output: string): string {
  return footerNav(label, [linkBefore(output), linkAfter(output)]);
}
