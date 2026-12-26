// The seven stages in one picture, with the AI or without it, and the switch between the two.

import { AI, HOME } from "../../../build-config.ts";
import { escapeHtml } from "../../../html-text.ts";
import { type Stage, stageAt, stages } from "../../stages.ts";
import { icon, type IconName, labelledIcon } from "../icons.ts";

export const NOT_PROMISED_NOTE = "* Фирма 1С этого не обещает. Тест проверяет и запускает человек";

/** The places of a reader in a picture: only the standard keeps the saved places of the former home page. */
export const placeOf = (id: Stage["id"]): string => `stage-${id}`;

/** The two visible headings share a title slot on narrow screens. */
export const PROCESS_TITLES = {
  standard: "Стандарт разработки 1С",
  ai: "Процесс 1С вместе с\u00a0ИИ",
} as const;

/** The page contains only its own heading text. */
export function processTitle(withAi: boolean): string {
  const title = withAi ? PROCESS_TITLES.ai : PROCESS_TITLES.standard;
  return `<div class="process-title"><h1>${escapeHtml(title)}</h1></div>`;
}

/** Generated presentation values use the same canonical titles, not hidden text in the page markup. */
export function processTitleStyles(): string {
  return [
    `[data-section="standard"] .process-title { --process-counterpart: ${JSON.stringify(PROCESS_TITLES.ai)}; }`,
    `[data-section="ai"] .process-title { --process-counterpart: ${JSON.stringify(PROCESS_TITLES.standard)}; }`,
  ].join("\n\n");
}

/** The same two links on both pages, in the same place. */
export function switcher(withAi: boolean): string {
  const views: readonly (readonly [string, IconName, string])[] = [
    [HOME, "person", "Без ИИ"],
    [AI, "ai", "С ИИ"],
  ];
  const links = views.map(([output, name, text]) => {
    const current = (output === AI) === withAi ? ' aria-current="page"' : "";
    return `<a href="${output}"${current}>${icon(name)}${text}</a>`;
  });
  return `<nav class="switch" aria-label="Одна схема">${links.join("")}</nav>`;
}

/** A cell of a person or of the AI: the sign with the name and, under it, the work. */
function cellHtml(kind: string, sign: string, [who, act]: readonly [string, string]): string {
  return `<p class="cell ${kind}"><span class="flow-who">${sign}${escapeHtml(who)}</span> <span class="flow-act">${escapeHtml(act)}</span></p>`;
}

function workHtml({ person, alone, decides, ai }: Stage, withAi: boolean): string {
  if (!withAi)
    return cellHtml("cell-solo", labelledIcon("person", "Делает человек"), [person, alone]);
  const [kind, does] =
    ai.notPromised === true ? ["cell-mated cell-maybe", `${ai.does}*`] : ["cell-mated", ai.does];
  // The picture names the tool alone; its mode stands at the stage under the picture.
  const name = ai.tool.name.replace("1С:", "");
  return (
    cellHtml(kind, labelledIcon("ai", "ИИ"), [name, does]) +
    cellHtml("cell-human", labelledIcon("person", "Решает человек"), [person, decides])
  );
}

function toolsHtml({ tools, toolsWithAi }: Stage, withAi: boolean): string {
  const { name } = withAi ? toolsWithAi : tools;
  const small = withAi ? toolsWithAi.need : tools.note;
  const kind = withAi && toolsWithAi.need !== undefined ? ' class="need"' : "";
  const more = small === undefined ? "" : ` <small${kind}>${escapeHtml(small)}</small>`;
  return `<p class="cell cell-tool"><span class="hidden-text">Инструменты: </span>${escapeHtml(name)}${more}</p>`;
}

function resultHtml({ result }: Stage, withAi: boolean): string {
  const more =
    withAi || result.note === undefined ? "" : ` <small>${escapeHtml(result.note)}</small>`;
  return `<p class="cell cell-out">${labelledIcon("right", "Результат")}<span>${escapeHtml(result.name)}${more}</span></p>`;
}

/** The way back to an earlier stage: an arrow over the circles on a computer, a line of text on a phone. The class says
 * how many stages back it leads. */
function backHtml(stage: Stage): string {
  if (stage.back === undefined) return "";
  const target = stageAt(stage.back.to);
  const far = stages.indexOf(stage) - stages.indexOf(target);
  return `\n<p class="stage-back back-${String(far)}">${icon("back")}<span><b>${stage.back.why}</b><span class="back-rest">: снова ${target.id === "code" ? "код" : target.title.toLowerCase()}</span></span></p>`;
}

function stageHtml(stage: Stage, withAi: boolean): string {
  const { id, title } = stage;
  const mate = withAi ? `<span class="mate">${icon("ai")}</span>` : "";
  const note =
    withAi && stage.ai.notPromised === true ? `\n<p class="promise">${NOT_PROMISED_NOTE}</p>` : "";
  return `<li${withAi ? "" : ` id="${placeOf(id)}"`}>
<h2><a href="#${id}"><span class="dot">${icon(stage.icon)}${mate}</span><span class="stage-name">${title}</span></a></h2>
<div class="flow-cells">
${toolsHtml(stage, withAi)}
<div class="flow-work">${workHtml(stage, withAi)}</div>
${resultHtml(stage, withAi)}
</div>${backHtml(stage)}${note}
</li>`;
}

export function processHtml(withAi: boolean): string {
  const who = withAi
    ? '<span class="row-who"><span class="row-ai">Делает ИИ</span><span class="row-person">Решает человек</span></span>'
    : "<span>Кто делает</span>";
  return `<div class="flow">
<div class="flow-rows" aria-hidden="true"><span>Инструменты</span>${who}<span>Результат</span></div>
<ol class="flow-stages">
${stages.map((stage) => stageHtml(stage, withAi)).join("\n")}
</ol>
</div>`;
}
