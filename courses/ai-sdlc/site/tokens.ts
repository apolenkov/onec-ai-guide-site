// Copies of markdown-it tokens with changed fields: parsed tokens are never changed in place.

import MarkdownIt, { type Token } from "markdown-it";

type Attributes = NonNullable<Token["attrs"]>;

/** An attribute of a token: its name and its value. */
export type Attribute = Attributes[number];

// markdown-it hands out its Token class only through a parser instance.
const parser = new MarkdownIt();
const TokenClass = new parser.core.State("", parser, {}).Token;

/** A copy of the token with the given fields replaced; the other fields and the methods stay. */
export function withFields(token: Token, fields: Partial<Token>): Token {
  return Object.assign(new TokenClass(token.type, token.tag, token.nesting), token, fields);
}

function setAttribute(attrs: Attributes, attribute: Attribute): Attributes {
  const index = attrs.findIndex(([name]) => name === attribute[0]);
  return index < 0 ? [...attrs, attribute] : attrs.with(index, attribute);
}

/** A copy of the token with the attributes set: an attribute it has keeps its place, a new one goes last. */
export function withAttrs(token: Token, attributes: readonly Attribute[]): Token {
  return withFields(token, { attrs: attributes.reduce(setAttribute, token.attrs ?? []) });
}
