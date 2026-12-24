// The pages at the former addresses: each says where its subject is now and links there.
// moved-page.js takes a reader of the site there at once; without JavaScript and from a disk a reader follows the link.
// A recorded address without a new place stops the build. No files, no network.

import { PART_SUFFIX } from "../../../../scripts/lib/site.ts";
import { AI, type FormerPage, formerPages } from "../build-config.ts";
import { icon } from "../guide/components/icons.ts";
import { type GuidePage, type Page, pageHtml } from "../guide/components/layout.ts";
import { guide } from "../guide/guide-pages.ts";
import { stageOutput, stages } from "../guide/stages.ts";
import { escapeHtml, relativeTo } from "../html-text.ts";

const START = "start.html";
const SOURCES = "sources.html";
const TEAM = "team.html";
const ADP = "adp.html";
const TOOLS = `${SOURCES}#naparnik`;
const NUMBERS = `${SOURCES}#speed`;
const REQUIREMENTS = stageOutput("requirements");

/** The new place of every former page. A later part of a chapter (-02.html) goes where its chapter goes. */
const moves: ReadonlyMap<string, string> = new Map([
  ["journey.html", AI],
  ["practice.html", REQUIREMENTS],
  ["docs/sdlc-research.html", AI],
  ["docs/pilot.html", AI],
  ["docs/ai-dlc.html", AI],
  ["docs/ai-dlc/01-method.html", AI],
  ["docs/ai-dlc/02-onec.html", AI],
  ["docs/ai-dlc/03-transition.html", AI],
  ["docs/ai-dlc/04-background.html", AI],
  ["docs/ai-dlc/05-sources.html", SOURCES],
  ["docs/astra-platform.html", ADP],
  ["docs/business-cases.html", SOURCES],
  ["docs/decision.html", TOOLS],
  ["docs/tools.html", TOOLS],
  ["docs/evidence.html", NUMBERS],
  ["docs/measurement.html", NUMBERS],
  ["docs/learning.html", START],
  ["docs/operating-model.html", AI],
  ["docs/team-patterns.html", TEAM],
  ["templates/task.html", REQUIREMENTS],
  ["templates/stage-map.html", AI],
  ["templates/stage-map-example.html", AI],
  ["templates/choice-sheet.html", TOOLS],
  ["templates/choice-sheet-example.html", TOOLS],
  ["templates/case-card.html", NUMBERS],
  ["templates/case-card-example.html", NUMBERS],
  ["templates/training-plan.html", START],
  ["templates/training-plan-example.html", START],
  ["training/briefing.html", AI],
]);

/** Places of a former page, of its later parts too, that have a page of their own now. */
const places: Readonly<Record<string, ReadonlyMap<string, string>>> = {
  "journey.html": new Map(stages.map(({ id }): [string, string] => [id, stageOutput(id)])),
  "practice.html": new Map([
    ["choice", TOOLS],
    ["workflow", AI],
  ]),
  "docs/operating-model.html": new Map([["допуск-выпуск-и-откат", stageOutput("delivery")]]),
};

/** The address of the chapter a page was a part of. */
const chapterOf = (output: string): string => output.replace(PART_SUFFIX, "");

/** The places of a former page that lead to a page of their own, with the address of this page. */
export function ownPlaces(output: string): ReadonlyMap<string, string> {
  return places[chapterOf(output)] ?? new Map<string, string>();
}

/** Where a former address leads: the page and, after #, the place on it. */
export function movedTo(output: string): string {
  const target = moves.get(chapterOf(output));
  if (target === undefined) throw new Error(`No new place for the former address ${output}`);
  return target;
}

function headingOf(target: string): string {
  const output = target.replace(/#.*$/u, "");
  const page = guide.find((candidate) => candidate.output === output);
  if (!page) throw new Error(`No page ${output} for a former address`);
  return escapeHtml(page.heading);
}

/** The former page: its main link holds the places that went nowhere else, so a saved place shows the link. */
function formerPage({ output, ids }: FormerPage): GuidePage {
  const target = movedTo(output);
  const own = ownPlaces(output);
  const marks = ids.filter((id) => !own.has(id)).map((id) => `<span id="${id}"></span>`);
  const list = ids.flatMap((id) => {
    const place = own.get(id);
    if (place === undefined) return [];
    return `<li id="${id}"><a href="${relativeTo(output, place)}">${headingOf(place)}</a></li>`;
  });
  return {
    output,
    heading: "Страница переехала",
    description: `Теперь об этом страница «${headingOf(target)}».`,
    movedTo: target.replace(/#.*$/u, ""),
    main: [
      "<h1>Страница переехала</h1>",
      `<p class="moved"><a class="button" href="${relativeTo(output, target)}" data-moved>${marks.join("")}${headingOf(target)}${icon("right")}</a></p>`,
      list.length === 0 ? "" : `<ul class="moved-places">${list.join("\n")}</ul>`,
      `<script src="${relativeTo(output, "moved-page.js")}" defer></script>`,
    ].join("\n"),
  };
}

/** The pages for the former addresses. No menu and no link of the site leads to them. */
export function movedPages(former = formerPages): Page[] {
  return former.map((page) => ({ output: page.output, html: pageHtml(formerPage(page)) }));
}
