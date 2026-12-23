// The course menu and the contents of a page: one block of plain HTML that a button opens on a narrow screen.
import type { Token } from "markdown-it";

import { at } from "../checked.ts";
import {
  aiDlc,
  type CourseEntry,
  courseGroups,
  type CourseSection,
  isSection,
  sectionEntryId,
  sectionOf,
} from "../course-pages.ts";
import { escapeHtml, relativeTo } from "../html-text.ts";
import { attrText, headingText } from "./chapter-links.ts";

interface MenuItem {
  href: string;
  title: string;
  current?: "page";
}

function itemLink({ href, title, current }: MenuItem): string {
  const mark = current === undefined ? "" : ` aria-current="${current}"`;
  return `<a href="${href}"${mark}>${escapeHtml(title)}</a>`;
}

function sectionLink(output: string, section: CourseSection): string {
  const href = `${relativeTo(output, "index.html")}#${sectionEntryId(section)}`;
  return itemLink({ href, title: section.title });
}

function entryItem(output: string, entry: CourseEntry): string {
  if (isSection(entry)) return `<li>${sectionLink(output, entry)}</li>`;
  const item: MenuItem = { href: relativeTo(output, entry.output), title: entry.title };
  if (entry.output !== output) return `<li>${itemLink(item)}</li>`;
  return `<li>${itemLink({ ...item, current: "page" })}</li>`;
}

/** AI-DLC is a line of its own: on its pages it stands in the menu next to the groups. */
function menuSections(open: CourseSection): readonly CourseSection[] {
  return open === aiDlc ? [...courseGroups, aiDlc] : courseGroups;
}

/** The menu: the pages of the open group under its name, and one link to the contents for every other group. */
export function courseMenu(output: string): string {
  const open = sectionOf(output);
  const groups = menuSections(open).map((section) => {
    const name = `<p>${sectionLink(output, section)}</p>`;
    if (section !== open) return name;
    return `${name}\n<ul>${section.entries.map((entry) => entryItem(output, entry)).join("\n")}</ul>`;
  });
  return `<nav class="course-menu" aria-label="Меню курса">${groups.join("\n")}</nav>`;
}

export interface TocHeading {
  id: string;
  title: string;
}

/** Fewer sections than this do not show what a page is about. */
const FEW_SECTIONS = 2;

function headingsOf(tokens: readonly Token[], tags: readonly string[]): TocHeading[] {
  return tokens.flatMap((token, index) => {
    const id = attrText(token, "id");
    if (token.type !== "heading_open" || !tags.includes(token.tag) || id === null) return [];
    return [{ id, title: headingText(at(tokens, index + 1)) }];
  });
}

/** The sections of a text; a text with fewer than two of them shows its subsections as well. */
export function contentsOf(tokens: readonly Token[]): TocHeading[] {
  const sections = headingsOf(tokens, ["h2"]);
  return sections.length >= FEW_SECTIONS ? sections : headingsOf(tokens, ["h2", "h3"]);
}

/**
 * The contents of a page: all its sections. The links stand without a list around them:
 * on the longest page a list takes more than 400 bytes.
 */
export function pageContents(label: string, headings: readonly TocHeading[]): string {
  if (headings.length === 0) return "";
  const links = headings.map(({ id, title }) => itemLink({ href: `#${id}`, title })).join("\n");
  return `<nav class="page-toc" aria-label="${label}">${links}</nav>`;
}

/** The menu and the contents under one button. */
export function coursePanel(menu: string, contents = ""): string {
  const label = contents === "" ? "Меню курса" : "Меню и содержание";
  const body = [menu, contents].filter(Boolean).join("\n");
  // The button needs a landmark around it; the menu and the contents are landmarks themselves.
  return `<aside class="course-panel" aria-label="Курс"><details><summary>${label}</summary>\n${body}\n</details></aside>`;
}
