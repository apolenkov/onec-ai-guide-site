// Where a developer of 1C works: the code inside the company, the AI inside or outside, three places for a workplace.
// Everything here is read in documents; nobody has run it.

import { aiFork, node, pilot, places, sides, wire } from "../components/diagrams/net.ts";
import { icon } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { options } from "../components/lists.ts";
import { note } from "../components/speech.ts";
import { aiTools } from "../stages.ts";

const HEADING = "Где работает разработчик 1С";
const DESK = "Удаленный стол";
const toolLink = `<a href="sources.html#${aiTools.naparnik.id}">${aiTools.naparnik.name}</a>`;

const net = [
  '<h2 class="hidden-text">Схема контура</h2>',
  sides,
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
    text: "Termidesk или RDP: Windows, EDT (это среда разработки 1С), копия базы",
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
  aiFork(DESK, "GigaChat у себя, с EDT не проверяли", toolLink),
].join("");

const variants = options(
  [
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
  ],
  { inPart: true },
);

const checks = pilot("Проверить пилотом", [
  "Сборка 1С из GitFlic",
  "День в EDT на удаленном столе",
  "Лицензия 1С после пересоздания стола",
  "Вход только с учтенных машин",
]);

const main = `<div class="hero"><h1>${HEADING}</h1><p class="lead"><a href="https://astra.ru/software-services/pk/astra-dev-platform/">ADP</a>, платформа Астры, хранит код и запускает сборку. Стола 1С в\u00A0ней не нашли: ставьте его рядом</p></div>
<div class="net">${net}</div>
<p class="next next-pair"><a class="button" href="adp.html">ADP подробно: ресурсы и рабочий день${icon("right")}</a><a class="button button-quiet" href="sources.html#team-and-infra">Источники</a></p>
<section class="part"><h2>Куда поставить рабочее место</h2>${variants}</section>
${checks}
${note("По документации на 23.12.2026, сами не запускали")}`;

export const infra: GuidePage = {
  output: "infra.html",
  heading: HEADING,
  description: "Где работать разработчику 1С: удаленный стол, ADP, сборка и куда уходит код.",
  style: "styles/sections.css",
  main,
};
