// The stage "delivery" without the AI and with it. Only this file holds its texts and pictures.

import { icon, type IconName } from "../../components/icons.ts";
import { aiBubble, bubble, decided, note } from "../../components/speech.ts";
import type { StageView } from "../../components/walk.ts";

const rollout: readonly (readonly [sign: IconName, title: string])[] = [
  ["box", "Копия базы"],
  ["download", "Обновление"],
  ["checks", "Проверка на заказе"],
];

const shownRollout = rollout
  .map(([sign, title]) => `<li><span class="dot">${icon(sign)}</span><b>${title}</b></li>`)
  .join("");

export const delivery: StageView = {
  standard: {
    does: "ставит версию в рабочую базу",
    tool: "Копия базы, обновление",
    picture: `<ol class="walk-steps">${shownRollout}</ol><p class="walk-fork">${icon("back")}<span>Не работает: вернуть копию. Заказы после нее пропадут</span></p>`,
    tried: { ran: "Вернули копию: заказ, созданный после нее, пропал" },
    result: ["Новая версия в работе", "Менеджеры предупреждены"],
    source: note('<a href="sources.html#backup">Копия перед обновлением</a>'),
  },
  withAi: {
    picture: aiBubble("Сообщение коммита: предупреждение о пустом адресе при проведении"),
    decision:
      bubble("Менеджерам: если адрес пуст, 1С предупредит и проведет заказ") +
      decided("Разрешаю выпуск"),
  },
};
