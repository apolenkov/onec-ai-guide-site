// The stage "review". Only this file holds its text and pictures.
// The error in the code is made up for teaching: the rule of the example warns and never stops the order.

import { bslCode } from "../../components/code.ts";
import { aiBubble, bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

const WRONG_LINE = "Отказ = Истина;";

export const review: StagePage = {
  id: "review",
  heading: "Ревью: что пропустили",
  description: "Как ИИ ищет ошибки в коде 1С, а ревьюер решает, что исправить.",
  scene: {
    before: { who: "Разработчик", picture: bubble("Добавил предупреждение. Посмотрите") },
    ai:
      bslCode({
        title: "Учебная ошибка в модуле формы",
        code: `Если ПустаяСтрока(Адрес) Тогда
  Сообщить("Адрес пуст");
  ${WRONG_LINE}`,
        marked: [WRONG_LINE],
      }) + aiBubble("Эта строка отменит запись, и заказ не проведется"),
    decision: {
      who: "Ревьюер",
      picture:
        decided("Убрать строку") +
        bslCode({
          title: "Исправлено",
          code: `Сообщить("Адрес пуст");
${WRONG_LINE}`,
          removed: [WRONG_LINE],
        }),
    },
    result: {
      title: "После ревью",
      items: ["Заказ без адреса проводится", "Правка идет в тесты"],
    },
    wide: "ai",
  },
};
