// The seven stages under the picture, one after another: without the AI on the standard, with it on the process.

import { AI, HOME } from "../../build-config.ts";
import { escapeHtml } from "../../html-text.ts";
import { type Stage, stageBefore, type StageId, stages, toolLabel } from "../stages.ts";
import { NOT_PROMISED_NOTE } from "./diagrams/process.ts";
import { icon } from "./icons.ts";
import { note } from "./speech.ts";

interface Tried {
  ran: string;
  not?: string;
}

/** A link to the real work of a stage in the example repository. */
export interface Proof {
  text: string;
  href: string;
}

/** A stage without the AI. `came`, `picture` and `source` are HTML. */
interface StandardHalf {
  /** What the stage starts with; without it the result of the stage before. */
  came?: string;
  does: string;
  tool: string;
  picture: string;
  result: readonly string[];
  source?: string;
  /** What we did on the training version of 1C ourselves, and what we could not and why. */
  tried?: Tried;
  /** The stage the work goes back to; a link under the result leads there. */
  returnsTo?: StageId;
  /** The last line under the result: the real work of this stage on GitHub. */
  proof?: Proof;
}

/** A stage with the AI: what the tool made and what the person said to it, both HTML. */
interface AiHalf {
  picture: string;
  decision: string;
  /** The picture of the tool takes the room of the decision on a large screen. */
  wide?: true;
  /** The last line under the decision of the person; only where the AI did the work. */
  proof?: Proof;
}

export interface StageView {
  standard: StandardHalf;
  withAi: AiHalf;
}

export type StageViews = Readonly<Record<StageId, StageView>>;

const ARROW = `<span class="arrow" aria-hidden="true">${icon("right")}</span>`;
const DRAWN_WINDOW = 'class="onec"';
const DRAWING_NOTE = '<p class="drawing-note">Окно 1С: рисунок, не снимок программы</p>';
const STANDARD_1C = "https://its.1c.ru/db/content/v8std/src/200/100/i8100709.htm";

/** Lines of code without empty ones and with narrow tabs: a tab of 8 columns leaves no room for the code. */
export function compact(lines: readonly string[]): string {
  return lines
    .filter((line) => line.trim() !== "")
    .join("\n")
    .replaceAll("\t", "  ");
}

/** The line under a result that names what the maker of 1C recommends. */
export function recommended(text: string): string {
  return note(`<a href="${STANDARD_1C}">Рекомендация 1С</a>: ${text}`);
}

/** The way from the picture to the tools of a team on the same page. */
export const toTools = `<p class="to-tools"><a class="back" href="#tools">Инструменты для вашей команды${icon("download")}</a></p>`;

function headHtml(stage: Stage, below: string, mate: string): string {
  const number = String(stages.indexOf(stage) + 1);
  return `<header class="walk-head"><span class="dot">${icon(stage.icon)}${mate}</span><div><h3>${number}. ${stage.title}</h3>${below}</div></header>`;
}

/** What we did on 1C ourselves and what we did not. The words are said, not drawn: a tick means more than that here. */
export function triedHtml({ ran, not }: Tried): string {
  const missing = not === undefined ? "" : `<p><b>Не проверили:</b> ${escapeHtml(not)}</p>`;
  return `<div class="tried"><p><b>Проверили:</b> ${escapeHtml(ran)}</p>${missing}</div>`;
}

function cameHtml(id: StageId): string {
  return `<p class="walk-came">${icon("right")}${stageBefore(id)?.result.name ?? ""}</p>`;
}

function proofHtml({ text, href }: Proof): string {
  return `<p class="proof"><a href="${href}" aria-label="${escapeHtml(text)}: пример на GitHub">${icon("github")}${escapeHtml(text)}\u00A0→</a></p>`;
}

function outHtml(
  { result }: Stage,
  { result: items, returnsTo, source = "", proof }: StandardHalf,
): string {
  const back =
    returnsTo === undefined
      ? ""
      : `<p><a class="back" href="#${returnsTo}">${icon("back")}Снова требования</a></p>`;
  const shown = items.map((text) => `<li>${escapeHtml(text)}</li>`).join("");
  const link = proof === undefined ? "" : proofHtml(proof);
  return `<div class="walk-out"><h4>${result.name}</h4><ul>${shown}</ul>${back}${source}${link}</div>`;
}

function standardHtml(stage: Stage, half: StandardHalf, drawing: string): string {
  const { id, person } = stage;
  const { came = cameHtml(id), does, tool, picture, tried } = half;
  const proof = tried === undefined ? "" : triedHtml(tried);
  const below = `<p>${tool}</p><a class="twin" href="${AI}#${id}">Как с ИИ →</a>`;
  return `<li id="${id}">${headHtml(stage, below, "")}<div class="walk-row"><div class="walk-in"><h4>Пришло</h4>${came}</div>${ARROW}<div class="walk-work"><p class="walk-does">${icon("person")}<span><b>${person}</b> ${does}</span></p>${picture}${drawing}${proof}</div>${ARROW}${outHtml(stage, half)}</div></li>`;
}

function toolDoesHtml(stage: Stage): string {
  const { does, tool, notPromised } = stage.ai;
  const mark = notPromised === true ? "*" : "";
  return `<p class="walk-does who-ai">${icon("ai")}<span><b><a href="sources.html#${tool.id}">${toolLabel(stage)}</a></b> ${does}${mark}</span></p>`;
}

function mateHtml(stage: Stage, { picture, decision, wide, proof }: AiHalf): string {
  const { id, person, decides } = stage;
  const below = `<a class="twin" href="${HOME}#${id}">Как без ИИ →</a>`;
  const row = wide === true ? "walk-row walk-two walk-wide" : "walk-row walk-two";
  const near =
    stage.ai.notPromised === true
      ? `<p class="footnote promise-near">${NOT_PROMISED_NOTE}</p>`
      : "";
  const mate = `<span class="mate">${icon("ai")}</span>`;
  const link = proof === undefined ? "" : proofHtml(proof);
  return `<li id="${id}">${headHtml(stage, below, mate)}<div class="${row}"><div>${toolDoesHtml(stage)}${picture}${near}</div>${ARROW}<div><p class="walk-does who-person">${icon("person")}<span><b>${person}</b> ${decides}</span></p>${decision}${link}</div></div></li>`;
}

/** The stages without the AI; the first drawn window of 1C says that it is a drawing. */
export function standardWalk(views: StageViews): string {
  const drawn = stages.find(({ id }) => views[id].standard.picture.includes(DRAWN_WINDOW));
  const items = stages.map((stage) =>
    standardHtml(stage, views[stage.id].standard, stage === drawn ? DRAWING_NOTE : ""),
  );
  return `<ol class="walk">${items.join("\n")}</ol>`;
}

/** The same stages with the AI. */
export function aiWalk(views: StageViews): string {
  const items = stages.map((stage) => mateHtml(stage, views[stage.id].withAi));
  return `<ol class="walk walk-ai">${items.join("\n")}</ol>`;
}
