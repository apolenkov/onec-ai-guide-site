// The home page, the standard: the seven stages of a change in 1C as a team does them without the AI.

import { recorded } from "../../../../../scripts/recorded-addresses.ts";
import { AI, HOME } from "../../build-config.ts";
import { placeOf, processHtml, switcher } from "../components/diagrams/process.ts";
import type { GuidePage } from "../components/layout.ts";
import { button } from "../components/speech.ts";
import { stages } from "../stages.ts";

const HEADING = "Стандарт разработки 1С";

/** The saved places of the former home page: a stage keeps its own, the others lead to the top. */
const ownPlaces = new Set(["main", ...stages.map(({ id }) => placeOf(id))]);
const formerPlaces = (recorded.pages[HOME] ?? [])
  .filter((id) => !ownPlaces.has(id))
  .map((id) => `<span id="${id}"></span>`);

const main = `<div>${formerPlaces.join("")}</div>
<div class="hero"><h1>${HEADING}</h1>
${switcher(false)}
<p class="lead">Этапы собрали мы: <a href="sources.html#std709">единого стандарта на весь путь у 1С не нашли</a></p>
<p class="verdict">Руководителю: 1С:Напарник экономит разработчику около 2&nbsp;ч в&nbsp;неделю (оценка&nbsp;2025), но ускорение команды не доказано. <a href="price.html">Когда окупится</a></p></div>
${processHtml(false)}
${button(AI, "Добавить ИИ")}`;

export const home: GuidePage = {
  output: HOME,
  heading: HEADING,
  description: "Семь этапов доработки 1С: инструменты, кто делает и какой результат.",
  main,
};
