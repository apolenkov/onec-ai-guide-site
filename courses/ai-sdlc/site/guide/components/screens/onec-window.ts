// A drawn window of 1C: title, commands, fields and what the program answers. A drawing, not a screenshot.

import { escapeHtml } from "../../../html-text.ts";
import { icon } from "../icons.ts";

export interface OnecWindow {
  title: string;
  /** The buttons over the form; the first one is the main, yellow one. */
  commands?: readonly string[];
  /** The mark of success at the end of the commands. */
  done?: string;
  /** Name and value of each field; an empty value is drawn as an unfilled field. */
  fields?: readonly (readonly [name: string, value: string])[];
  /** A line under the form with a warning sign. */
  warning?: string;
  /** A question over the form; the first answer is the main one. */
  question?: { text: string; answers: readonly string[] };
}

function commandsHtml(names: readonly string[]): string {
  return names
    .map((name, index) => `<span${index === 0 ? ' class="main"' : ""}>${escapeHtml(name)}</span>`)
    .join("");
}

function fieldHtml([name, value]: readonly [string, string]): string {
  const shown =
    value === ""
      ? '<dd class="empty"><span class="hidden-text">не заполнено</span></dd>'
      : `<dd>${escapeHtml(value)}</dd>`;
  return `<div><dt>${escapeHtml(name)}</dt>${shown}</div>`;
}

function barHtml({ commands = [], done }: OnecWindow): string {
  if (commands.length === 0 && done === undefined) return "";
  const mark = done === undefined ? "" : `<b>${icon("check")}${escapeHtml(done)}</b>`;
  return `<div class="onec-commands">${commandsHtml(commands)}${mark}</div>`;
}

function answerHtml({ warning, question }: OnecWindow): string {
  const asked =
    question === undefined
      ? ""
      : `<div class="onec-question"><p>${escapeHtml(question.text)}</p><div>${commandsHtml(question.answers)}</div></div>`;
  const warned =
    warning === undefined
      ? ""
      : `<p class="onec-warning">${icon("warning")}${escapeHtml(warning)}</p>`;
  return asked + warned;
}

export function onecWindow(drawn: OnecWindow): string {
  const { title, fields = [] } = drawn;
  const form = fields.length === 0 ? "" : `<dl>${fields.map(fieldHtml).join("")}</dl>`;
  return `<div class="onec"><p class="onec-title">${escapeHtml(title)}</p>${barHtml(drawn)}${form}${answerHtml(drawn)}</div>`;
}
