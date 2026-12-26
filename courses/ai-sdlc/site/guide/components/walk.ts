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

/** Ссылка на результат этапа в репозитории примера. */
export interface Proof {
  text: string;
  href: string;
}

interface StandardHalf {
  /** По умолчанию берём результат предыдущего этапа. */
  came?: string;
  does: string;
  tool: string;
  picture: string;
  result: readonly string[];
  source?: string;
  /** Что удалось проверить на учебной версии 1С. */
  tried?: Tried;
  /** Под результатом даём ссылку на этап, к которому нужно вернуться. */
  returnsTo?: StageId;
  /** Под результатом показываем пример работы. */
  proof?: Proof;
}

interface AiHalf {
  picture: string;
  decision: string;
  /** На широком экране рисунок инструмента занимает место решения. */
  wide?: true;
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

/** Сужаем табуляцию, иначе восемь столбцов отступа вытесняют код. */
export function compact(lines: readonly string[]): string {
  return lines
    .filter((line) => line.trim() !== "")
    .join("\n")
    .replaceAll("\t", "  ");
}

export function recommended(text: string): string {
  return note(`<a href="${STANDARD_1C}">Рекомендация 1С</a>: ${text}`);
}

export const toTools = `<p class="to-tools"><a class="back" href="#tools">Инструменты для вашей команды${icon("down")}</a></p>`;

function headHtml(stage: Stage, below: string, mate: string): string {
  const number = String(stages.indexOf(stage) + 1);
  return `<header class="walk-head"><span class="dot">${icon(stage.icon)}${mate}</span><div><h3>${number}. ${stage.title}</h3>${below}</div></header>`;
}

/** Отмечаем, что проверили в 1С сами. */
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

export function standardWalk(views: StageViews): string {
  const drawn = stages.find(({ id }) => views[id].standard.picture.includes(DRAWN_WINDOW));
  const items = stages.map((stage) =>
    standardHtml(stage, views[stage.id].standard, stage === drawn ? DRAWING_NOTE : ""),
  );
  return `<ol class="walk">${items.join("\n")}</ol>`;
}

export function aiWalk(views: StageViews): string {
  const items = stages.map((stage) => mateHtml(stage, views[stage.id].withAi));
  return `<ol class="walk walk-ai">${items.join("\n")}</ol>`;
}
