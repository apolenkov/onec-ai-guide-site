// The infrastructure on one page: where a developer of 1C works, what stands beside ADP, what to buy and how to try it.
// Everything here is read in documents; nobody has run it.

import type { GuidePage } from "../components/layout.ts";
import { button, note } from "../components/speech.ts";
import { pilotSteps, purchase } from "./infra-buy.ts";
import { companyNet } from "./infra-net.ts";
import { connections, workplaces } from "./infra-places.ts";
import { hours, needed } from "./infra-work.ts";

const HEADING = "Где работает разработчик 1С";

interface Section {
  /** The place after # that the line of jumps and other pages lead to. */
  id: string;
  /** The short name in the line of jumps. */
  jump: string;
  heading: string;
  /** HTML of the components. */
  content: string;
}

const sections: readonly Section[] = [
  {
    id: "place",
    jump: "Рабочее место",
    heading: "Куда поставить рабочее место",
    content: workplaces,
  },
  {
    id: "connect",
    jump: "Подключение",
    heading: "Как разработчик подключается",
    content: connections,
  },
  {
    id: "day",
    jump: "День разработчика",
    heading: "День разработчика",
    content: hours + note("Пример дня, время примерное. Ночное обновление настраиваете сами"),
  },
  { id: "adp", jump: "Части ADP", heading: "Что из ADP нужно 1С", content: needed },
  { id: "buy", jump: "Что купить", heading: "Что нужно купить и кого позвать", content: purchase },
];

const jumps = [...sections, { id: "pilot", jump: "Пилот" }]
  .map(({ id, jump }) => `<li><a href="#${id}">${jump}</a></li>`)
  .join("");

const shown = sections
  .map(
    ({ id, heading, content }) =>
      `<section id="${id}" class="part"><h2>${heading}</h2>${content}</section>`,
  )
  .join("\n");

const main = `<div class="hero"><h1>${HEADING}</h1><p class="lead"><a href="https://astra.ru/software-services/pk/astra-dev-platform/">ADP</a>, платформа Астры, хранит код и дает задание на сборку. Стол, машину сборки и сервер 1С ставите рядом</p>${note("ADP у нас нет, сами не запускали: все по документам на 24.12.2026")}</div>
<nav class="jump" aria-label="На этой странице"><ul>${jumps}</ul></nav>
${companyNet}
${shown}
<div id="pilot">${pilotSteps}</div>
${note("Шаг не прошел: дальше не покупаем")}
${button("sources.html#team-and-infra", "Источники")}`;

export const infra: GuidePage = {
  output: "infra.html",
  heading: HEADING,
  description: "Где работать разработчику 1С: удаленный стол, ADP, сборка и куда уходит код.",
  style: "styles/sections.css",
  main,
};
