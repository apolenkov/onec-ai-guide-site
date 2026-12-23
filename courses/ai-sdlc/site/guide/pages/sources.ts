// The page of sources. Only this file holds its text. Other pages link to the ids naparnik, gigachat, std709 and speed.

import type { GuidePage } from "../components/layout.ts";
import { source } from "../components/lists.ts";
import { aiTools } from "../stages.ts";

const HEADING = "Источники";
const CHECKED = "23.12.2026";

export const sources: GuidePage = {
  output: "sources.html",
  heading: HEADING,
  description: "Откуда каждая цифра и правило, какой ИИ доступен в России и когда это проверено.",
  main: [
    `<h1>${HEADING}</h1>`,
    source({
      ...aiTools.naparnik,
      title: aiTools.naparnik.name,
      text: "Помощник фирмы «1С» внутри среды EDT.",
      links: [["Руководство", "https://code.1c.ai/support/"]],
      checked: CHECKED,
    }),
    source({
      ...aiTools.gigachat,
      title: aiTools.gigachat.name,
      text: "Модель Сбера. Новым компаниям доступна через российское облако cloud.ru.",
      links: [
        ["Тарификация cloud.ru", "https://cloud.ru/docs/foundation-models/ug/topics/pricing"],
      ],
      checked: CHECKED,
    }),
    source({
      id: "std709",
      title: "Порядок разработки 1С",
      text: "Методическая рекомендация фирмы, не обязательный стандарт. Единого документа от заявки до поддержки не нашли.",
      links: [
        [
          "Технология разветвленной разработки, #std709",
          "https://its.1c.ru/db/content/v8std/src/200/100/i8100709.htm",
        ],
      ],
      checked: CHECKED,
    }),
    source({
      id: "speed",
      title: "×6,8 и до ×2",
      text: "С ИИ 22,85 ч, вручную 155,75 ч. Постановку и проверку отдельно не учитывали. Срок проекта автор оценил сам. По этапам ускорение не измеряли.",
      links: [
        [
          "Таблица и методика, 13.10.2026",
          "https://cifp.ru/2026/10/13/ii-v-proektah-1s-uskorenie-v-6-8-raza-na-realnyh-zadachah/",
        ],
      ],
      checked: CHECKED,
    }),
  ].join("\n"),
};
