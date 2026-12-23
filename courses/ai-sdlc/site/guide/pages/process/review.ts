// The stage "review". Only this file holds its text and pictures.
// The code is the end of the call shown at the stage "code" with one line added by us: the rule of the example
// warns and never stops the order.

import { bslCode } from "../../components/code.ts";
import { aiBubble, bubble, decided } from "../../components/speech.ts";
import { messageCall } from "../../example-code.ts";
import type { StagePage } from "../../stage-page.ts";

const WRONG_LINE = "Отказ = Истина;";
const WRONG_CALL = [...messageCall, `\t${WRONG_LINE}`].join("\n");

export const review: StagePage = {
  id: "review",
  heading: "Ревью: что пропустили",
  description: "Как ИИ ищет ошибки в коде 1С, а ревьюер решает, что исправить.",
  scene: {
    before: { who: "Разработчик", picture: bubble("Добавил предупреждение. Посмотрите") },
    ai:
      bslCode({
        title: "Тот же модуль, ошибку добавили мы",
        code: WRONG_CALL,
        marked: [WRONG_LINE],
      }) + aiBubble("Эта строка отменит запись, и заказ не проведется"),
    decision: {
      who: "Ревьюер",
      picture:
        decided("Убрать строку") +
        bslCode({ title: "Исправлено", code: WRONG_CALL, removed: [WRONG_LINE] }),
    },
    result: {
      title: "После ревью",
      items: [
        { text: "Правка идет в тесты", team: true },
        { text: "Проведение заказа: проверить", done: false },
      ],
    },
    wide: "even",
  },
};
