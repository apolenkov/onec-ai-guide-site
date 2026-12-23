// The scene of a stage: it was so, the AI helped, a person decided. Under it stands what the stage leaves.

import { escapeHtml, relativeTo } from "../../html-text.ts";
import { type Stage, stageAt, type StageId, stageOutput, toolLabel } from "../stages.ts";
import { icon } from "./icons.ts";
import { aiName, person } from "./speech.ts";

/** A line of the result: a string is a change in 1C and has its color, `team` is for the work around it, a check says
 * whether it was done. */
type ResultItem = string | { text: string; team: true } | { text: string; done: boolean };

export interface Scene {
  /** How it was: who starts and with what. */
  before: { who: string; picture: string };
  /** What the AI does. The name of the tool comes from stages.ts. */
  ai: string;
  /** What the person decides; without `who` the picture itself names the person. */
  decision: { who?: string; picture: string };
  /** How it is now: the result of the stage in one to four short lines. */
  result: { title: string; items: readonly ResultItem[] };
  /** Words of 1C the decision needs: they come before it, on a large screen under the first two parts. */
  words?: string;
  /** The stage the result goes back to; an arrow under the result leads there. */
  returnsTo?: StageId;
  /** The widest part of the scene on a large screen; "even" makes all three equal,
   * "last-two" takes the room of the first one. */
  wide?: "before" | "ai" | "decision" | "even" | "last-two";
}

const ARROW = `<li class="arrow" aria-hidden="true">${icon("right")}</li>`;
const DRAWN_WINDOW = 'class="onec"';

/** The line under a drawn 1C window, once on a page. */
function drawingNote(html: string): string {
  return html.includes(DRAWN_WINDOW)
    ? '<p class="drawing-note">Окно 1С: рисунок, не снимок программы</p>'
    : "";
}

function resultItemHtml(item: ResultItem): string {
  if (typeof item === "string") return `<li>${escapeHtml(item)}</li>`;
  if ("team" in item) return `<li class="team">${escapeHtml(item.text)}</li>`;
  const [kind, mark, word] = item.done
    ? (["done", "check", "сделано"] as const)
    : (["todo", "todo", "не сделано"] as const);
  return `<li class="${kind}">${icon(mark)}<span>${escapeHtml(item.text)}<span class="hidden-text">: ${word}</span></span></li>`;
}

function resultHtml({ title, items }: Scene["result"]): string {
  const shown = items.map(resultItemHtml);
  return `<section class="result"><h2>${escapeHtml(title)}</h2><ul>${shown.join("")}</ul></section>`;
}

/** The way back from the last stage to an earlier one. */
function returnHtml(from: StageId, to: StageId): string {
  const href = relativeTo(stageOutput(from), stageOutput(to));
  return `\n<p class="return"><a class="back" href="${href}">${icon("left")}Снова этап: ${stageAt(to).title.toLowerCase()}</a></p>`;
}

export function sceneHtml(stage: Stage, scene: Scene): string {
  const { before, ai, decision, result, words, returnsTo, wide = "decision" } = scene;
  const sources = relativeTo(stageOutput(stage.id), "sources.html");
  const decider = decision.who === undefined ? "" : person(decision.who, { decides: true });
  const drawn = [
    `<li>${person(before.who)}${before.picture}</li>`,
    ARROW,
    `<li>${aiName(toolLabel(stage), `${sources}#${stage.ai.tool.id}`)}${ai}</li>`,
    words === undefined ? "" : `<li class="scene-words">${words}</li>`,
    ARROW,
    `<li>${decider}${decision.picture}</li>`,
  ].join("");
  return `<ol class="scene" data-wide="${wide}">${drawn}</ol>
${drawingNote(drawn)}
${resultHtml(result)}${returnsTo === undefined ? "" : returnHtml(stage.id, returnsTo)}`;
}
