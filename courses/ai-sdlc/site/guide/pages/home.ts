// The home page: the seven stages in one picture that is also the way to each of them.

import { recorded } from "../../../../../scripts/recorded-addresses.ts";
import { HOME } from "../../build-config.ts";
import { escapeHtml } from "../../html-text.ts";
import { icon } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { button } from "../components/speech.ts";
import { type Stage, type StageId, stageOutput, stages, toolLabel } from "../stages.ts";

const HEADING = "Как делают доработки 1С вместе с ИИ";
const ROWS = ["Как принято в 1С", "Что делает ИИ", "Каким ИИ", "Кто решает"];

/** The saved places of the former home page: a stage keeps its own, the others lead to the top. */
const placeOf = (id: StageId): string => `stage-${id}`;
const ownPlaces = new Set(["main", ...stages.map(({ id }) => placeOf(id))]);
const formerPlaces = (recorded.pages[HOME] ?? [])
  .filter((id) => !ownPlaces.has(id))
  .map((id) => `<span id="${id}"></span>`);

function stageHtml(stage: Stage): string {
  const { id, title, onec, typescript, ai, decides } = stage;
  return `<li id="${placeOf(id)}">
<h2><a href="${stageOutput(id)}"><span class="dot">${icon(stage.icon)}</span><span class="stage-name">${title}</span></a></h2>
<dl>
<div class="cell-onec"><dt>В 1С</dt><dd>${escapeHtml(onec)} <small>= ${escapeHtml(typescript)}</small></dd></div>
<div class="cell-ai"><dt><a href="sources.html#${ai.tool.id}">${escapeHtml(toolLabel(stage))}</a></dt><dd>${escapeHtml(ai.does)}</dd></div>
<div class="cell-person"><dt>Решает</dt><dd>${icon("person")}${escapeHtml(decides)}</dd></div>
</dl>
</li>`;
}

const main = `<div>${formerPlaces.join("")}</div>
<div class="hero"><h1>${HEADING}</h1>
<p class="number number-ai"><b>×6,8</b><span>быстрее, оценка<br>12 задач внедрения</span></p>
<p class="number"><b>до&nbsp;×2</b><span>короче срок,<br>оценка</span></p></div>
<div class="process">
<div class="rows" aria-hidden="true">${ROWS.map((row) => `<span>${row}</span>`).join("")}</div>
<ol class="stages">
${stages.map(stageHtml).join("\n")}
</ol>
</div>
<p class="footnote">23 ч с ИИ, вручную 156 ч по оценке экспертов. Постановку и проверку не считали. <a href="sources.html#speed">Источник</a><br>
Этапы собрали мы: техпроект, хранилище, проверка по <a href="sources.html#std709">рекомендации 1С</a>, копия базы по <a href="sources.html#backup">руководству</a>, остальное обычная практика.</p>
${button(stageOutput("requirements"), "Начать с требований")}`;

export const home: GuidePage = {
  output: HOME,
  heading: HEADING,
  description:
    "Семь этапов доработки 1С: как принято, что берет на себя ИИ, каким инструментом и кто решает.",
  main,
};
