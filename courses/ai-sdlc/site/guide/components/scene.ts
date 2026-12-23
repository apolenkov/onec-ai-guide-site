// The scene of a stage: it was so, the AI helped, a person decided. Under it stands what the stage leaves.

import { escapeHtml, relativeTo } from "../../html-text.ts";
import { type Stage, stageOutput, toolLabel } from "../stages.ts";
import { icon } from "./icons.ts";
import { aiName, person } from "./speech.ts";

export interface Scene {
  /** How it was: who starts and with what. */
  before: { who: string; picture: string };
  /** What the AI does. The name of the tool comes from stages.ts. */
  ai: string;
  /** What the person decides; without `who` the picture itself names the person. */
  decision: { who?: string; picture: string };
  /** How it is now: the result of the stage in one to four short lines. */
  result: { title: string; items: readonly string[] };
  /** The widest part of the scene on a large screen; "even" makes all three equal. */
  wide?: "before" | "ai" | "decision" | "even";
}

const ARROW = `<li class="arrow" aria-hidden="true">${icon("right")}</li>`;
const DRAWN_WINDOW = 'class="onec"';

/** The line under a drawn 1C window, once on a page. */
function drawingNote(html: string): string {
  return html.includes(DRAWN_WINDOW)
    ? '<p class="drawing-note">Окно 1С: рисунок, не снимок программы</p>'
    : "";
}

function resultHtml({ title, items }: Scene["result"]): string {
  const shown = items.map((item) => `<li>${escapeHtml(item)}</li>`);
  return `<section class="result"><h2>${escapeHtml(title)}</h2><ul>${shown.join("")}</ul></section>`;
}

export function sceneHtml(stage: Stage, scene: Scene): string {
  const { before, ai, decision, result, wide = "decision" } = scene;
  const sources = relativeTo(stageOutput(stage.id), "sources.html");
  const parts = [
    person(before.who) + before.picture,
    aiName(toolLabel(stage), `${sources}#${stage.ai.tool.id}`) + ai,
    (decision.who === undefined ? "" : person(decision.who)) + decision.picture,
  ].map((part) => `<li>${part}</li>`);
  const drawn = parts.join(ARROW);
  return `<ol class="scene" data-wide="${wide}">${drawn}</ol>
${drawingNote(drawn)}
${resultHtml(result)}`;
}
