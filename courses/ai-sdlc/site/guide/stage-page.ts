// A page of a stage: the line of stages, the heading, one scene and the button to the next stage.

import { escapeHtml, relativeTo } from "../html-text.ts";
import { aiTask } from "./components/code.ts";
import { type GuidePage, rail } from "./components/layout.ts";
import { type Scene, sceneHtml } from "./components/scene.ts";
import { button } from "./components/speech.ts";
import { stageAfter, stageAt, type StageId, stageOutput } from "./stages.ts";

/** What a file in pages/process/ says about its stage. */
export interface StagePage {
  id: StageId;
  /** The name of the stage and what it is about, in five words or so. */
  heading: string;
  description: string;
  scene: Scene;
  /** What to give to the AI, a closed block under the scene. Nobody has run it. */
  task?: string;
}

function nextButton(id: StageId): string {
  const next = stageAfter(id);
  return next === undefined
    ? button("../start.html", "Дальше: установка на Mac")
    : button(`${next.id}.html`, `Дальше: ${next.title.toLowerCase()}`);
}

/** The copy button of the task comes with a script, so only a page with a task has it. */
function taskHtml(id: StageId, task: string): string {
  const script = relativeTo(stageOutput(id), "page-controls.js");
  return `${aiTask(task)}\n<script src="${script}" defer></script>`;
}

export function stagePage({ id, heading, description, scene, task }: StagePage): GuidePage {
  const main = [
    rail(id),
    `<h1>${escapeHtml(heading)}</h1>`,
    sceneHtml(stageAt(id), scene),
    ...(task === undefined ? [] : [taskHtml(id, task)]),
    nextButton(id),
  ].join("\n");
  return { output: stageOutput(id), heading, description, main };
}
