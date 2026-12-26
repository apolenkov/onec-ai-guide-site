import { escapeHtml } from "../../html-text.ts";
import { icon } from "./icons.ts";

export function person(name: string): string {
  return `<p class="who">${icon("person")}${escapeHtml(name)}</p>`;
}

export function bubble(text: string): string {
  return `<p class="bubble">${escapeHtml(text)}</p>`;
}

export function aiBubble(text: string): string {
  return `<p class="bubble bubble-ai">${escapeHtml(text)}</p>`;
}

/** Подпись под рисунком допускает HTML. */
export function note(html: string): string {
  return `<p class="footnote">${html}</p>`;
}

/** Зелёным выделяем только решение человека. */
export function decided(text: string): string {
  return `<p class="decided">${icon("check")}${escapeHtml(text)}</p>`;
}

/** На странице одна основная кнопка. */
export function button(href: string, text: string): string {
  return `<p class="next"><a class="button" href="${href}">${escapeHtml(text)}${icon("right")}</a></p>`;
}
