// The stage "delivery". Only this file holds its text and pictures.

import { iconRow } from "../../components/icons.ts";
import { checkList, options, papers, steps } from "../../components/lists.ts";
import { onecWindow } from "../../components/screens/onec-window.ts";
import { aiBubble, bubble, note } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

const rollout = steps([
  { icon: "box", title: "Копия базы", content: "" },
  { icon: "download", title: "Обновление", content: "" },
  { icon: "checks", title: "Проверка на заказе", content: "" },
]);

export const delivery: StagePage = {
  id: "delivery",
  heading: "Выпуск: обновить или вернуть",
  description: "Как обновить рабочую базу 1С, что пишет ИИ и когда возвращают копию.",
  scene: {
    before: {
      who: "Разработчик",
      picture:
        checkList([
          ["ok", "Правка в Git"],
          ["ok", "Ревью пройдено"],
          ["ok", "Проверено в тестовой базе"],
        ]) + note("Правки 1С лежат в хранилище (Конфигуратор) или в Git (EDT)"),
    },
    ai: aiBubble("Сообщение коммита: предупреждение о пустом адресе при проведении"),
    decision: {
      who: "Ответственный",
      picture:
        bubble("Менеджерам: если адрес пуст, 1С предупредит и проведет заказ") +
        rollout +
        options([
          {
            title: "Оставить",
            picture: onecWindow({
              title: "Заказ покупателя",
              done: "Проведен",
              warning: "Адрес не заполнен",
            }),
            chosen: "Работает, оставляем",
          },
          {
            title: "Вернуть копию",
            picture: iconRow(["left", "box"]) + papers(["Заказы после копии пропадут"]),
          },
        ]),
    },
    result: {
      title: "После выпуска",
      items: ["Новая версия в работе", { text: "Объявление у менеджеров", team: true }],
    },
  },
};
