// The routes by role on the home page: which pages a role opens, in which order and how long each takes.
// No files, no network.

import { type CoursePage, coursePages } from "./course-pages.ts";
import { escapeHtml } from "./html-text.ts";

/** `href` is a page of the course or a section of it; minutes are its words divided by 180, rounded up. */
type Step = readonly [href: string, time: string];

interface Route {
  role: string;
  time: string;
  steps: readonly Step[];
  result: string;
}

const STAGES = "journey.html";
const STEP_BY_STEP = "docs/pilot.html";

export const routes: readonly Route[] = [
  {
    role: "Разработчик",
    time: "33 минуты чтения и упражнение",
    steps: [
      [STAGES, "4 мин"],
      ["practice.html", "5 мин"],
      [STEP_BY_STEP, "9 мин"],
      ["docs/decision.html#как-сравнить-инструменты", "3 мин, о данных и вариантах"],
      ["docs/team-patterns.html", "8 мин"],
      ["docs/learning.html#упражнение-разработчика-и-qa", "4 мин и упражнение"],
    ],
    result: "Изменение, тесты и протокол.",
  },
  {
    role: "Аналитик",
    time: "35 минут чтения, задание на 30-45 минут и упражнение",
    steps: [
      [STAGES, "4 мин"],
      ["practice.html", "5 мин"],
      [STEP_BY_STEP, "9 мин"],
      ["docs/sdlc-research.html", "8 мин и задание"],
      ["docs/team-patterns.html", "5 мин"],
      ["docs/learning.html", "4 мин и упражнение"],
    ],
    result: "Карта семи этапов своей заявки, постановка и таблица сценариев.",
  },
  {
    role: "Руководитель",
    time: "43 минуты чтения и два задания по 30-45 минут",
    steps: [
      [STAGES, "4 мин"],
      [STEP_BY_STEP, "7 мин"],
      ["docs/decision.html", "13 мин и задание"],
      ["docs/operating-model.html", "9 мин"],
      ["docs/measurement.html", "2 мин"],
      ["docs/learning.html", "8 мин и задание"],
    ],
    result: "Лист выбора, журнал измерений и план занятия.",
  },
];

/** The page a step opens: a section of a chapter bears the name of the chapter. */
function pageOf(href: string): CoursePage {
  const output = href.replace(/#.*$/u, "");
  const page = coursePages.find((candidate) => candidate.output === output);
  if (!page) throw new Error(`No course page is described for ${href}`);
  return page;
}

function stepHtml([href, time]: Step): string {
  return `<li><a href="${href}">${escapeHtml(pageOf(href).title)}</a><span>${time}</span></li>`;
}

function routeHtml({ role, time, steps, result }: Route): string {
  return `<div class="route"><h3>${role}</h3><p>${time}</p>
<ol>${steps.map(stepHtml).join("\n")}</ol>
<p><b>Что получится.</b> ${result}</p></div>`;
}

/** Three columns, one for each role. */
export function routesHtml(): string {
  return `<div class="routes">${routes.map(routeHtml).join("\n")}</div>`;
}
