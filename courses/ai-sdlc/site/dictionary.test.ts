// One word for one thing: roles, stages and the contents have the same names on every page.
import assert from "node:assert/strict";
import { test } from "node:test";

import { builtPages, linksIn, textOf } from "./built-pages.ts";

/** A word the course does not use in this sense, and the word it uses. */
interface Entry {
  avoid: RegExp;
  say: string;
}

const DICTIONARY: readonly Entry[] = [
  { avoid: /владел[а-я]+ процесса продаж/iu, say: "заказчик" },
  { avoid: /приемк[а-я]+ владельца(?! данных)|подтверждает владелец/iu, say: "заказчик" },
  { avoid: /друг[а-я]+ разработчик|проверяющ/iu, say: "ревьюер" },
  {
    avoid: /(?<!\p{L})коллег[а-я]* (?:проверяет|смотрит|получает|повторяет|воспроизв)/iu,
    say: "ревьюер",
  },
  { avoid: /\bQA\b/u, say: "тестировщик" },
  { avoid: /выпускающ/iu, say: "ответственный за выпуск" },
  { avoid: /Ответственный (?!за выпуск)/u, say: "ответственный за выпуск" },
  {
    avoid: /\d\. (?:Поставка|Реализация)|этап[а-я]* «?(?:поставк|реализаци)/iu,
    say: "выпуск, код",
  },
  { avoid: /карт[а-я]+ (?:курса|этапов|заявки)|архивная карта/iu, say: "оглавление, семь этапов" },
  { avoid: /от запроса до/iu, say: "от заявки до" },
  { avoid: /три примера/iu, say: "проверки T1-T5" },
];

/** The words of a page around a match, to find it in the source. */
function placeOf(text: string, avoid: RegExp): string {
  const found = avoid.exec(text);
  return found ? text.slice(Math.max(0, found.index - 40), found.index + 40) : "";
}

test("the pages name roles, stages and the contents by the dictionary", async () => {
  const found = [...(await builtPages())].flatMap(([output, html]) => {
    const text = textOf(html.replace(/<\/(?:td|th|p|li|h\d|summary|a|strong)>/gu, " "));
    return DICTIONARY.filter(({ avoid }) => avoid.test(text)).map(
      ({ avoid, say }) => `${output}: "${placeOf(text, avoid)}" (${say})`,
    );
  });
  assert.deepEqual(found, []);
});

test("the dictionary notices a word it replaces", () => {
  const samples = [
    "приемка владельца",
    "Выпускающий сверяет",
    "Другой разработчик",
    "разработчик и QA",
    "Карта курса",
    "6. Поставка",
  ];
  for (const sample of samples) {
    assert.ok(
      DICTIONARY.some(({ avoid }) => avoid.test(sample)),
      sample,
    );
  }
});

const STAGES = ["Требования", "Проектирование", "Код", "Ревью", "Тесты", "Выпуск", "Сопровождение"];

test("the seven stages have the same names on the stage page, in the form and in its sample", async () => {
  const pages = await builtPages();
  const journey = [
    ...(pages.get("journey.html") ?? "").matchAll(/<details class="stage"[\s\S]*?<\/summary>/gu),
  ];
  assert.equal(journey.length, STAGES.length);
  STAGES.forEach((stage, index) => {
    assert.ok(textOf(journey[index]?.[0] ?? "").includes(stage), stage);
    for (const form of ["templates/stage-map.html", "templates/stage-map-example.html"]) {
      assert.ok(pages.get(form)?.includes(`<td>${stage}</td>`), `${form}: ${stage}`);
    }
  });
});

test("a link names its target, a file name stands only on a download", async () => {
  for (const [output, html] of await builtPages()) {
    const files = linksIn(html).filter(
      ({ tag, text, href }) =>
        /\.md\b/u.test(text) && !tag.includes(" download") && !/^https?:/u.test(href),
    );
    assert.deepEqual(files, [], output);
  }
});
