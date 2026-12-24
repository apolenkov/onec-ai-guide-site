// Pictures made of lists: variants to choose from, the tree of a configuration, checks, requests, steps and sources.

import { escapeHtml, nameHtml } from "../../html-text.ts";
import { icon, type IconName } from "./icons.ts";
import { decided } from "./speech.ts";

export interface Option {
  title: string;
  /** HTML of other components. */
  picture: string;
  /** The words of the decision; only the chosen variant has them. */
  chosen?: string;
}

/** Variants side by side; the chosen one has a green frame. Under a heading of a part they are subheadings. */
export function options(variants: readonly Option[], { inPart = false } = {}): string {
  const tag = inPart ? "h3" : "h2";
  const shown = variants.map(({ title, picture, chosen }) => {
    const mark = chosen === undefined ? "" : decided(chosen);
    return `<li${chosen === undefined ? "" : ' class="chosen"'}><${tag}>${escapeHtml(title)}</${tag}>${picture}${mark}</li>`;
  });
  return `<ul class="options">${shown.join("")}</ul>`;
}

/** Words of 1C: what each means and its twin for a TypeScript developer. */
export function terms(
  list: readonly (readonly [word: string, meaning: string, typescript: string])[],
): string {
  const shown = list.map(
    ([word, meaning, typescript]) =>
      `<div><dt>${escapeHtml(word)}</dt><dd>${escapeHtml(meaning)} <small>= ${escapeHtml(typescript)}</small></dd></div>`,
  );
  return `<dl class="terms">${shown.join("")}</dl>`;
}

/** An object of the configuration; `found` marks the place the AI points at. */
export interface TreeNode {
  name: string;
  /** The same thing in the words of a TypeScript developer. */
  typescript?: string;
  found?: boolean;
  children?: readonly TreeNode[];
}

function nodeHtml(
  { name, typescript, found = false, children = [] }: TreeNode,
  mark: string,
): string {
  const title = found
    ? `<mark>${nameHtml(name)}<span class="hidden-text">: ${mark}</span></mark>`
    : nameHtml(name);
  const twin = typescript === undefined ? "" : ` <small>= ${escapeHtml(typescript)}</small>`;
  return `<li>${title}${twin}${children.length === 0 ? "" : nodesHtml(children, mark)}</li>`;
}

function nodesHtml(nodes: readonly TreeNode[], mark: string): string {
  return `<ul>${nodes.map((node) => nodeHtml(node, mark)).join("")}</ul>`;
}

/** The tree of a configuration as the Designer and EDT show it; `ai` frames what the AI found, `found` is what
 * a screen reader hears after a marked place. */
export function objectTree(
  nodes: readonly TreeNode[],
  { ai = false, found = "нашел ИИ" } = {},
): string {
  return `<div class="${ai ? "tree tree-ai" : "tree"}">${nodesHtml(nodes, found)}</div>`;
}

/** Checks with their outcome; a screen reader hears "yes" or "no" after each. */
export function checkList(
  checks: readonly (readonly [result: "ok" | "fail", text: string])[],
): string {
  const shown = checks.map(([result, text]) => {
    const [mark, word] = result === "ok" ? (["check", "да"] as const) : (["cross", "нет"] as const);
    return `<li class="${result}">${icon(mark)}<span>${escapeHtml(text)}<span class="hidden-text">: ${word}</span></span></li>`;
  });
  return `<ul class="checks">${shown.join("")}</ul>`;
}

/** Short papers in a pile: requests, notes of a version. `tone` "ai" is for what the AI made of them. */
export function papers(texts: readonly string[], tone: "plain" | "ai" = "plain"): string {
  const shown = texts.map((text) => `<li>${escapeHtml(text)}</li>`);
  return `<ul class="papers${tone === "ai" ? " papers-ai" : ""}">${shown.join("")}</ul>`;
}

export interface Step {
  icon: IconName;
  title: string;
  /** HTML of other components. */
  content: string;
}

/** Steps one under another on a line; under a heading of a part they are subheadings. */
export function steps(list: readonly Step[], { inPart = false } = {}): string {
  const tag = inPart ? "h3" : "h2";
  const shown = list.map(
    (step) =>
      `<li><span class="dot">${icon(step.icon)}</span><${tag}>${escapeHtml(step.title)}</${tag}><div>${step.content}</div></li>`,
  );
  return `<ol class="steps">${shown.join("")}</ol>`;
}

/** Buttons to press one after another, as a line of pictures of them. */
export function chain(buttons: readonly string[]): string {
  const shown = buttons.map((button) => `<li><span>${nameHtml(button)}</span></li>`);
  return `<ol class="chain">${shown.join("")}</ol>`;
}

export interface Source {
  /** The place other pages link to: sources.html#<id>. */
  id: string;
  title: string;
  text: string;
  links: readonly Link[];
}

type Link = readonly [text: string, href: string];

function linksHtml(links: readonly Link[]): string {
  const shown = links.map(([name, href]) => `<a href="${href}">${escapeHtml(name)}</a>`);
  return shown.length === 0 ? "" : `<p class="source-links">${shown.join(" ")}</p>`;
}

/** One source: what it says and its links. */
export function source({ id, title, text, links }: Source): string {
  return `<section class="source" id="${id}"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p>${linksHtml(links)}</section>`;
}

/** Sources of one subject under one heading, each with a place of its own. */
export function sourceGroup(id: string, title: string, list: readonly Source[]): string {
  const shown = list.map(
    (item) =>
      `<div id="${item.id}"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.text)}</p>${linksHtml(item.links)}</div>`,
  );
  return `<section class="source" id="${id}"><h2>${escapeHtml(title)}</h2><div class="source-list">${shown.join("")}</div></section>`;
}

/** What a cell of the table says and where it is written. */
type ToolCell = readonly [text: string, ...links: Link[]];

export interface ToolRow {
  /** The place the names of the tool lead to: sources.html#<id>. */
  id: string;
  name: string;
  /** What the tool is, in a few words. */
  about?: string;
  /** One cell for each column after the name. */
  cells: readonly ToolCell[];
}

/** The AI tools in a table; on a phone each cell stands under the name of its column. */
export function toolTable(
  columns: readonly string[],
  rows: readonly ToolRow[],
  label = "Инструменты ИИ",
): string {
  const [first = "", ...others] = columns;
  const head = [first, ...others].map((name) => `<th scope="col">${escapeHtml(name)}</th>`);
  const body = rows.map(({ id, name, about, cells }) => {
    const what = about === undefined ? "" : `<small>${escapeHtml(about)}</small>`;
    const shown = cells.map(
      ([text, ...links], index) =>
        `<td data-label="${escapeHtml(others[index] ?? "")}"><p>${escapeHtml(text)}</p>${linksHtml(links)}</td>`,
    );
    return `<tr id="${id}"><th scope="row">${escapeHtml(name)}${what}</th>${shown.join("")}</tr>`;
  });
  return `<table class="tools" aria-label="${escapeHtml(label)}"><thead><tr>${head.join("")}</tr></thead><tbody>${body.join("")}</tbody></table>`;
}
