// The course has one list of pages: names, types, order and explanations reach every place from it.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import {
  currentAddresses,
  lostAddresses,
  type PublishedAddresses,
} from "../../../scripts/lib/addresses.ts";
import recorded from "../../../scripts/published-addresses.json" with { type: "json" };
import { builtPages, chapterPage, idsOf, linksIn, partOf, textOf } from "./built-pages.ts";
import { checkTitle, markdown } from "./chapters/chapter-pages.ts";
import {
  courseGroups,
  coursePages,
  fillTitles,
  homePage,
  isSection,
  notFoundPage,
  pageAt,
  pageEntryId,
  tabTitle,
  typeNames,
} from "./course-pages.ts";

// The approved list, written here a second time on purpose: a change of a name, a type, an explanation or
// the order has to be made in both places. A line: address | type | name | explanation.
const APPROVED = `
Курс
journey.html | Курс | Семь этапов: от заявки до сопровождения | Один заказ: что готовит ИИ, что решает человек
practice.html | Курс | Практика: заказ без адреса | Меняете адрес и видите ожидаемый ответ 1С
docs/sdlc-research.html | Курс | Своя заявка по семи этапам | Кто решает на каждом этапе и какой документ остается
docs/decision.html | Курс | Как выбрать вариант работы с ИИ | Четыре вопроса, варианты А-Д и лист выбора
docs/learning.html | Курс | Первое занятие и упражнения по ролям | План занятия на три часа и упражнения ролей
Как сделать
docs/pilot.html | Инструкция | Доработка по шагам | Восемь шагов, проверки T1-T5, выпуск и откат
docs/team-patterns.html | Инструкция | Задания для ИИ и глубина проверок | Четыре задания помощнику и сколько нужно проверок
docs/operating-model.html | Инструкция | Кто за что отвечает | Роли, допуск к выпуску и восстановление базы
docs/measurement.html | Инструкция | Как измерить результат | Что записывать по задаче, неделе и месяцу
Справочник
templates/task.html | Справочник | Карточка задачи | Бланк: запрос, проверки, выпуск, трудозатраты
templates/stage-map.html | Справочник | Карта семи этапов | Бланк: этап, помощь ИИ, решение, документ
templates/stage-map-example.html | Справочник | Карта семи этапов: заполненный образец | Как заполнить карту для заказа без адреса
templates/choice-sheet.html | Справочник | Лист выбора | Бланк: четыре вопроса и решение
templates/choice-sheet-example.html | Справочник | Лист выбора: заполненный образец | Как учебная команда выбрала вариант
templates/training-plan.html | Справочник | План первого прохода | Бланк занятия: время, роли, проверки, разбор
templates/training-plan-example.html | Справочник | План первого прохода: заполненный образец | План занятия по заказу без адреса
templates/case-card.html | Справочник | Карточка кейса | Бланк: пять вопросов к чужому опыту
templates/case-card-example.html | Справочник | Карточка кейса: заполненный образец | Разбор кейса о 12 задачах внедрения
docs/tools.html | Справочник | Каталог инструментов | Инструмент под задачу, как проверить ответ
docs/astra-platform.html | Справочник | Astra Developer Platform и 1С | Что дает платформа, что запросить до выбора
Почему так
docs/evidence.html | Объяснение | Кейсы и бенчмарки | Что измерили, с чем сравнили, чего не проверяли
docs/business-cases.html | Объяснение | ИИ в бизнес-процессах 1С | Поиск по ИТС, распознавание, прогноз спроса
AI-DLC по желанию
docs/ai-dlc.html | Объяснение | AI-DLC: итог и пять шагов | Чем метод AWS отличается от помощника
docs/ai-dlc/01-method.html | Объяснение | AI-DLC по первоисточникам | Понятия метода, состав пакета, данные и критика
docs/ai-dlc/02-onec.html | Объяснение | AI-DLC в команде 1С | Стадии для Конфигуратора и EDT
docs/ai-dlc/03-transition.html | Объяснение | AI-DLC: этапы перехода | Условия входа, обучение, замер, остановка
docs/ai-dlc/04-background.html | Объяснение | AI-DLC: фон и нерешенное | DORA, METR, безопасность и открытые вопросы
docs/ai-dlc/05-sources.html | Справочник | AI-DLC: источники | Публикации, выпуски и справочники с датами
Почему так
training/briefing.html | Объяснение | Презентация для директора | Восемь слайдов для разговора о внедрении
`;

interface Row {
  group: string;
  output: string;
  type: string;
  title: string;
  note: string;
}

/** A line without columns opens a group of the menu. */
function approvedRows(): Row[] {
  return APPROVED.trim()
    .split("\n")
    .reduce<{ group: string; rows: Row[] }>(
      ({ group, rows }, line) => {
        const [output = "", type, title = "", note = ""] = line.split(" | ");
        if (type === undefined) return { group: line, rows };
        return { group, rows: [...rows, { group, output, type, title, note }] };
      },
      { group: "", rows: [] },
    ).rows;
}

function listedRows(): Row[] {
  return courseGroups.flatMap((group) => {
    const row = (page: (typeof coursePages)[number], name: string): Row => ({
      group: name,
      output: page.output,
      type: typeNames[page.type],
      title: page.title,
      note: page.note,
    });
    return group.entries.flatMap((entry) =>
      isSection(entry)
        ? entry.entries.flatMap((inner) => (isSection(inner) ? [] : [row(inner, entry.title)]))
        : [row(entry, group.title)],
    );
  });
}

test("the names, types, groups, order and explanations are the approved ones", () => {
  assert.deepEqual(listedRows(), approvedRows());
});

test("every built page is in the list once, and every listed page is built", async () => {
  const pages = await builtPages();
  const built = [...new Set([...pages.keys()].map(chapterPage))].filter(
    (output) => output !== homePage.output,
  );
  const listed = coursePages.map(({ output }) => output);
  assert.deepEqual(built.toSorted(), listed.toSorted());
  assert.equal(new Set(listed).size, listed.length);
});

const TITLE = /<title>([\s\S]*?)<\/title>/u;
const HEADING = /<h1[^>]*>([\s\S]*?)<\/h1>/u;
const LIBRARY = /<section[^>]*id="library"[^>]*>([\s\S]*)<\/section>/u;

test("the heading, the tab, the menu and the list on the home page show the same name", async () => {
  const pages = await builtPages();
  const list = linksIn(partOf(pages.get("index.html") ?? "", LIBRARY));
  for (const [output, html] of pages) {
    const { title } = pageAt(chapterPage(output));
    const more = output === chapterPage(output) ? "" : " · продолжение";
    assert.equal(textOf(partOf(html, HEADING)), title + more, output);
    assert.ok(textOf(partOf(html, TITLE)).startsWith(title), output);
    assert.ok(textOf(partOf(html, TITLE)).endsWith(homePage.title), output);
  }
  for (const { output, title } of coursePages) {
    const links = list.filter(({ href }) => href === output);
    assert.deepEqual(
      links.map(({ text }) => text),
      [title],
      output,
    );
  }
});

test("the explanation stands under every link of the list on the home page", async () => {
  const home = (await builtPages()).get("index.html") ?? "";
  for (const { output, note } of coursePages) {
    const entry = new RegExp(
      `<a id="${pageEntryId(output)}"[^>]*>[^<]*</a><span[^>]*>([^<]*)</span>`,
      "u",
    );
    assert.equal(textOf(partOf(home, entry)), note, output);
  }
});

test("no name carries the number of a section or a code in brackets", () => {
  for (const { title } of coursePages)
    assert.doesNotMatch(title, /(?:^\d)|(?:\([A-ZА-Я]\d+\))/u, title);
});

test("a source whose first heading differs from the list stops the build", () => {
  const tokens = markdown.parse("# 3. Доработка по шагам (A1)\n", {});
  assert.throws(() => {
    checkTitle("docs/pilot/pilot.md", tokens, "Доработка по шагам");
  }, /pilot\.md/u);
});

test("a mark takes the name of a page, and an unknown address stops the build", () => {
  assert.equal(fillTitles("[[name:practice.html]]"), pageAt("practice.html").title);
  assert.equal(fillTitles("[[tab:practice.html]]"), tabTitle(pageAt("practice.html").title));
  assert.throws(() => fillTitles("[[name:docs/none.html]]"), /docs\/none\.html/u);
});

test("the page for an unknown address keeps its name", async () => {
  const html = await readFile(
    path.resolve(import.meta.dirname, "../../..", notFoundPage.output),
    "utf8",
  );
  assert.equal(textOf(partOf(html, HEADING)), notFoundPage.title);
});

/** The addresses of the pages made from the sources now; the pages of the root that are not built are copied. */
async function builtAddresses(root: string): Promise<PublishedAddresses> {
  const pages = await builtPages();
  const repository = path.resolve(import.meta.dirname, "../../..");
  const kept = await readFile(path.join(repository, notFoundPage.output), "utf8");
  const files = [...pages, [notFoundPage.output, kept] as const];
  for (const [output, html] of files) {
    await mkdir(path.dirname(path.join(root, output)), { recursive: true });
    await writeFile(path.join(root, output), html);
  }
  return currentAddresses(root, recorded.pdfs);
}

test("every published address opens after the renaming, and a lost first heading is reported", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "course-pages-"));
  after(() => rm(root, { recursive: true, force: true }));
  const current = await builtAddresses(root);
  assert.deepEqual(lostAddresses(recorded, current), []);

  const output = "docs/pilot.html";
  const heading = "порядок-разработки-доработок-1с";
  const html = (await builtPages()).get(output) ?? "";
  assert.match(html, new RegExp(`<h1 id="${heading}"`, "u"));
  const renamed = idsOf(html.replace(`<h1 id="${heading}"`, '<h1 id="доработка-по-шагам"'));
  const broken = { ...current, pages: { ...current.pages, [output]: renamed } };
  assert.deepEqual(lostAddresses(recorded, broken), [`${output}#${heading}`]);
});
