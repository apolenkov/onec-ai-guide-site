// The stage "requirements" without the AI and with it. Only this file holds its texts and pictures.

import { options, papers } from "../../components/lists.ts";
import { type OnecWindow, onecWindow } from "../../components/screens/onec-window.ts";
import { bubble, decided, person } from "../../components/speech.ts";
import { recommended, type StageView } from "../../components/walk.ts";
import { aiProofs, standardProofs } from "../../reference.ts";

const order: OnecWindow = {
  title: "Заказ покупателя",
  commands: ["Провести", "Записать"],
  fields: [
    ["Клиент", "Ромашка"],
    ["Телефон", ""],
  ],
};

export const requirements: StageView = {
  standard: {
    came: person("Заказчик") + bubble("Пусть 1С напоминает, если в заказе нет телефона"),
    does: "спрашивает: заказ без телефона остановить или провести, то есть учесть в отчетах?",
    tool: "Трекер задач",
    picture: options([
      {
        title: "Остановить и спросить",
        picture: onecWindow({
          ...order,
          question: { text: "Нет телефона. Провести?", answers: ["Да", "Нет"] },
        }),
      },
      {
        title: "Провести и предупредить",
        picture: onecWindow({
          ...order,
          done: "Проведен",
          warning: "Нет телефона",
        }),
        chosen: "Так решил заказчик",
      },
    ]),
    result: [
      "Телефон есть: провести молча",
      "Телефона нет: предупредить и провести",
      "Черновик: сохранить молча",
    ],
    source: recommended("у проекта одна цель и конечный список изменений"),
    proof: standardProofs.requirements,
  },
  withAi: {
    picture: papers(["Проверить телефон в заказе", "Показать предупреждение"], "ai"),
    decision: bubble("Забыли черновик: его сохраняем молча") + decided("Список согласован"),
    proof: aiProofs.requirements,
  },
};
