// The stage "support". Only this file holds its text and pictures.

import { aiBubble, bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

export const support: StagePage = {
  id: "support",
  heading: "Поддержка: что болит",
  description:
    "Как ИИ раскладывает обращения пользователей 1С по темам, а человек выбирает заявку.",
  scene: {
    before: { who: "Пользователь", picture: bubble("Заказ не находится") },
    ai: aiBubble("Тема: поиск заказа"),
    decision: { who: "Поддержка", picture: decided("Берем в работу") },
    result: { title: "Новая заявка", items: ["Возврат к требованиям"] },
    wide: "even",
  },
};
