// Footer of a chapter page: back and next links in the reading order.
import path from "node:path";

import MarkdownIt from "markdown-it";

import { at } from "../checked.ts";

const markdown = new MarkdownIt();

interface PageNeighbor {
  output: string;
  target: string;
  direction: "Назад" | "Далее";
  title: string;
}

interface ChapterFooterInput {
  pageOutputs: readonly string[];
  titles: readonly string[];
  index: number;
  output: string;
  back: string;
  next: string;
}

function pageNeighborLink({ output, target, direction, title }: PageNeighbor): string {
  const style = direction === "Назад" ? "course-button course-button-quiet" : "course-button";
  const arrow = direction === "Назад" ? "" : " →";
  const href = path.posix.relative(path.posix.dirname(output), target);
  return `<a class="${style}" href="${href}" data-stage-link><span>${direction}</span> ${markdown.utils.escapeHtml(title)}${arrow}</a>`;
}

/** The footer of one chapter page: the previous and the next page or chapter. */
export function chapterFooter({
  pageOutputs,
  titles,
  index,
  output,
  back,
  next,
}: ChapterFooterInput): string {
  const previousPage = index > 0 ? at(pageOutputs, index - 1) : undefined;
  const nextPage = index + 1 < pageOutputs.length ? at(pageOutputs, index + 1) : undefined;
  const backLink =
    previousPage === undefined
      ? back
      : pageNeighborLink({
          output,
          target: previousPage,
          direction: "Назад",
          title: at(titles, index - 1),
        });
  const nextLink =
    nextPage === undefined
      ? next
      : pageNeighborLink({
          output,
          target: nextPage,
          direction: "Далее",
          title: at(titles, index + 1),
        });
  return `<nav class="course-footer" aria-label="Навигация по главе">${backLink}${nextLink}</nav>`;
}
