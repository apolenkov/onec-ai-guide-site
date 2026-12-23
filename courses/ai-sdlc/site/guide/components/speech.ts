// Who speaks and what they say: a name with an icon, a line of a person, a line of the AI, a decision, a button.

import { escapeHtml } from "../../html-text.ts";
import { icon } from "./icons.ts";

/** A person at the start of a step; the one who decides is green. */
export function person(name: string, { decides = false } = {}): string {
  const kind = decides ? "who who-person" : "who";
  return `<p class="${kind}">${icon("person")}${escapeHtml(name)}</p>`;
}

/** The AI tool at the start of a step; its name opens the page of sources. */
export function aiName(name: string, href: string): string {
  return `<p class="who who-ai">${icon("ai")}<a href="${href}">${escapeHtml(name)}</a></p>`;
}

/** What a person says. */
export function bubble(text: string): string {
  return `<p class="bubble">${escapeHtml(text)}</p>`;
}

/** What the AI answers. */
export function aiBubble(text: string): string {
  return `<p class="bubble bubble-ai">${escapeHtml(text)}</p>`;
}

/** One quiet line under a picture, HTML. */
export function note(html: string): string {
  return `<p class="footnote">${html}</p>`;
}

/** The decision of a person, the only green thing on a page. */
export function decided(text: string): string {
  return `<p class="decided">${icon("check")}${escapeHtml(text)}</p>`;
}

/** The main button of a page; a page has one. */
export function button(href: string, text: string): string {
  return `<p class="next"><a class="button" href="${href}">${escapeHtml(text)}${icon("right")}</a></p>`;
}
