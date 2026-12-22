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
import { attrText } from "./chapter-links.ts";

/** A page of the course in the menu: `output` is the open page, `page` the menu entry it belongs to. */
export interface MenuPlace {
  output: string;
  page: string;
}

interface MenuItem {
  href: string;
  title: string;
  current?: "page" | "true";
}

function itemLink({ href, title, current }: MenuItem): string {
  const mark = current === undefined ? "" : ` aria-current="${current}"`;
  return `<a href="${href}"${mark}>${escapeHtml(title)}</a>`;
}

function sectionLink(output: string, section: CourseSection): string {
  const href = `${relativeTo(output, "index.html")}#${sectionEntryId(section)}`;
  return itemLink({ href, title: section.title });
}

function entryItem({ output, page }: MenuPlace, entry: CourseEntry): string {
  if (isSection(entry)) return `<li>${sectionLink(output, entry)}</li>`;
  const item: MenuItem = { href: relativeTo(output, entry.output), title: entry.title };
  if (entry.output !== page) return `<li>${itemLink(item)}</li>`;
  const current = entry.output === output ? "page" : "true";
  return `<li>${itemLink({ ...item, current })}</li>`;
}

/** AI-DLC is a line of its own: on its pages it stands in the menu next to the groups. */
function menuSections(open: CourseSection): readonly CourseSection[] {
  return open === aiDlc ? [...courseGroups, aiDlc] : courseGroups;
}

/** The menu: the pages of the open group under its name, and one link to the contents for every other group. */
export function courseMenu(place: MenuPlace): string {
  const open = sectionOf(place.page);
  const groups = menuSections(open).map((section) => {
    const name = `<p>${sectionLink(place.output, section)}</p>`;
    if (section !== open) return name;
    return `${name}\n<ul>${section.entries.map((entry) => entryItem(place, entry)).join("\n")}</ul>`;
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
    const inline = at(tokens, index + 1);
    const title = inline.children?.map((child) => child.content).join("") ?? inline.content;
    return [{ id, title }];
  });
}

/** The sections of every page of a text; a text with fewer than two of them shows its subsections as well. */
export function contentsOf(pages: readonly (readonly Token[])[]): TocHeading[][] {
  const sections = pages.map((tokens) => headingsOf(tokens, ["h2"]));
  return sections.flat().length >= FEW_SECTIONS
    ? sections
    : pages.map((tokens) => headingsOf(tokens, ["h2", "h3"]));
}

/** The contents of a chapter or template and the page of it that is open. */
export interface PageContents {
  label: string;
  pageOutputs: readonly string[];
  headings: readonly (readonly TocHeading[])[];
  index: number;
}

function headingLinks(headings: readonly TocHeading[], href: string): string {
  return headings.map(({ id, title }) => itemLink({ href: `${href}#${id}`, title })).join("\n");
}

function partContents({ pageOutputs, headings, index }: PageContents, part: number): string {
  const total = String(pageOutputs.length);
  const here = part === index;
  const href = relativeTo(at(pageOutputs, index), at(pageOutputs, part));
  const title = `Часть ${String(part + 1)} из ${total}${here ? ", вы здесь" : ""}`;
  const link = itemLink({ href, title, ...(here ? { current: "page" as const } : {}) });
  return `${link}\n${headingLinks(at(headings, part), here ? "" : href)}`;
}

/**
 * The contents of a page: all sections of its chapter, by part when the chapter has several pages.
 * The links stand without a list around them: on the longest page a list takes more than 400 bytes.
 */
export function pageContents(contents: PageContents): string {
  const { label, pageOutputs, headings } = contents;
  if (headings.flat().length === 0) return "";
  const list =
    pageOutputs.length === 1
      ? headingLinks(at(headings, 0), "")
      : pageOutputs.map((_, part) => partContents(contents, part)).join("\n");
  return `<nav class="page-toc" aria-label="${label}">${list}</nav>`;
}

/** The menu and the contents under one button. */
export function coursePanel(menu: string, contents = ""): string {
  const label = contents === "" ? "Меню курса" : "Меню и содержание";
  const body = [menu, contents].filter(Boolean).join("\n");
  // The button needs a landmark around it; the menu and the contents are landmarks themselves.
  return `<aside class="course-panel" aria-label="Курс"><details><summary>${label}</summary>\n${body}\n</details></aside>`;
}
