// The stage "delivery". Only this file holds its text and pictures.

import { aiBubble, bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

export const delivery: StagePage = {
  id: "delivery",
  heading: "Выпуск: обновить и откатить",
  description: "Как подготовить выпуск доработки 1С и описание версии с помощью ИИ.",
  scene: {
    before: { who: "Ответственный", picture: bubble("Копия базы готова") },
    ai: aiBubble("Описание версии"),
    decision: { who: "Ответственный", picture: decided("Выпускаем") },
    result: { title: "Выпуск", items: ["Можно откатить"] },
    wide: "even",
  },
};
