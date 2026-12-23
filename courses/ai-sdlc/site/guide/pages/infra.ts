// Where a developer of 1C works: the code inside the company, the AI inside or outside, three places for a workplace.
// Everything here is read in documents; nobody has run it.

import { icon } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { options } from "../components/lists.ts";
import { node, pilot, places, wire } from "../components/net.ts";
import { button, note } from "../components/speech.ts";
import { aiTools } from "../stages.ts";

const HEADING = "Где работает разработчик 1С";
const DESK = "Удаленный стол";
const toolLink = `<a href="sources.html#${aiTools.naparnik.id}">${aiTools.naparnik.name}</a>`;

const net = [
  '<h2 class="hidden-text">Схема контура</h2>',
  '<p class="net-outside"><b>Снаружи</b></p><p class="zone"><b>Контур компании</b></p>',
  node({
    place: "n-pc",
    kind: "plain",
    icon: "person",
    title: "Ноутбук",
    text: "под контролем компании, без кода",
  }),
  wire("a-pc", "экран"),
  node({
    place: "n-desk",
    kind: "onec",
    icon: "code",
    title: DESK,
    text: "Termidesk или RDP: Windows, EDT, копия базы",
  }),
  wire("a-git", "код"),
  node({
    place: "n-adp",
    kind: "plain",
    icon: "tree",
    title: "ADP",
    text: "GitFlic, как GitHub. Есть ИИ-агенты, на\u00A01С не пробовали",
  }),
  wire("a-ci", "задание"),
  node({
    place: "n-run",
    kind: "onec",
    icon: "checks",
    title: "Сборка 1С",
    text: "отдельная машина: EDT, тесты",
  }),
  wire("a-out wire-down", "обновление"),
  node({
    place: "n-out",
    kind: "person",
    icon: "person",
    title: "Выпуск",
    text: "разрешает человек",
  }),
  wire("a-ask wire-down", "вопрос с кодом", `<b class="net-from">${icon("code")}${DESK}</b>`),
  node({
    place: "n-ib",
    kind: "person",
    icon: "person",
    title: "Какой ИИ?",
    text: "решает безопасность",
  }),
  wire("a-own", "внутри"),
  node({
    place: "n-own",
    kind: "ai",
    icon: "ai",
    title: '<a href="sources.html#gigachat-own">Своя модель</a>',
    text: "GigaChat у себя, с EDT не проверяли",
  }),
  '<b class="net-or">или</b>',
  wire("a-cloud wire-back", "наружу"),
  node({
    place: "n-cloud",
    kind: "ai",
    icon: "ai",
    title: toolLink,
    text: "серверы фирмы 1С",
  }),
].join("");

const variants = options([
  {
    title: "1. На ноутбуке",
    picture: `${places([
      ["Ноутбук", ["EDT"]],
      ["Рядом", ["Сборка"]],
      ["ADP", ["Код"]],
    ])}<p>Для пробы: 1-2 человека. Код лежит на ноутбуке</p>`,
  },
  {
    title: "2. Рядом с ADP",
    picture: `${places([
      ["Ноутбук", []],
      ["Рядом", ["EDT", "Сборка"]],
      ["ADP", ["Код"]],
    ])}<p>На ноутбуке кода нет. Стол собираете сами</p>`,
    chosen: "Советуем команде",
  },
  {
    title: "3. Внутри ADP",
    picture: `${places([
      ["Ноутбук", []],
      ["Рядом", []],
      ["ADP", ["EDT?", "Сборка?", "Код"]],
    ])}<p>Стола, шаблона 1С не нашли</p>`,
  },
]);

const checks = pilot("Проверить пилотом", [
  "Сборка 1С из GitFlic",
  "День в EDT на удаленном столе",
  "Лицензия 1С после пересоздания стола",
  "Вход только с учтенных машин",
]);

const main = `<div class="hero"><h1>${HEADING}</h1><p class="lead"><a href="https://astra.ru/software-services/pk/astra-dev-platform/">ADP</a>, платформа Астры, хранит код и запускает сборку. Стола 1С в\u00A0ней не нашли: ставьте его рядом</p></div>
<div class="net">${net}</div>
<section class="part"><h2>Куда поставить рабочее место</h2>${variants}</section>
${checks}
${note("По документации на 23.12.2026, сами не запускали")}
${button("sources.html#team-and-infra", "Источники")}`;

export const infra: GuidePage = {
  output: "infra.html",
  heading: HEADING,
  description: "Где работать разработчику 1С: удаленный стол, ADP, сборка и куда уходит код.",
  style: "styles/sections.css",
  main,
};
