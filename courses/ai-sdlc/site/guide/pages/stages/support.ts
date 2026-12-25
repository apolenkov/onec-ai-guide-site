// The stage "support" without the AI and with it. Only this file holds its texts and pictures.

// A filed order lost the tail of its number: the attribute held ten characters, a number has sixteen.

import { papers } from "../../components/lists.ts";
import { onecWindow } from "../../components/screens/onec-window.ts";
import { bubble, decided, note, person } from "../../components/speech.ts";
import type { StageView } from "../../components/walk.ts";
import { standardProofs } from "../../reference.ts";

export const support: StageView = {
  standard: {
    came:
      person("Менеджеры") +
      papers(["Телефон в заказе обрезан", "Курьер не дозвонился", "Где накладная?"]),
    does: "повторяет ошибку на копии базы",
    tool: "Трекер задач",
    picture:
      onecWindow({
        title: "Заказ покупателя",
        fields: [["Телефон", "+7 900 000"]],
        done: "Записан",
      }) + papers(["Длина реквизита 10 знаков, а в номере 16"]),
    tried: { ran: "в версии 1.1.0 номер обрезался, в 1.1.1 сохранился целиком" },
    result: ["Хранить номер целиком"],
    returnsTo: "requirements",
    proof: standardProofs.support,
  },
  withAi: {
    picture:
      papers(["Тема: телефон, два обращения", "Тема: печать, одно"], "ai") +
      note("Имена и телефоны убрали до отправки в ИИ"),
    decision: bubble("Обрезан и не дозвонились: одна причина") + decided("Заводим новую заявку"),
  },
};
