// The stage "support" without the AI and with it. Only this file holds its texts and pictures.

// The order comes from the site: the exchange was left out of the plan at the stage "design".

import { papers } from "../../components/lists.ts";
import { onecWindow } from "../../components/screens/onec-window.ts";
import { bubble, decided, note, person } from "../../components/speech.ts";
import type { StageView } from "../../components/walk.ts";

export const support: StageView = {
  standard: {
    came:
      person("Менеджеры") +
      papers(["Заказ с сайта пришел без адреса", "Курьер не знал, куда ехать", "Где накладная?"]),
    does: "повторяет ошибку на копии базы",
    tool: "Трекер задач",
    picture:
      onecWindow({
        title: "Загрузка заказа с сайта",
        commands: ["Загрузить"],
        done: "Загружен",
        fields: [["Адрес", ""]],
      }) + papers(["Предупреждения нет: заказы с сайта в план не входили"]),
    tried: {
      ran: "Заказ, созданный без формы, провелся без предупреждения",
      not: "Настоящий обмен с сайтом не проверяли",
    },
    result: ["Проверять адрес и в заказах с сайта"],
    returnsTo: "requirements",
  },
  withAi: {
    picture:
      papers(["Тема: адрес, два обращения", "Тема: печать, одно"], "ai") +
      note("Имена и телефоны убрали до отправки в ИИ"),
    decision: bubble("Курьер и сайт: одна причина") + decided("Заводим новую заявку"),
  },
};
