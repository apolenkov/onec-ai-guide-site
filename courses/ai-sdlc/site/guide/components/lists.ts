// Pictures made of lists: variants to choose from, the tree of a configuration, checks, requests, steps and sources.

import { escapeHtml } from "../../html-text.ts";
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

/** An object of the configuration; `found` marks the place the AI or the developer points at. */
export interface TreeNode {
  name: string;
  found?: boolean;
  children?: readonly TreeNode[];
}

function nodeHtml({ name, found = false, children = [] }: TreeNode): string {
  const title = found ? `<mark>${escapeHtml(name)}</mark>` : escapeHtml(name);
  return `<li>${title}${children.length === 0 ? "" : nodesHtml(children)}</li>`;
}

function nodesHtml(nodes: readonly TreeNode[]): string {
  return `<ul>${nodes.map(nodeHtml).join("")}</ul>`;
}

/** The tree of a configuration as the Designer and EDT show it. */
export function objectTree(nodes: readonly TreeNode[]): string {
  return `<div class="tree">${nodesHtml(nodes)}</div>`;
}

/** Checks with their outcome, passed or failed. */
export function checkList(
  checks: readonly (readonly [result: "ok" | "fail", text: string])[],
): string {
  const shown = checks.map(([result, text]) => {
    const [mark, word] =
      result === "ok" ? (["check", "прошла"] as const) : (["cross", "упала"] as const);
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

/** Steps one under another on a line, for the page of installation. */
export function steps(list: readonly Step[]): string {
  const shown = list.map(
    (step) =>
      `<li><span class="dot">${icon(step.icon)}</span><h2>${escapeHtml(step.title)}</h2><div>${step.content}</div></li>`,
  );
  return `<ol class="steps">${shown.join("")}</ol>`;
}

export interface Source {
  /** The place other pages link to: sources.html#<id>. */
  id: string;
  title: string;
  text: string;
  links: readonly (readonly [text: string, href: string])[];
  /** The day the source was opened: "23.12.2026". */
  checked: string;
}

/** One source: what it says, its links and the day it was checked. */
export function source({ id, title, text, links, checked }: Source): string {
  const shown = links.map(([name, href]) => `<a href="${href}">${escapeHtml(name)}</a>`);
  return `<section class="source" id="${id}"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p><p class="source-links">${shown.join(" ")}<span>Проверено ${checked}</span></p></section>`;
}
