// The seven stages of a 1C change and the AI tools of the guide: every page takes their names from here.
// No files, no network.

import type { IconName } from "./components/icons.ts";

/** An AI tool; `id` is its place on the page of sources: sources.html#naparnik. */
export interface AiTool {
  id: string;
  name: string;
}

export const aiTools = {
  naparnik: { id: "naparnik", name: "1С:Напарник" },
  gigachat: { id: "gigachat", name: "GigaChat" },
} as const satisfies Readonly<Record<string, AiTool>>;

export type StageId =
  "requirements" | "design" | "code" | "review" | "tests" | "delivery" | "support";

/** One record of a stage feeds the standard (no AI) and the process with the AI. */
export interface Stage {
  id: StageId;
  title: string;
  icon: IconName;
  /** The tools without the AI; the note is the same thing in the words of a TypeScript developer. */
  tools: { name: string; note?: string };
  /** The tools once the AI works; `need` is what the AI asks for. */
  toolsWithAi: { name: string; need?: string };
  /** The person of the stage. */
  person: string;
  /** What the person does without the AI. */
  alone: string;
  /** What the person still decides when the AI works. */
  decides: string;
  /** What the AI does and with which tool; `toolLabel` replaces the name of the tool when a mode matters,
   * `notPromised` marks a work the maker of the tool does not promise. */
  ai: { does: string; tool: AiTool; toolLabel?: string; notPromised?: boolean };
  /** What the stage leaves; the note stands on the standard only. */
  result: { name: string; note?: string };
  /** The earlier stage the work goes back to, and what sends it there. */
  back?: { to: StageId; why: string };
}

const DEVELOPER = "Разработчик";
const TRACKER = "Трекер задач";

export const stages: readonly Stage[] = [
  {
    id: "requirements",
    title: "Требования",
    icon: "mail",
    tools: { name: TRACKER, note: "= Jira" },
    toolsWithAi: { name: TRACKER },
    person: "Аналитик",
    alone: "собирает требования",
    decides: "согласует с заказчиком",
    ai: { does: "выделяет требования", tool: aiTools.naparnik },
    result: { name: "Технический проект" },
  },
  {
    id: "design",
    title: "Проектирование",
    icon: "tree",
    tools: { name: "Дерево конфигурации", note: "= схема базы, типы, API" },
    toolsWithAi: { name: "Дерево конфигурации" },
    person: DEVELOPER,
    alone: "ищет, что менять",
    decides: "выбирает решение",
    ai: { does: "пишет план изменений", tool: aiTools.naparnik, toolLabel: "1С:Напарник в EDT" },
    result: { name: "План изменений" },
  },
  {
    id: "code",
    title: "Код",
    icon: "code",
    tools: {
      name: "Конфигуратор и хранилище или EDT и Git",
      note: "хранилище = SVN с блокировкой; EDT = среда разработки 1С",
    },
    toolsWithAi: { name: "EDT и Git", need: "Напарник работает в\u00A0EDT" },
    person: DEVELOPER,
    alone: "пишет код",
    decides: "проверяет код",
    ai: { does: "пишет код", tool: aiTools.naparnik, toolLabel: "Агент 1С:Напарника" },
    result: { name: "Доработка", note: "= feature branch" },
  },
  {
    id: "review",
    title: "Ревью",
    icon: "search",
    tools: { name: "Проверка конфигурации, BSL\u00A0LS", note: "= ESLint" },
    toolsWithAi: { name: "Проверка конфигурации, BSL\u00A0LS" },
    person: "Ревьюер",
    alone: "ищет ошибки",
    decides: "выбирает правки",
    ai: { does: "ищет ошибки", tool: aiTools.naparnik },
    result: { name: "Проверенный код" },
    back: { to: "code", why: "Правка" },
  },
  {
    id: "tests",
    title: "Тесты",
    icon: "checks",
    tools: { name: "YAxUnit, Vanessa", note: "= Jest, Cucumber" },
    toolsWithAi: { name: "YAxUnit, Vanessa" },
    person: "Тестировщик",
    alone: "пишет и запускает тесты",
    decides: "запускает тесты",
    ai: { does: "черновик теста", tool: aiTools.naparnik, notPromised: true },
    result: { name: "Тесты прошли, код принят", note: "= merge" },
    back: { to: "code", why: "Правка" },
  },
  {
    id: "delivery",
    title: "Выпуск",
    icon: "box",
    tools: { name: "Копия базы, обновление", note: "= rollback, деплой" },
    toolsWithAi: { name: "Копия базы, обновление" },
    person: "Ответственный",
    alone: "описывает и ставит версию",
    decides: "описывает и разрешает выпуск",
    ai: { does: "описывает коммиты", tool: aiTools.naparnik },
    result: { name: "Новая версия", note: "= release" },
  },
  {
    id: "support",
    title: "Поддержка",
    icon: "talk",
    tools: { name: TRACKER },
    toolsWithAi: { name: TRACKER },
    person: "Поддержка",
    alone: "разбирает обращения",
    decides: "отвечает людям",
    ai: {
      does: "сортирует обращения",
      tool: aiTools.gigachat,
      toolLabel: "GigaChat в\u00A0cloud.ru",
    },
    result: { name: "Новая заявка", note: "= issue" },
    back: { to: "requirements", why: "Заявка" },
  },
];

export function stageAt(id: StageId): Stage {
  const stage = stages.find((candidate) => candidate.id === id);
  if (!stage) throw new Error(`No stage ${id}`);
  return stage;
}

/** The stage before this one; the first stage has none. */
export function stageBefore(id: StageId): Stage | undefined {
  return stages.find((_stage, index) => stages[index + 1]?.id === id);
}

/** The stage after this one; the last stage has none. */
export function stageAfter(id: StageId): Stage | undefined {
  return stages[stages.indexOf(stageAt(id)) + 1];
}

export function stageOutput(id: StageId): string {
  return `process/${id}.html`;
}

export function toolLabel({ ai }: Stage): string {
  return ai.toolLabel ?? ai.tool.name;
}
