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
import { caption, type ExampleTool, exampleTools } from "../tools.ts";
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

const addition = (
  icon: Way["adds"][number]["icon"],
  item: ExampleTool,
  work: string,
): Way["adds"][number] => ({
  icon,
  name: source(item === exampleTools.sync ? "gitsync" : "checks", item.name.replace(" ", "\u00A0")),
  note: `${work}<br>${caption(item)}`,
});

const branchCheck = addition("checks", exampleTools.bsl, "проверяет каждую ветку");

const rows: readonly Way[] = [
  {
    ...teamWays.storage,
    adds: [
      addition("tree", exampleTools.sync, "копия хранилища в Git"),
      addition("checks", exampleTools.bsl, "ищет ошибки в коде"),
    ],
    fresh: "видны авторы правок и ошибки",
  },
  {
    ...teamWays.designerGit,
    adds: [branchCheck, addition("check", exampleTools.vanessa, "повторяет действия в форме")],
    fresh: "ошибки видны до слияния",
  },
  {
    ...teamWays.edtGit,
    adds: [branchCheck, addition("check", exampleTools.unit, "тесты общих модулей")],
    fresh: "правку проверяет тест",
  },
];

const month = timeline([
  {
    title: "День 1",
    actions: [
      { who: "Тимлид", does: "выбирает проект" },
      { who: "Администратор", does: "готовит копию базы" },
    ],
  },
  {
    title: "Неделя 1",
    actions: [
      {
        who: "DevOps",
        does: "для старой базы включает предупреждения без остановки работы. В примере требуется ноль замечаний",
      },
    ],
  },
  {
    title: "Месяц",
    actions: [
      { who: "Разработчики", does: "исправляют только новые ошибки" },
      { who: "Тестировщик", does: "тестирует каждую правку" },
      { who: "Руководитель", does: "выбирает обязательные проверки", decides: true },
    ],
  },
]);

const tools = `<section class="part tools-part" id="tools"><span id="team"></span><h2>Инструменты: дополнить, не ломая работу</h2>${ways(rows, "right")}</section>
<section class="part"><h2>Как внедрить</h2>${month}${note("Сроки примерные")}</section>`;

const main = `<div>${formerPlaces.join("")}</div>
<div class="hero">${processTitle(false)}
${switcher(false)}</div>
${processHtml(false)}
${toTools}
<p class="tried">Новичок? <a href="start.html">Начните с учебной задачи</a>. <b>«Проверили»</b> на учебной 1С 8.5.4, Linux, 25-26.12.2026. 8.3 и Windows не проверяли. Остальное по документации. Заказчик вымышлен. <a href="${REFERENCE}">Пример на GitHub</a>. <a href="faq.html">Почему такие правила</a></p>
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
