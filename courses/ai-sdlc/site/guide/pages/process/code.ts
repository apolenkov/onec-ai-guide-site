// The stage "code". Only this file holds its text and pictures.

import { aiBubble, bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

export const code: StagePage = {
  id: "code",
  heading: "Код: черновик и правка",
  description: "Как агент пишет черновик кода 1С, а разработчик его принимает.",
  scene: {
    before: { who: "Разработчик", picture: bubble("Нужна проверка адреса") },
    ai: aiBubble("Черновик готов"),
    decision: { who: "Разработчик", picture: decided("Код принят") },
    result: { title: "Измененный код", items: ["Одна функция"] },
    wide: "even",
  },
};
