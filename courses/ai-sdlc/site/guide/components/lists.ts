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

/** Variants side by side; the chosen one has a green frame. */
export function options(variants: readonly Option[]): string {
  const shown = variants.map(({ title, picture, chosen }) => {
    const mark = chosen === undefined ? "" : decided(chosen);
    return `<li${chosen === undefined ? "" : ' class="chosen"'}><h2>${escapeHtml(title)}</h2>${picture}${mark}</li>`;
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

function nodeHtml({ name, typescript, found = false, children = [] }: TreeNode): string {
  const title = found
    ? `<mark>${nameHtml(name)}<span class="hidden-text">: нашел ИИ</span></mark>`
    : nameHtml(name);
  const twin = typescript === undefined ? "" : ` <small>= ${escapeHtml(typescript)}</small>`;
  return `<li>${title}${twin}${children.length === 0 ? "" : nodesHtml(children)}</li>`;
}

function nodesHtml(nodes: readonly TreeNode[]): string {
  return `<ul>${nodes.map(nodeHtml).join("")}</ul>`;
}

/** The tree of a configuration as the Designer and EDT show it; `ai` frames what the AI found. */
export function objectTree(nodes: readonly TreeNode[], { ai = false } = {}): string {
  return `<div class="${ai ? "tree tree-ai" : "tree"}">${nodesHtml(nodes)}</div>`;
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

export interface Route {
  /** Who goes this way, HTML. */
  who: string;
  /** Numbers of the steps; `ai` is where the AI works, `unchecked` is a step nobody has run. */
  stops: readonly { step: number; ai?: true; unchecked?: true }[];
  note?: string;
}

/** Ways through the steps of one page, one line for each reader. */
export function routes(list: readonly Route[]): string {
  const shown = list.map(({ who, stops, note }) => {
    const line = stops.map(({ step, ai, unchecked }) => {
      const kind = [ai && "route-ai", unchecked && "route-unchecked"].filter(Boolean).join(" ");
      return `<li${kind === "" ? "" : ` class="${kind}"`}><a href="#step-${String(step)}"><span class="hidden-text">шаг </span>${String(step)}</a></li>`;
    });
    const end = note === undefined ? "" : `<span class="route-note">${escapeHtml(note)}</span>`;
    return `<li><b>${who}</b><ol>${line.join("")}</ol>${end}</li>`;
  });
  return `<ul class="routes">${shown.join("")}</ul>`;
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
  return `<section class="source" id="${id}"><h2>${escapeHtml(title)}</h2>${shown.join("")}</section>`;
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
export function toolTable(columns: readonly string[], rows: readonly ToolRow[]): string {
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
  return `<table class="tools" aria-label="Инструменты ИИ"><thead><tr>${head.join("")}</tr></thead><tbody>${body.join("")}</tbody></table>`;
}
