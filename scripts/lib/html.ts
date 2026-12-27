// Разбираем HTML через parse5 по правилам браузера.
import type { DefaultTreeAdapterMap } from "parse5";
import { parse, parseFragment } from "parse5";

export type HtmlNode = DefaultTreeAdapterMap["node"];
export type HtmlElement = DefaultTreeAdapterMap["element"];
type HtmlChildNode = DefaultTreeAdapterMap["childNode"];

// При scriptingEnabled: false содержимое <noscript> разбирается как разметка.
const OPTIONS = { sourceCodeLocationInfo: true, scriptingEnabled: false };

function children(node: HtmlNode): readonly HtmlChildNode[] {
  return "childNodes" in node ? node.childNodes : [];
}

function isElement(node: HtmlNode): node is HtmlElement {
  return "tagName" in node && typeof node.tagName === "string";
}

export function parseDocument(source: string): DefaultTreeAdapterMap["document"] {
  return parse(source, OPTIONS);
}

/** Для HTML внутри Markdown, например <img src>. */
export function parseHtmlFragment(source: string): DefaultTreeAdapterMap["documentFragment"] {
  return parseFragment(source, OPTIONS);
}

function isText(node: HtmlChildNode): node is DefaultTreeAdapterMap["textNode"] {
  return node.nodeName === "#text";
}

function isTemplate(element: HtmlElement): element is DefaultTreeAdapterMap["template"] {
  return element.tagName === "template" && "content" in element;
}

function templateContent(element: HtmlElement): HtmlNode {
  return isTemplate(element) ? element.content : element;
}

function* elementTree(element: HtmlElement): Generator<HtmlElement> {
  yield element;
  yield* elements(templateContent(element));
}

/** Обходим элементы в порядке документа, включая содержимое template. */
export function* elements(node: HtmlNode): Generator<HtmlElement> {
  for (const child of children(node)) {
    if (isElement(child)) yield* elementTree(child);
  }
}

/** Служебный текст браузера читателю не виден. */
const UNREAD = new Set(["script", "style"]);

function* textValues(node: HtmlNode): Generator<string> {
  for (const child of children(node)) {
    if (isText(child)) yield child.value;
    else if (isElement(child) && !UNREAD.has(child.tagName)) {
      yield* textValues(templateContent(child));
    }
  }
}

/** Собираем текстовые узлы по порядку, включая шаблоны. */
export function textParts(source: string): string[] {
  return [...textValues(parseHtmlFragment(source))];
}

/** Текст для читателя с декодированными сущностями. */
export function textOfHtml(source: string): string {
  return textParts(source).join("");
}

export function attribute(element: HtmlElement, name: string): string | undefined {
  return element.attrs.find((attr) => attr.name === name)?.value;
}
