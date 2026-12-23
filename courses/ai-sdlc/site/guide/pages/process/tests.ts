// The stage "tests". Only this file holds its text and pictures.

import { aiBubble, bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

export const tests: StagePage = {
  id: "tests",
  heading: "Тесты: все ли случаи",
  description: "Как ИИ пишет черновик теста для 1С, а тестировщик его запускает.",
  scene: {
    before: { who: "Тестировщик", picture: bubble("Что проверить?") },
    ai: aiBubble("Черновик теста"),
    decision: { who: "Тестировщик", picture: decided("Запустил сам") },
    result: { title: "Прогон", items: ["Все прошли"] },
    wide: "even",
  },
};
