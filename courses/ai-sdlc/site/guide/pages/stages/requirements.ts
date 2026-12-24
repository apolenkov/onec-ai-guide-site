// The stage "requirements" without the AI and with it. Only this file holds its texts and pictures.

import { options, papers } from "../../components/lists.ts";
import { type OnecWindow, onecWindow } from "../../components/screens/onec-window.ts";
import { bubble, decided, person } from "../../components/speech.ts";
import { recommended, type StageView } from "../../components/walk.ts";

const order: OnecWindow = {
  title: "Заказ покупателя",
  commands: ["Провести", "Записать"],
  fields: [
    ["Клиент", "Ромашка"],
    ["Адрес", ""],
  ],
};

export const requirements: StageView = {
  standard: {
    came: person("Заказчик") + bubble("Пусть 1С предупреждает, если адрес пустой"),
    does: "спрашивает: заказ без адреса остановить или провести, то есть записать в учет?",
    tool: "Трекер задач",
    picture: options(
      [
        {
          title: "Остановить и спросить",
          picture: onecWindow({
            ...order,
            question: { text: "Адрес пустой. Провести?", answers: ["Да", "Нет"] },
          }),
        },
        {
          title: "Провести и предупредить",
          picture: onecWindow({
            ...order,
            done: "Проведен",
            warning: "Адрес доставки не заполнен",
          }),
          chosen: "Так решил заказчик",
        },
      ],
      { inPart: true },
    ),
    result: [
      "Адрес есть: провести молча",
      "Адреса нет: предупредить и провести",
      "Черновик: сохранить молча",
    ],
    source: recommended("у проекта одна цель и конечный список изменений"),
  },
  withAi: {
    picture: papers(["Проверить адрес в заказе", "Показать предупреждение"], "ai"),
    decision: bubble("Забыли черновик: его сохраняем молча") + decided("Список согласован"),
  },
};
