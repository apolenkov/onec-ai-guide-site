// The tools of a team: one row for each way of work (what it uses now, what to add, what changes) and the first month.

import { escapeHtml } from "../../../html-text.ts";
import { icon, type IconName } from "../icons.ts";

/** A thing to add. `note` is HTML: it may hold a link to where the example is written. */
interface Addition {
  icon: IconName;
  /** HTML. */
  name: string;
  note?: string;
  ai?: true;
}

export interface Way {
  icon: IconName;
  /** How a team works now. */
  now: string;
  adds: readonly Addition[];
  fresh: string;
  same: string;
}

/** The three ways a team of 1C works now, and what stays in each of them; both pictures start from them. */
export const teamWays = {
  storage: { icon: "box", now: "Конфигуратор и хранилище", same: "захват модулей, выпуск" },
  designerGit: {
    icon: "code",
    now: "Конфигуратор и\u00A0Git",
    same: "слияния проверяют в тестовой базе",
  },
  edtGit: {
    icon: "tree",
    now: "Среда разработки 1С EDT и\u00A0Git",
    same: "код принимает человек",
  },
} as const satisfies Readonly<Record<string, Pick<Way, "icon" | "now" | "same">>>;

const arrow = `<span class="wire">${icon("right")}</span>`;

function additionHtml({ icon: sign, name, note, ai }: Addition): string {
  const small = note === undefined ? "" : `<small>${note}</small>`;
  return `<div class="chip ${ai ? "chip-ai" : "chip-plain"}">${icon(sign)}<p><b>${name}</b>${small}</p></div>`;
}

function wayHtml({ icon: own, now, adds, fresh, same }: Way, sign: IconName): string {
  return `<section class="way"><h3 class="way-now">${icon(own)}<span>${escapeHtml(now)}</span></h3>${arrow}
<div class="way-adds">${adds.map(additionHtml).join('<b class="way-plus">+</b>')}</div>${arrow}
<div class="way-after"><p class="way-new">${icon(sign)}<span><b>Новое:</b> ${escapeHtml(fresh)}</span></p><p class="way-same">${icon("check")}<span><b>Остается:</b> ${escapeHtml(same)}</span></p></div></section>`;
}

/** The names of the columns stand over the rows on a wide screen; each row says "new" and "stays" itself.
 * `sign` stands at the line "new". */
export function ways(list: readonly Way[], sign: IconName): string {
  return `<div class="ways"><div class="ways-head" aria-hidden="true"><b>Как работаете</b><i></i><b>Что подключить</b><i></i><b>Что изменится</b></div>
${list.map((way) => wayHtml(way, sign)).join("\n")}
</div>`;
}

interface Action {
  who: string;
  does: string;
  /** The one who decides is green. */
  decides?: true;
}

export interface Term {
  title: string;
  actions: readonly Action[];
}

function actionHtml({ who, does, decides }: Action): string {
  const kind = decides ? ' class="decides"' : "";
  return `<li${kind}>${icon("person")}<p><b>${escapeHtml(who)}</b> ${escapeHtml(does)}</p></li>`;
}

/** The first days, weeks and months on one line: who does what. */
export function timeline(list: readonly Term[]): string {
  const shown = list.map(
    ({ title, actions }) =>
      `<li><h3><span class="dot"></span>${escapeHtml(title)}</h3><ul>${actions.map(actionHtml).join("")}</ul></li>`,
  );
  return `<ol class="days">${shown.join("")}</ol>`;
}
