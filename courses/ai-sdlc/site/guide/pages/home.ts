// The home page, the standard: the seven stages of a change in 1C as a team does them without the AI.

import { recorded } from "../../../../../scripts/recorded-addresses.ts";
import { AI, HOME } from "../../build-config.ts";
import {
  placeOf,
  PROCESS_TITLES,
  processHtml,
  processTitle,
  switcher,
} from "../components/diagrams/process.ts";
import { teamWays, timeline, type Way, ways } from "../components/diagrams/ways.ts";
import type { GuidePage } from "../components/layout.ts";
import { button, note } from "../components/speech.ts";
import { standardWalk, toTools } from "../components/walk.ts";
import { REFERENCE } from "../reference.ts";
import { stages } from "../stages.ts";
import { stageViews } from "./stages/views.ts";

const HEADING = PROCESS_TITLES.standard;

/** The saved places of the former home page: a stage keeps its own, the team and its tools stand at the tools,
 * the others lead to the top. */
const ownPlaces = new Set([
  "main",
  "tools",
  "team",
  ...stages.flatMap(({ id }) => [id, placeOf(id)]),
]);
const formerPlaces = (recorded.pages[HOME] ?? [])
  .filter((id) => !ownPlaces.has(id))
  .map((id) => `<span id="${id}"></span>`);

const source = (id: string, name: string): string => `<a href="sources.html#${id}">${name}</a>`;

const exampleLink = (path: string, text: string): string =>
  `<a href="${REFERENCE}/blob/main/${path}">${text}</a>`;

const bslExample = exampleLink("docs/gates.md", "в примере");
const checks = (note = bslExample): Way["adds"][number] => ({
  icon: "checks",
  name: source("checks", "BSL\u00A0LS"),
  note,
});

const rows: readonly Way[] = [
  {
    ...teamWays.storage,
    adds: [
      {
        icon: "tree",
        name: source("gitsync", "gitsync"),
        note: "копия хранилища в Git; в примере нет",
      },
      checks(`анализ: ${bslExample}`),
    ],
    fresh: "видно, кто что менял и где ошибки",
  },
  {
    ...teamWays.designerGit,
    adds: [
      checks(),
      { icon: "check", name: source("checks", "Vanessa"), note: "формы; в примере нет" },
    ],
    fresh: "ошибки видны до слияния",
  },
  {
    ...teamWays.edtGit,
    adds: [
      checks(),
      {
        icon: "check",
        name: source("checks", "YAxUnit"),
        note: `тесты: ${exampleLink("tests/yaxunit/README.md", "в примере вручную")}`,
      },
    ],
    fresh: "правку проверяет тест",
  },
];

const month = timeline([
  {
    title: "День 1",
    actions: [
      { who: "Тимлид", does: "выбирает один проект для пробы" },
      { who: "Администратор", does: "готовит копию базы" },
    ],
  },
  {
    title: "Неделя 1",
    actions: [
      { who: "DevOps", does: "включает проверки: показывают ошибки, работу не останавливают" },
    ],
  },
  {
    title: "Месяц",
    actions: [
      { who: "Разработчики", does: "исправляют ошибки только в новом коде" },
      { who: "Тестировщик", does: "пишет тест на каждую новую правку" },
      { who: "Руководитель", does: "решает, какие проверки сделать обязательными", decides: true },
    ],
  },
]);

const tools = `<section class="part tools-part" id="tools"><span id="team"></span><h2>Инструменты: дополнить, не ломая работу</h2>${ways(rows, "right")}</section>
<section class="part"><h2>Как внедрить</h2>${month}${note("Порядок по неделям: наш совет, не правило 1С")}</section>`;

const main = `<div>${formerPlaces.join("")}</div>
<div class="hero">${processTitle(false)}
${switcher(false)}</div>
${processHtml(false)}
${toTools}
<p class="tried">Впервые в 1С? <a href="start.html">Начните с учебной задачи</a>. <b>«Проверили»</b> — сами, учебная 1С 8.5.4 Linux, 25.12.2026. 8.3 и Windows не запускали: повторите на копии базы. Остальное по документации, заказчик придуман. <a href="${REFERENCE}">Пример от просьбы до выпуска</a>. <a href="faq.html">Почему такие правила</a></p>
${standardWalk(stageViews)}
${tools}
${button(AI, "Процесс с ИИ")}
<script src="page-controls.js" defer></script>`;

export const home: GuidePage = {
  output: HOME,
  heading: HEADING,
  description: "Семь этапов доработки 1С: инструменты, кто делает и какой результат.",
  style: "styles/sections.css",
  main,
};
