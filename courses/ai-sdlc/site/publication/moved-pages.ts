// The pages at the former addresses: each says where its subject is now and links there.
// moved-page.js takes a reader of the site there at once; without JavaScript and from a disk a reader follows the link.
// A recorded address without a new place stops the build, and so does an address outside the site that does not
// lead to the example repository. No files, no network.

import { EXAMPLE_URL, PART_SUFFIX } from "../../../../scripts/lib/site.ts";
import {
  AI,
  type CourseMove,
  courseMoves,
  type FormerPage,
  formerPages,
  HOME,
} from "../build-config.ts";
import { icon } from "../guide/components/icons.ts";
import { type GuidePage, type Page, pageHtml } from "../guide/components/layout.ts";
import { guide } from "../guide/guide-pages.ts";
import { stageAt, type StageId, stages } from "../guide/stages.ts";
import { escapeHtml, relativeTo } from "../html-text.ts";

const START = "start.html";
const SOURCES = "sources.html";
const ADP = "infra.html#adp";
const TEAM = `${AI}#tools`;
const TOOLS = `${SOURCES}#naparnik`;
const NUMBERS = `${SOURCES}#speed`;
/** The place of a stage on the page of the process with the AI. */
const stagePlace = (id: StageId): string => `${AI}#${id}`;
const REQUIREMENTS = stagePlace("requirements");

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
  ["team.html", TEAM],
  ["adp.html", ADP],
  ...stages.map(({ id }): [string, string] => [`process/${id}.html`, stagePlace(id)]),
]);

/** Places of a former page, of its later parts too, that have a page of their own now. */
const places: Readonly<Record<string, ReadonlyMap<string, string>>> = {
  "journey.html": new Map(stages.map(({ id }): [string, string] => [id, stagePlace(id)])),
  "practice.html": new Map([
    ["choice", TOOLS],
    ["workflow", AI],
  ]),
  "docs/operating-model.html": new Map([["допуск-выпуск-и-откат", stagePlace("delivery")]]),
};

/** The address of the chapter a page was a part of. */
const chapterOf = (output: string): string => output.replace(PART_SUFFIX, "");

/** The places of a former page that lead to a page of their own, with the address of this page. */
export function ownPlaces(output: string): ReadonlyMap<string, string> {
  return places[chapterOf(output)] ?? new Map<string, string>();
}

/** The course address and the place on GitHub that holds its subject, if the address is one of the course. */
const courseOf = (output: string): CourseMove | undefined =>
  courseMoves.find((move) => move.output === output);

/** Where a former address leads: the page and, after #, the place on it; a course address leads to the example. */
export function movedTo(output: string): string {
  const course = courseOf(output);
  if (course !== undefined) return course.to;
  const target = moves.get(chapterOf(output));
  if (target === undefined) throw new Error(`No new place for the former address ${output}`);
  return target;
}

/** The stage a target names, if it names one: the two pictures of the process hold the stages at their ids. */
function stageOf(target: string): StageId | undefined {
  const [output, place] = target.split("#");
  return output === AI || output === HOME ? stages.find(({ id }) => id === place)?.id : undefined;
}

/** The name of where a target leads: the stage, or else the whole page. */
function headingOf(target: string): string {
  const stage = stageOf(target);
  if (stage !== undefined) return escapeHtml(stageAt(stage).title);
  const output = target.replace(/#.*$/u, "");
  const page = guide.find((candidate) => candidate.output === output);
  if (!page) throw new Error(`No page ${output} for a former address`);
  return escapeHtml(page.heading);
}

/** A place outside the site belongs to the example repository, and to no other one. */
function leadsToExample(target: string): boolean {
  if (!URL.canParse(target)) return false;
  // The address as a browser reads it: "/../" may not lead to another repository.
  const { href } = new URL(target);
  return href === EXAMPLE_URL || href.startsWith(`${EXAMPLE_URL}/`);
}

/** The new place of a former address: the address of its link, the words on it and what the head says. */
interface Place {
  /** On the page it stands as a link: relative inside the site, as it is outside the site. */
  href: string;
  /** The words on the link. */
  name: string;
  /** What the head of the page says about the new place. */
  about: string;
  /** The address that search engines take instead of this page. */
  canonical: string;
}

/** The place of a recorded former address; a course address leads outside the site, to the example only. */
function placeOf(page: FormerPage | CourseMove): Place {
  if ("to" in page) {
    if (!leadsToExample(page.to))
      throw new Error(`A former address may leave the site only to ${EXAMPLE_URL}: ${page.output}`);
    return {
      href: page.to,
      name: escapeHtml(page.name),
      about: page.description,
      canonical: page.to,
    };
  }
  const target = movedTo(page.output);
  const name = headingOf(target);
  return {
    href: relativeTo(page.output, target),
    name,
    about: `Теперь об этом ${stageOf(target) === undefined ? "страница" : "этап"} «${name}».`,
    canonical: target.replace(/#.*$/u, ""),
  };
}

/** The saved places of a former page: empty marks where nothing else holds them, links where they have a page. */
function savedPlaces(output: string, ids: readonly string[]): { marks: string[]; list: string[] } {
  const own = ownPlaces(output);
  const saved = ids.map((id) => ({ id, at: own.get(id) }));
  return {
    marks: saved.filter(({ at }) => at === undefined).map(({ id }) => `<span id="${id}"></span>`),
    list: saved.flatMap(({ id, at }) =>
      at === undefined
        ? []
        : [`<li id="${id}"><a href="${relativeTo(output, at)}">${headingOf(at)}</a></li>`],
    ),
  };
}

/** The former page: its main link holds the places that went nowhere else, so a saved place shows the link. */
function formerPage(page: FormerPage | CourseMove): GuidePage {
  const { output } = page;
  const place = placeOf(page);
  const saved = savedPlaces(output, "ids" in page ? page.ids : []);
  return {
    output,
    heading: "Страница переехала",
    description: place.about,
    movedTo: place.canonical,
    main: [
      "<h1>Страница переехала</h1>",
      `<p class="moved"><a class="button" href="${place.href}" data-moved>${saved.marks.join("")}${place.name}${icon("right")}</a></p>`,
      saved.list.length === 0 ? "" : `<ul class="moved-places">${saved.list.join("\n")}</ul>`,
      `<script src="${relativeTo(output, "moved-page.js")}" defer></script>`,
    ].join("\n"),
  };
}

/** The pages for the former addresses: the recorded ones and the eight of the course. No menu and no link of the site leads to them. */
export function movedPages(
  former: readonly (FormerPage | CourseMove)[] = [...formerPages, ...courseMoves],
): Page[] {
  return former.map((page) => ({ output: page.output, html: pageHtml(formerPage(page)) }));
}
