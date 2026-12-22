// Check lists of the chapters and templates: "- [ ] text" becomes an item with an empty square. No files, no network.

import type { Token } from "markdown-it";

import { withAttrs, withFields } from "../markdown-tokens.ts";

const MARK = "[ ] ";

/** An item opens with its paragraph, and the text of the paragraph follows. */
function opensCheckItem(tokens: Token[], index: number): boolean {
  const text = tokens[index + 2];
  return (
    tokens[index]?.type === "list_item_open" &&
    text?.type === "inline" &&
    text.content.startsWith(MARK)
  );
}

function withoutMark(text: Token): Token {
  const [first, ...rest] = text.children ?? [];
  if (!first?.content.startsWith(MARK)) return text;
  return withFields(text, {
    content: text.content.slice(MARK.length),
    children: [withFields(first, { content: first.content.slice(MARK.length) }), ...rest],
  });
}

/** Copies of the tokens in which every "[ ]" item has the class the styles draw a square for. */
export function markCheckLists(tokens: Token[]): Token[] {
  return tokens.map((token, index) => {
    if (opensCheckItem(tokens, index)) return withAttrs(token, [["class", "check-item"]]);
    return opensCheckItem(tokens, index - 2) ? withoutMark(token) : token;
  });
}
