// По старому адресу объясняем, куда переехал материал.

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
const stagePlace = (id: StageId): string => `${AI}#${id}`;
const REQUIREMENTS = stagePlace("requirements");

/** Для продолжения главы (-02.html) берём тот же адрес, что и для первой части. */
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

/** Учитываем якоря всех частей старой главы. */
const places: Readonly<Record<string, ReadonlyMap<string, string>>> = {
  "journey.html": new Map(stages.map(({ id }): [string, string] => [id, stagePlace(id)])),
  "practice.html": new Map([
    ["choice", TOOLS],
    ["workflow", AI],
  ]),
  "docs/operating-model.html": new Map([["допуск-выпуск-и-откат", stagePlace("delivery")]]),
};

/** Адрес главы, в которую входила страница. */
const chapterOf = (output: string): string => output.replace(PART_SUFFIX, "");

/** Для некоторых якорей есть отдельные страницы. */
export function ownPlaces(output: string): ReadonlyMap<string, string> {
  return places[chapterOf(output)] ?? new Map<string, string>();
}

const courseOf = (output: string): CourseMove | undefined =>
  courseMoves.find((move) => move.output === output);

/** Новая страница и якорь после решётки. */
export function movedTo(output: string): string {
  const course = courseOf(output);
  if (course !== undefined) return course.to;
  const target = moves.get(chapterOf(output));
  if (target === undefined) throw new Error(`No new place for the former address ${output}`);
  return target;
}

/** Этап может встречаться на обеих схемах. */
function stageOf(target: string): StageId | undefined {
  const [output, place] = target.split("#");
  return output === AI || output === HOME ? stages.find(({ id }) => id === place)?.id : undefined;
}

/** Если этап не указан, называем всю страницу. */
function headingOf(target: string): string {
  const stage = stageOf(target);
  if (stage !== undefined) return escapeHtml(stageAt(stage).title);
  const output = target.replace(/#.*$/u, "");
  const page = guide.find((candidate) => candidate.output === output);
  if (!page) throw new Error(`No page ${output} for a former address`);
  return escapeHtml(page.heading);
}

/** За пределы сайта разрешаем переход только в репозиторий примера. */
function leadsToExample(target: string): boolean {
  if (!URL.canParse(target)) return false;
  // Нормализуем путь как браузер, чтобы /../ не выводил в другой репозиторий.
  const { href } = new URL(target);
  return href === EXAMPLE_URL || href.startsWith(`${EXAMPLE_URL}/`);
}

interface Place {
  /** Внутри сайта используем относительные ссылки. */
  href: string;
  name: string;
  /** Описание переезда для заголовка страницы. */
  about: string;
  /** Канонический адрес для поисковых систем. */
  canonical: string;
}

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

/** Для старых якорей без содержимого оставляем пустые метки. */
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

/** Якоря без отдельного назначения ведут на основную ссылку страницы. */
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

export function movedPages(
  former: readonly (FormerPage | CourseMove)[] = [...formerPages, ...courseMoves],
): Page[] {
  return former.map((page) => ({ output: page.output, html: pageHtml(formerPage(page)) }));
}
