// The stage "review". Only this file holds its text and pictures.

import { aiBubble, bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

export const review: StagePage = {
  id: "review",
  heading: "Ревью: что пропустили",
  description: "Как ИИ ищет ошибки в коде 1С, а ревьюер решает, что исправить.",
  scene: {
    before: { who: "Разработчик", picture: bubble("Посмотрите правку") },
    ai: aiBubble("Есть замечание"),
    decision: { who: "Ревьюер", picture: decided("Исправить до слияния") },
    result: { title: "После ревью", items: ["Замечание закрыто"] },
    wide: "even",
  },
};
