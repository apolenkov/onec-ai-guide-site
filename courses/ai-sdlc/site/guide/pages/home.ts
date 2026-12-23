// The home page: the seven stages in one picture that is also the way to each of them.

import { recorded } from "../../../../../scripts/recorded-addresses.ts";
import { HOME } from "../../build-config.ts";
import { escapeHtml } from "../../html-text.ts";
import { icon } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { button } from "../components/speech.ts";
import { type Stage, stageAt, type StageId, stageOutput, stages, toolLabel } from "../stages.ts";

const HEADING = "Как делают доработки 1С вместе с ИИ";
const ROWS = ["Как принято в 1С", "Что делает ИИ", "Каким ИИ", "Кто решает"];

/** The saved places of the former home page: a stage keeps its own, the others lead to the top. */
const placeOf = (id: StageId): string => `stage-${id}`;
const ownPlaces = new Set(["main", ...stages.map(({ id }) => placeOf(id))]);
const formerPlaces = (recorded.pages[HOME] ?? [])
  .filter((id) => !ownPlaces.has(id))
  .map((id) => `<span id="${id}"></span>`);

/** The way back to an earlier stage: an arrow over the circles on a computer, a sign and the name of that stage on a
 * phone. The class says how many stages back it leads. */
function backHtml(stage: Stage): string {
  if (stage.back === undefined) return "";
  const target = stageAt(stage.back.to);
  const far = stages.indexOf(stage) - stages.indexOf(target);
  const why = `<span class="hidden-text">${stage.back.why}, снова этап: </span>`;
  return `\n<p class="stage-back back-${String(far)}">${icon("back")}<span>${why}${target.title}</span></p>`;
}

function stageHtml(stage: Stage): string {
  const { id, title, onec, typescript, ai, decides } = stage;
  return `<li id="${placeOf(id)}">
<h2><a href="${stageOutput(id)}"><span class="dot">${icon(stage.icon)}</span><span class="stage-name">${title}</span></a></h2>
<dl>
<div class="cell-onec"><dt>В 1С</dt><dd>${escapeHtml(onec)} <small>= ${escapeHtml(typescript)}</small></dd></div>
<div class="cell-ai"><dt><a href="sources.html#${ai.tool.id}">${escapeHtml(toolLabel(stage))}</a></dt><dd>${escapeHtml(ai.does)}</dd></div>
<div class="cell-person"><dt>Решает</dt><dd>${icon("person")}${escapeHtml(decides)}</dd></div>
</dl>${backHtml(stage)}
</li>`;
}

const main = `<div>${formerPlaces.join("")}</div>
<div class="hero"><h1>${HEADING}</h1>
<p class="lead"><a href="sources.html#std709">Единого стандарта на весь путь у 1С не нашли</a>. Есть рекомендация и стандарты кода, семь этапов собрали мы</p>
<div class="numbers"><p class="number number-ai"><b>×6,8</b><span>быстрее, оценка<br>12 задач внедрения</span></p>
<p class="number"><b>до&nbsp;×2</b><span>короче срок<br>проекта, оценка</span></p></div></div>
<div class="process">
<div class="rows" aria-hidden="true">${ROWS.map((row) => `<span>${row}</span>`).join("")}</div>
<ol class="stages">
${stages.map(stageHtml).join("\n")}
</ol>
</div>
<p class="footnote"><a href="sources.html#speed">ИИ: 23&nbsp;ч вместо 156</a> (оценка). Без постановки и проверки.</p>
${button(stageOutput("requirements"), "Начать с требований")}`;

export const home: GuidePage = {
  output: HOME,
  heading: HEADING,
  description:
    "Семь этапов доработки 1С: как принято, что берет на себя ИИ, каким инструментом и кто решает.",
  main,
};
