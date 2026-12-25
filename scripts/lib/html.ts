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

/** Element nodes in document order, including template contents. */
export function* elements(node: HtmlNode): Generator<HtmlElement> {
  for (const child of children(node)) {
    if (isElement(child)) yield* elementTree(child);
  }
}

/** Their text is for the browser, not for a reader. */
const UNREAD = new Set(["script", "style"]);

function* textValues(node: HtmlNode): Generator<string> {
  for (const child of children(node)) {
    if (isText(child)) yield child.value;
    else if (isElement(child) && !UNREAD.has(child.tagName)) {
      yield* textValues(templateContent(child));
    }
  }
}

/** The texts of all text nodes of the source in order, template contents included; comments, tags, scripts and styles stay out. */
export function textParts(source: string): string[] {
  return [...textValues(parseHtmlFragment(source))];
}

/** All text of the source as a reader sees it: entities decoded by parse5. Plain text, not safe HTML. */
export function textOfHtml(source: string): string {
  return textParts(source).join("");
}

export function attribute(element: HtmlElement, name: string): string | undefined {
  return element.attrs.find((attr) => attr.name === name)?.value;
}
