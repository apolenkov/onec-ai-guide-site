// HTML is read with parse5, which follows the HTML standard: comments, entities and attribute
// positions are handled as in a browser, without regular expressions.
import { parse, parseFragment } from "parse5";

// scriptingEnabled: false parses <noscript> content as markup, so its links are checked too.
const OPTIONS = { sourceCodeLocationInfo: true, scriptingEnabled: false };

export const parseDocument = (source) => parse(source, OPTIONS);

/** For HTML embedded in Markdown, such as <img src>. */
export const parseHtmlFragment = (source) => parseFragment(source, OPTIONS);

/** Element nodes in document order, including template contents. */
export function* elements(node) {
  for (const child of node.childNodes ?? []) {
    if (!child.tagName) continue;
    yield child;
    yield* elements(child.tagName === "template" ? child.content : child);
  }
}

export function attribute(element, name) {
  return element.attrs?.find((attr) => attr.name === name)?.value;
}

const NO_TEXT = new Set(["script", "style", "template"]);

/** Text of a node; text from different elements is separated by a space. */
export function nodeText(node) {
  if (node.nodeName === "#text") return node.value;
  if (NO_TEXT.has(node.tagName)) return "";
  return (node.childNodes ?? []).map(nodeText).join(" ");
}
