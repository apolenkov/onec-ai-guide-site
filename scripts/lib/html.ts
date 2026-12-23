// HTML is read with parse5, which follows the HTML standard: comments, entities and attribute
// positions are handled as in a browser, without regular expressions.
import type { DefaultTreeAdapterMap } from "parse5";
import { parse, parseFragment } from "parse5";

export type HtmlNode = DefaultTreeAdapterMap["node"];
export type HtmlElement = DefaultTreeAdapterMap["element"];
type HtmlChildNode = DefaultTreeAdapterMap["childNode"];

// scriptingEnabled: false parses <noscript> content as markup, so its links are checked too.
const OPTIONS = { sourceCodeLocationInfo: true, scriptingEnabled: false };

/** The children of a node; leaf nodes have none. */
function children(node: HtmlNode): readonly HtmlChildNode[] {
  return "childNodes" in node ? node.childNodes : [];
}

/** True when the node is an element. */
function isElement(node: HtmlNode): node is HtmlElement {
  return "tagName" in node && typeof node.tagName === "string";
}

export function parseDocument(source: string): DefaultTreeAdapterMap["document"] {
  return parse(source, OPTIONS);
}

/** For HTML embedded in Markdown, such as <img src>. */
export function parseHtmlFragment(source: string): DefaultTreeAdapterMap["documentFragment"] {
  return parseFragment(source, OPTIONS);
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

/** Element nodes in document order, including template contents. */
export function* elements(node: HtmlNode): Generator<HtmlElement> {
  for (const child of children(node)) {
    if (isElement(child)) yield* elementTree(child);
  }
}

export function attribute(element: HtmlElement, name: string): string | undefined {
  return element.attrs.find((attr) => attr.name === name)?.value;
}
