import { escapeHtml, nameHtml } from "../../html-text.ts";
import { icon, type IconName } from "./icons.ts";
import { decided } from "./speech.ts";

export interface Option {
  title: string;
  /** HTML других компонентов. */
  picture: string;
  /** Обоснование есть только у выбранного варианта. */
  chosen?: string;
}

/** Выбранный вариант обводим зелёным. */
export function options(variants: readonly Option[]): string {
  const shown = variants.map(({ title, picture, chosen }) => {
    const mark = chosen === undefined ? "" : decided(chosen);
    return `<li${chosen === undefined ? "" : ' class="chosen"'}><h3>${escapeHtml(title)}</h3>${picture}${mark}</li>`;
  });
  return `<ul class="options">${shown.join("")}</ul>`;
}

/** Метка found указывает на объект, который нашёл ИИ. */
export interface TreeNode {
  name: string;
  found?: boolean;
  children?: readonly TreeNode[];
}

function nodeHtml({ name, found = false, children = [] }: TreeNode, mark: string): string {
  const title = found
    ? `<mark>${nameHtml(name)}<span class="hidden-text">: ${mark}</span></mark>`
    : nameHtml(name);
  return `<li>${title}${children.length === 0 ? "" : nodesHtml(children, mark)}</li>`;
}

function nodesHtml(nodes: readonly TreeNode[], mark: string): string {
  return `<ul>${nodes.map((node) => nodeHtml(node, mark)).join("")}</ul>`;
}

/** Дерево повторяет представление Конфигуратора и EDT. */
export function objectTree(nodes: readonly TreeNode[], found: string): string {
  return `<div class="tree">${nodesHtml(nodes, found)}</div>`;
}

/** После каждой проверки программа экранного доступа произносит «да» или «нет». */
export function checkList(
  checks: readonly (readonly [result: "ok" | "fail", text: string])[],
): string {
  const shown = checks.map(([result, text]) => {
    const [mark, word] = result === "ok" ? (["check", "да"] as const) : (["cross", "нет"] as const);
    return `<li class="${result}">${icon(mark)}<span>${escapeHtml(text)}<span class="hidden-text">: ${word}</span></span></li>`;
  });
  return `<ul class="checks">${shown.join("")}</ul>`;
}

/** Для материалов ИИ задаём тон ai. */
export function papers(texts: readonly string[], tone: "plain" | "ai" = "plain"): string {
  const shown = texts.map((text) => `<li>${escapeHtml(text)}</li>`);
  return `<ul class="papers${tone === "ai" ? " papers-ai" : ""}">${shown.join("")}</ul>`;
}

export interface Step {
  icon: IconName;
  title: string;
  /** HTML других компонентов. */
  content: string;
}

export function steps(list: readonly Step[]): string {
  const shown = list.map(
    (step) =>
      `<li><span class="dot">${icon(step.icon)}</span><h3>${escapeHtml(step.title)}</h3><div>${step.content}</div></li>`,
  );
  return `<ol class="steps">${shown.join("")}</ol>`;
}

export function chain(buttons: readonly string[]): string {
  const shown = buttons.map((button) => `<li><span>${nameHtml(button)}</span></li>`);
  return `<ol class="chain">${shown.join("")}</ol>`;
}

export interface Source {
  /** Постоянная ссылка с других страниц — sources.html#<id>. */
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

export function source({ id, title, text, links }: Source): string {
  return `<section class="source" id="${id}"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p>${linksHtml(links)}</section>`;
}

/** У каждого источника свой якорь внутри темы. */
export function sourceGroup(id: string, title: string, list: readonly Source[]): string {
  const shown = list.map(
    (item) =>
      `<div id="${item.id}"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.text)}</p>${linksHtml(item.links)}</div>`,
  );
  return `<section class="source" id="${id}"><h2>${escapeHtml(title)}</h2><div class="source-list">${shown.join("")}</div></section>`;
}

type ToolCell = readonly [text: string, ...links: Link[]];

export interface ToolRow {
  /** Название инструмента ведёт на sources.html#<id>. */
  id: string;
  name: string;
  about?: string;
  /** По ячейке на каждый столбец после названия. */
  cells: readonly ToolCell[];
}

/** На телефоне над ячейкой показываем название столбца. */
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
