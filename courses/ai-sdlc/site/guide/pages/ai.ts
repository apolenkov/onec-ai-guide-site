// The process with the AI: the same seven stages, and how much time the tool saves a team.

import { AI } from "../../build-config.ts";
import { escapeHtml } from "../../html-text.ts";
import { processHtml, switcher } from "../components/diagrams/process.ts";
import { icon } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { button } from "../components/speech.ts";
import { aiTools, stageOutput } from "../stages.ts";
import { SURVEY_SLIDES } from "./sources.ts";

const HEADING = "Процесс с ИИ";
/** 20 developers with 2 hours each are one week of 40 hours: one figure of 20 is filled. */
const TEAM = 20;

const toolLink = ({ id, name }: { id: string; name: string }): string =>
  `<a href="sources.html#${id}">${escapeHtml(name)}</a>`;

const figures = Array.from(
  { length: TEAM },
  (_value, index) => `<span${index === TEAM - 1 ? ' class="saved"' : ""}>${icon("figure")}</span>`,
).join("");

const main = `<div class="hero"><h1>${HEADING}</h1>
${switcher(true)}
<p class="lead"><span class="lead-ai">${toolLink(aiTools.naparnik)} и ${toolLink(aiTools.gigachat)} делают</span>, <span class="lead-person">человек решает</span></p>
<p class="gain">Напарник экономит разработчику <a href="#speed"><b>около 2&nbsp;ч в&nbsp;неделю</b></a>, оценка 2025</p></div>
${processHtml(true)}
<section class="speed" aria-labelledby="speed"><h2 id="speed">По оценке участников, ${String(TEAM)}&nbsp;разработчиков сэкономят <b>около 40&nbsp;часов в&nbsp;неделю</b>: это неделя одного человека</h2>
<p class="survey"><a href="${SURVEY_SLIDES}">Опрос, Магнит, 2025</a>: 13 из 44 экономии не увидели</p>
<div class="people" role="img" aria-label="Закрашен 1 человек из ${String(TEAM)}">${figures}</div>
<div class="facts"><p>Наш расчет: ${String(TEAM)}&nbsp;×&nbsp;2&nbsp;ч, неделя 40&nbsp;ч</p>
<p class="open">Быстрее ли команда сдает работу, не доказано. <a href="price.html">Сколько это стоит</a></p></div></section>
${button(stageOutput("requirements"), "Начать с требований")}`;

export const ai: GuidePage = {
  output: AI,
  heading: HEADING,
  description:
    "Те же семь этапов с 1С:Напарником и GigaChat: что делает ИИ, что решает человек и сколько времени это экономит.",
  main,
};
