// The page of questions about the rules of work: four proofs from the example, then the disputes (faq-disputes.ts).
// Every proof stands here as the run of 25.12.2026 gave it.

import type { GuidePage } from "../components/layout.ts";
import { commandBlock, terminal, type TerminalLine } from "../components/screens/code.ts";
import { note } from "../components/speech.ts";
import { REFERENCE } from "../reference.ts";
import { disputes } from "./faq-disputes.ts";
import { type Question, rawCommands, WINDOWS } from "./faq-question.ts";

const HEADING = "Почему такие правила";

/** The command that repeats the proofs of the example, and where to run it. */
const SELF_TEST = "npm run check -- --self-test";
const IN_EXAMPLE = `<p>В корне <a href="${REFERENCE}#readme">onec-order-reference</a>, не order-address. Установка по README. Без gitleaks поломки секретов пропускаются; число поломок зависит от версии</p>`;

const output = (lines: readonly TerminalLine[], title = "Что вывела программа"): string =>
  terminal(lines, title);

const proofs: readonly Question[] = [
  {
    id: "rules",
    jump: "Зачем правила",
    question: "Зачем нам вообще эти правила?",
    answer:
      "Чтобы ошибку поймала машина, а не пользователь. В пробе 25.12.2026 проверки поймали все 47 поломок",
    proof: output([["ok", "Самопроверка: 47 из 47 поломок поймано"]]),
    from: `<a href="${REFERENCE}/blob/main/README.md">README примера</a>, <a href="${REFERENCE}/blob/main/docs/gates.md">описание проверок</a>`,
    repeat: IN_EXAMPLE + commandBlock([SELF_TEST]),
  },
  {
    id: "broken-test",
    jump: "Тест на поломке",
    question: "Зачем тест, если код и так работает?",
    answer:
      "Он ловит правку, которая сломала правило. Нарочно заменили в правиле И на ИЛИ, и тест это поймал",
    proof: output([
      [
        "output",
        "=== Поломка: в правиле телефон И заменено на ИЛИ (логика сломана) (должны поймать «Тест») ===",
      ],
      ["fail", "FAIL  телефон «+7 900 000-00-00», провести: ожидалось False, получено True"],
      ["fail", "Не совпало проверок: 3"],
      ["output", "Самопроверка: упали только «Тест» — как и задумано."],
    ]),
    from: `<a href="${REFERENCE}/blob/main/docs/gates.md">описание проверок</a>`,
    repeat: IN_EXAMPLE + commandBlock([SELF_TEST]),
  },
  {
    id: "real-data",
    jump: "Настоящие данные",
    question: "Зачем проверять настоящими данными?",
    answer:
      "1С молча обрезала телефон до 10 знаков. Проверка модулей, проверка конфигурации и модульные тесты этого не увидели. Увидели, когда записали заказ с настоящим номером",
    proof: output(
      [
        ["output", "Реквизит «Телефон» был длиной 10 знаков, и платформа молча обрезала номер"],
        [
          "output",
          "  «+7 900 000-00-00» до «+7 900 000»; теперь длина 20. Уже обрезанные номера обновление",
        ],
        ["output", "  не восстанавливает"],
      ],
      "Запись в журнале версий",
    ),
    from: `<a href="${REFERENCE}/issues/4">как нашли ошибку</a>, <a href="${REFERENCE}/blob/main/CHANGELOG.md">запись версии</a>`,
    repeat: rawCommands(
      "Шаги в 1С",
      "В учебной базе: документ с реквизитом «Телефон», строка длиной 10, как было в примере\nВ поле «Телефон» введите +7 900 000-00-00\nЗапишите документ и посмотрите сохраненное значение: у нас осталось +7 900 000",
    ),
  },
  {
    id: "db-copy",
    jump: "Копия базы",
    question: "Зачем копия базы перед обновлением?",
    answer:
      "После копии заказов не было: верните копию. Появились заказы: не загружайте копию, исправьте ошибку в новой версии",
    proof: output(
      [["output", "вернули копию, и новые заказы пропали"]],
      "Что записали после пробы",
    ),
    from: `<a href="index.html#delivery">этап «Выпуск» на странице стандарта</a>, <a href="${REFERENCE}/blob/main/docs/release.md">порядок выпуска</a>`,
    repeat: rawCommands(
      "Команды и пояснения к ним",
      WINDOWS +
        'Только на учебной базе: скопируйте папку с ней в C:\\proba\\ib. /RestoreIB целиком заменяет базу копией\n1. B DESIGNER /F "C:\\proba\\ib" /DumpIB "C:\\proba\\kopia.dt" /Out "C:\\proba\\dump.txt"\n2. откройте 1С, запишите новый заказ, закройте\n3. B DESIGNER /F "C:\\proba\\ib" /RestoreIB "C:\\proba\\kopia.dt" /Out "C:\\proba\\restore.txt"\n4. откройте 1С: нового заказа нет\n\nЕсли в рабочей базе после копии уже есть новые данные, загружать .dt нельзя.\nКопию базы на сервере делают средствами СУБД',
    ),
  },
];

const shown = (list: readonly Question[]): string =>
  list
    .map(
      ({ id, question, answer, proof, from, repeat }) =>
        `<section id="${id}" class="part"><h2>${question}</h2><p class="answer">${answer}</p><div class="evidence">${proof}</div><p class="from">Откуда: ${from}</p><details class="repeat"><summary>Повторить самому</summary>${repeat}</details></section>`,
    )
    .join("\n");

const jumps = [...proofs, ...disputes]
  .map(({ id, jump }) => `<li><a href="#${id}">${jump}</a></li>`)
  .join("");

const DISPUTES_HEAD = "Частые возражения и что показала проба";

const main = `<div class="hero"><h1>${HEADING}</h1><p class="lead">Десять вопросов. У каждого ответ, доказательство, откуда оно и как повторить самому</p></div>
<nav class="jump" aria-label="На этой странице"><ul>${jumps}</ul></nav>
${shown(proofs)}
<h2 class="dispute">${DISPUTES_HEAD}</h2>
${note("Пробы 25 и 26.12.2026 на учебной версии 8.5.4, Linux. Под Windows и 8.3 запусков не было. Команды под ответами")}
${shown(disputes)}
<script src="page-controls.js" defer></script>`;

export const faq: GuidePage = {
  output: "faq.html",
  heading: HEADING,
  description:
    "Настоящие выводы проверок и 1С на десять вопросов команды о правилах разработки и о спорах с ними.",
  style: "styles/faq.css",
  main,
};
