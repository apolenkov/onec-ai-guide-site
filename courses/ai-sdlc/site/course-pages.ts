// The pages of the course: address, name, type, order and explanation, each kept only here.
// Headings, tab titles, the menu, the list on the home page and the transitions take them from this file.

import { escapeHtml } from "./html-text.ts";

export type PageType = "course" | "instruction" | "reference" | "explanation";

export interface CoursePage {
  output: string;
  title: string;
  type: PageType;
  /** One line under the link on the home page. */
  note: string;
}

/** A group of the menu or a subgroup inside one; the id names its block on the home page. */
export interface CourseSection {
  id: string;
  title: string;
  note?: string;
  entries: readonly CourseEntry[];
}

export type CourseEntry = CoursePage | CourseSection;

export const typeNames: Readonly<Record<PageType, string>> = {
  course: "Курс",
  instruction: "Инструкция",
  reference: "Справочник",
  explanation: "Объяснение",
};

type PageRow = readonly [output: string, title: string, note: string];

function pagesOf(type: PageType, rows: readonly PageRow[]): CoursePage[] {
  return rows.map(([output, title, note]) => ({ output, title, type, note }));
}

const course = pagesOf("course", [
  [
    "journey.html",
    "Семь этапов: от заявки до сопровождения",
    "Один заказ: что готовит ИИ, что решает человек",
  ],
  ["practice.html", "Практика: заказ без адреса", "Меняете адрес и видите ожидаемый ответ 1С"],
  [
    "docs/sdlc-research.html",
    "Своя заявка по семи этапам",
    "Кто решает на каждом этапе и какой документ остается",
  ],
  [
    "docs/decision.html",
    "Как выбрать вариант работы с ИИ",
    "Четыре вопроса, варианты А-Д и лист выбора",
  ],
  [
    "docs/learning.html",
    "Первое занятие и упражнения по ролям",
    "План занятия на три часа и упражнения ролей",
  ],
]);

const instructions = pagesOf("instruction", [
  ["docs/pilot.html", "Доработка по шагам", "Восемь шагов, проверки T1-T5, выпуск и откат"],
  [
    "docs/team-patterns.html",
    "Задания для ИИ и глубина проверок",
    "Четыре задания помощнику и сколько нужно проверок",
  ],
  [
    "docs/operating-model.html",
    "Кто за что отвечает",
    "Роли, допуск к выпуску и восстановление базы",
  ],
  ["docs/measurement.html", "Как измерить результат", "Что записывать по задаче, неделе и месяцу"],
]);

const reference = pagesOf("reference", [
  ["templates/task.html", "Карточка задачи", "Бланк: запрос, проверки, выпуск, трудозатраты"],
  ["templates/stage-map.html", "Карта семи этапов", "Бланк: этап, помощь ИИ, решение, документ"],
  [
    "templates/stage-map-example.html",
    "Карта семи этапов: заполненный образец",
    "Как заполнить карту для заказа без адреса",
  ],
  ["templates/choice-sheet.html", "Лист выбора", "Бланк: четыре вопроса и решение"],
  [
    "templates/choice-sheet-example.html",
    "Лист выбора: заполненный образец",
    "Как учебная команда выбрала вариант",
  ],
  [
    "templates/training-plan.html",
    "План первого прохода",
    "Бланк занятия: время, роли, проверки, разбор",
  ],
  [
    "templates/training-plan-example.html",
    "План первого прохода: заполненный образец",
    "План занятия по заказу без адреса",
  ],
  ["templates/case-card.html", "Карточка кейса", "Бланк: пять вопросов к чужому опыту"],
  [
    "templates/case-card-example.html",
    "Карточка кейса: заполненный образец",
    "Разбор кейса о 12 задачах внедрения",
  ],
  ["docs/tools.html", "Каталог инструментов", "Инструмент под задачу, как проверить ответ"],
  [
    "docs/astra-platform.html",
    "Astra Developer Platform и 1С",
    "Что дает платформа, что запросить до выбора",
  ],
]);

const experience = pagesOf("explanation", [
  ["docs/evidence.html", "Кейсы и бенчмарки", "Что измерили, с чем сравнили, чего не проверяли"],
  [
    "docs/business-cases.html",
    "ИИ в бизнес-процессах 1С",
    "Поиск по ИТС, распознавание, прогноз спроса",
  ],
]);

const briefing = pagesOf("explanation", [
  [
    "training/briefing.html",
    "Презентация для директора",
    "Восемь слайдов для разговора о внедрении",
  ],
]);

/** The optional chapters about AWS AI-DLC. */
export const aiDlc: CourseSection = {
  id: "ai-dlc",
  title: "AI-DLC по желанию",
  note: "Полный разбор метода AWS для тех, кто планирует переход. Короткий вход есть в главе «Первое занятие и упражнения по ролям».",
  entries: [
    ...pagesOf("explanation", [
      ["docs/ai-dlc.html", "AI-DLC: итог и пять шагов", "Чем метод AWS отличается от помощника"],
      [
        "docs/ai-dlc/01-method.html",
        "AI-DLC по первоисточникам",
        "Понятия метода, состав пакета, данные и критика",
      ],
      ["docs/ai-dlc/02-onec.html", "AI-DLC в команде 1С", "Стадии для Конфигуратора и EDT"],
      [
        "docs/ai-dlc/03-transition.html",
        "AI-DLC: этапы перехода",
        "Условия входа, обучение, замер, остановка",
      ],
      [
        "docs/ai-dlc/04-background.html",
        "AI-DLC: фон и нерешенное",
        "DORA, METR, безопасность и открытые вопросы",
      ],
    ]),
    ...pagesOf("reference", [
      [
        "docs/ai-dlc/05-sources.html",
        "AI-DLC: источники",
        "Публикации, выпуски и справочники с датами",
      ],
    ]),
  ],
};

/** The menu: groups by the type of a page, pages in reading order. */
export const courseGroups: readonly CourseSection[] = [
  { id: "map", title: "Курс", entries: course },
  { id: "workflow", title: "Как сделать", entries: instructions },
  { id: "reference", title: "Справочник", entries: reference },
  { id: "experience", title: "Почему так", entries: [...experience, aiDlc, ...briefing] },
];

export const homePage: CoursePage = {
  output: "index.html",
  title: "ИИ в разработке 1С",
  type: "course",
  note: "Три роли, семь этапов и все страницы",
};

/** The page GitHub Pages shows for an unknown address: outside the menu and the list. */
export const notFoundPage = { output: "404.html", title: "Страница не найдена" } as const;

export function isSection(entry: CourseEntry): entry is CourseSection {
  return "entries" in entry;
}

/** The pages of a group in order, the pages of its subgroups among them. */
function pagesIn(section: CourseSection): CoursePage[] {
  return section.entries.flatMap((entry) => (isSection(entry) ? pagesIn(entry) : [entry]));
}

export const coursePages: readonly CoursePage[] = courseGroups.flatMap(pagesIn);

/** The page published at `output`; an address outside the course stops the build. */
export function pageAt(output: string): CoursePage {
  const page = [homePage, ...coursePages].find((candidate) => candidate.output === output);
  if (!page) throw new Error(`No course page is described for ${output}`);
  return page;
}

/** The pages listed in a group itself, without its subgroups. */
export function ownPages(section: CourseSection): CoursePage[] {
  return section.entries.filter((entry): entry is CoursePage => !isSection(entry));
}

const sections: readonly CourseSection[] = [...courseGroups, aiDlc];

/** The group or subgroup that lists a page. */
export function sectionOf(output: string): CourseSection {
  const found = sections.find((section) =>
    ownPages(section).some((page) => page.output === output),
  );
  if (!found) throw new Error(`No menu group lists ${output}`);
  return found;
}

/** Anchor of a page in the list on the home page. */
export function pageEntryId(output: string): string {
  return `chapter-${output.replaceAll("/", "-").replace(/\.html$/u, "")}`;
}

/** Anchor of a group or subgroup in the list on the home page. */
export function sectionEntryId({ id }: CourseSection): string {
  return `library-${id}`;
}

/** The tab title: the name of the page, then the name of the course. */
export function tabTitle(title: string): string {
  return title === homePage.title ? title : `${title} · ${homePage.title}`;
}

/** The steps of the practice page: its tabs, headings, buttons and the links of the home page show these names. */
export const practiceSteps = {
  experience: "Пример заказа",
  choice: "Выбор инструмента",
  workflow: "Путь задачи",
} as const;

function stepName(id: string): string {
  const found = Object.entries(practiceSteps).find(([step]) => step === id);
  if (!found) throw new Error(`The practice page has no step ${id}`);
  return found[1];
}

const TITLE_MARK = /\[\[(name|tab|step):([^\]]+)\]\]/gu;

/**
 * Replaces `[[name:journey.html]]` with the name of the page, `[[tab:journey.html]]` with its tab title and
 * `[[step:choice]]` with the name of a practice step.
 */
export function fillTitles(html: string): string {
  return html.replace(TITLE_MARK, (_mark, kind: string, target: string) => {
    if (kind === "step") return escapeHtml(stepName(target));
    const { title } = pageAt(target);
    return escapeHtml(kind === "tab" ? tabTitle(title) : title);
  });
}
