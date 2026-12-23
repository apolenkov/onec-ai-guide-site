// The stage "design". Only this file holds its text and pictures.

import { aiBubble, bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

export const design: StagePage = {
  id: "design",
  heading: "Проект: где менять",
  description: "Как найти место правки в конфигурации 1С с помощью ИИ.",
  scene: {
    before: { who: "Разработчик", picture: bubble("Где проверять адрес?") },
    ai: aiBubble("Нашел модуль заказа"),
    decision: { who: "Разработчик", picture: decided("Место выбрано") },
    result: { title: "Что меняем", items: ["Модуль заказа"] },
    wide: "even",
  },
};
