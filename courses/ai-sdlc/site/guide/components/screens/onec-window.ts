import { escapeHtml } from "../../../html-text.ts";
import { icon } from "../icons.ts";

export interface OnecWindow {
  title: string;
  /** Первая кнопка основная, её выделяем жёлтым. */
  commands?: readonly string[];
  done?: string;
  /** Для пустого значения оставляем поле на форме. */
  fields?: readonly (readonly [name: string, value: string])[];
  warning?: string;
  /** Первый ответ выбирается по умолчанию. */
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
