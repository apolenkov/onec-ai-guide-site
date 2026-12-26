// The stage "review" without the AI and with it. Only this file holds its texts and pictures.

// Without the AI the reviewer finds a function named differently from what the test expects.
// With the AI the code is the end of the call shown at the stage "code" with one line added by us:
// the rule of the example warns and never stops the order.

import { checkList } from "../../components/lists.ts";
import { bslCode } from "../../components/screens/code.ts";
import { aiBubble, decided } from "../../components/speech.ts";
import { compact, recommended, type StageView } from "../../components/walk.ts";
import { messageCall } from "../../example-code.ts";
import { aiProofs, PLATFORM_TRIALS, standardProofs } from "../../reference.ts";
import { exampleTools, namedCaption } from "../../tools.ts";

const WRONG_NAME = "Функция НужноПредупреждениеБезТелефона(Телефон, Проведение) Экспорт";
const RIGHT_NAME = "Функция НужноПредупреждениеОТелефоне(Телефон, Проведение) Экспорт";

const WRONG_LINE = "Отказ = Истина;";
const WRONG_CALL = compact([...messageCall, `\t\t${WRONG_LINE}`]);

export const review: StageView = {
  standard: {
    does: "проверяет правку",
    tool: `Проверка конфигурации, ${namedCaption(exampleTools.bsl)}`,
    picture:
      checkList([
        ["ok", "Проверка конфигурации"],
        ["ok", "BSL\u00A0LS: код по правилам"],
        ["fail", "Имя функции чужое"],
      ]) +
      bslCode({
        title: "Общий модуль",
        code: `${WRONG_NAME}\n${RIGHT_NAME}`,
        removed: [WRONG_NAME],
        added: [RIGHT_NAME],
      }),
    tried: {
      ran: "проверки модулей и конфигурации прошли. Чужое имя функции поймал тест: в задании имя не назвали. Сверху добавили процедуру: по номерам строк новых замечаний 4, по тексту и числу 3. Верно второе",
    },
    result: ["Замечание исправлено", "Основную правку проверила другая модель"],
    source:
      recommended("проверять с максимальными настройками") +
      `<a href="faq.html#one-module">Проба 25.12.2026</a> <a href="${PLATFORM_TRIALS}">Повторить</a>`,
    proof: standardProofs.review,
  },
  withAi: {
    picture:
      bslCode({ title: "Ошибку добавили мы", code: WRONG_CALL, marked: [WRONG_LINE] }) +
      aiBubble("Эта строка отменит запись, и заказ не проведется"),
    decision: decided("Убрать строку"),
    proof: aiProofs.review,
  },
};
