import { escapeHtml } from "../../../html-text.ts";
import { icon, type IconName } from "../icons.ts";

export interface Node {
  /** Положение узла задаёт класс из styles/sections.css. */
  place: string;
  kind: "plain" | "onec" | "ai" | "person";
  icon: IconName;
  /** Содержимое в формате HTML. */
  title: string;
  text: string;
}

export function node({ place, kind, icon: sign, title, text }: Node): string {
  return `<div class="node ${place} node-${kind}">${icon(sign)}<h3>${title}</h3><p>${escapeHtml(text)}</p></div>`;
}

/** Подпись стрелки. Фрагмент before виден только на телефоне. */
export function wire(place: string, label: string, before = ""): string {
  return `<span class="wire ${place}">${before}<small>${escapeHtml(label)}</small>${icon("right")}</span>`;
}

export const sides =
  '<p class="net-outside"><b>Снаружи</b></p><p class="zone"><b>Контур компании</b></p>';

/** В own храним сведения о модели компании, в cloud — HTML с названием облачного инструмента. */
export function aiFork(desk: string, own: string, cloud: string): string {
  return [
    wire("a-ask wire-down", "вопрос с кодом", `<b class="net-from">${icon("code")}${desk}</b>`),
    node({
      place: "n-ib",
      kind: "person",
      icon: "person",
      title: "Какой ИИ?",
      text: "решает безопасность",
    }),
    wire("a-own", "внутри"),
    node({
      place: "n-own",
      kind: "ai",
      icon: "ai",
      title: '<a href="sources.html#gigachat-own">Своя модель</a>',
      text: own,
    }),
    '<b class="net-or">или</b>',
    wire("a-cloud wire-back", "наружу"),
    node({ place: "n-cloud", kind: "ai", icon: "ai", title: cloud, text: "серверы фирмы 1С" }),
  ].join("");
}

/** Содержимое ячейки и тип источника. */
type Cell = readonly [text: string, from: string];

export interface Resource {
  name: string;
  cells: readonly Cell[];
  /** Итоговая строка. */
  total?: true;
}

/** На телефоне над каждой ячейкой повторяем название столбца. */
export function resources(
  columns: readonly string[],
  rows: readonly Resource[],
  label = "Ресурсы",
): string {
  const [, ...others] = columns;
  const head = columns.map((name) => `<th scope="col">${escapeHtml(name)}</th>`);
  const body = rows.map(({ name, cells, total }) => {
    const shown = cells.map(
      ([text, from], index) =>
        `<td data-label="${escapeHtml(others[index] ?? "")}"><p>${escapeHtml(text)}</p><small class="from">${escapeHtml(from)}</small></td>`,
    );
    return `<tr${total ? ' class="total"' : ""}><th scope="row">${escapeHtml(name)}</th>${shown.join("")}</tr>`;
  });
  return `<table class="tools resources" aria-label="${escapeHtml(label)}"><thead><tr>${head.join("")}</tr></thead><tbody>${body.join("")}</tbody></table>`;
}

export interface Hour {
  time: string;
  title: string;
  text: string;
  kind: Node["kind"];
}

/** Для точного времени есть машинная запись, для слова «ночь» её нет. */
function timeHtml(time: string): string {
  return /^\d{1,2}:\d{2}$/u.test(time)
    ? `<time datetime="${time.replace(/^(?=\d:)/u, "0")}">${escapeHtml(time)}</time>`
    : `<span>${escapeHtml(time)}</span>`;
}

/** День на шкале в цветах схемы компании. */
export function day(list: readonly Hour[]): string {
  const shown = list.map(
    ({ time, title, text, kind }) =>
      `<li class="node node-${kind}">${timeHtml(time)}<h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p></li>`,
  );
  return `<ol class="hours">${shown.join("")}</ol>`;
}

export interface Part {
  icon: IconName;
  title: string;
  text: string;
  /** Краткий ответ на вопрос, нужен ли компонент для 1С. */
  answer: string;
  needed?: true;
}

export function parts(list: readonly Part[]): string {
  const shown = list.map(
    ({ icon: sign, title, text, answer, needed }) =>
      `<li>${icon(sign)}<h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p><b class="${needed ? "answer answer-yes" : "answer"}">${escapeHtml(answer)}</b></li>`,
  );
  return `<ul class="tiles">${shown.join("")}</ul>`;
}

/** Пустое место отмечаем пунктирной рамкой. */
export function places(
  list: readonly (readonly [place: string, things: readonly string[]])[],
): string {
  const shown = list.map(([place, things]) => {
    const kind = things.length === 0 ? "" : ' class="mini-full"';
    const inside = things.map((thing) => `<b>${escapeHtml(thing)}</b>`).join("");
    return `<div${kind}><small>${escapeHtml(place)}</small>${inside}</div>`;
  });
  return `<div class="mini">${shown.join("")}</div>`;
}

/** Проверки ещё не выполнялись. */
export function pilot(heading: string, checks: readonly string[]): string {
  const shown = checks.map(
    (check, index) =>
      `<li class="todo"><b class="pilot-num">${String(index + 1)}</b><span>${escapeHtml(check)}</span></li>`,
  );
  return `<section class="result pilot"><h2>${escapeHtml(heading)}</h2><ul>${shown.join("")}</ul></section>`;
}
