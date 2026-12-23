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

export interface Stage {
  id: StageId;
  title: string;
  icon: IconName;
  /** What 1C teams already do at this stage. */
  onec: string;
  /** The same thing in the words of a TypeScript developer. */
  typescript: string;
  /** What the AI does and with which tool; `toolLabel` replaces the name of the tool when a mode matters. */
  ai: { does: string; tool: AiTool; toolLabel?: string };
  /** The person who decides. */
  decides: string;
}

const DEVELOPER = "Разработчик";

export const stages: readonly Stage[] = [
  {
    id: "requirements",
    title: "Требования",
    icon: "mail",
    onec: "Технический проект",
    typescript: "issue с acceptance criteria",
    ai: { does: "Выделяет требования из ТЗ", tool: aiTools.naparnik },
    decides: "Заказчик",
  },
  {
    id: "design",
    title: "Проект",
    icon: "tree",
    onec: "Новые объекты, обмены",
    typescript: "схема базы, типы и API",
    ai: {
      does: "Находит объекты и пишет план",
      tool: aiTools.naparnik,
      toolLabel: "1С:Напарник в EDT",
    },
    decides: DEVELOPER,
  },
  {
    id: "code",
    title: "Код",
    icon: "code",
    onec: "EDT или Конфигуратор, хранилище",
    typescript: "IDE и SVN с блокировкой",
    ai: {
      does: "Пишет код и меняет объекты",
      tool: aiTools.naparnik,
      toolLabel: "Агент 1С:Напарника",
    },
    decides: DEVELOPER,
  },
  {
    id: "review",
    title: "Ревью",
    icon: "search",
    onec: "Проверка конфигурации, BSL\u00A0LS",
    typescript: "ESLint",
    ai: { does: "Ищет ошибки и предлагает правки", tool: aiTools.naparnik },
    decides: "Ревьюер",
  },
  {
    id: "tests",
    title: "Тесты",
    icon: "checks",
    onec: "YAxUnit, Vanessa",
    typescript: "Jest, Cucumber и Playwright",
    ai: { does: "Пишет черновик теста", tool: aiTools.naparnik },
    decides: "Тестировщик",
  },
  {
    id: "delivery",
    title: "Выпуск",
    icon: "box",
    onec: "Копия базы, файл обновления",
    typescript: "деплой и rollback",
    ai: { does: "Собирает описание версии", tool: aiTools.naparnik },
    decides: "Ответственный",
  },
  {
    id: "support",
    title: "Поддержка",
    icon: "talk",
    onec: "Обращение, ошибка в\u00A0СППР",
    typescript: "issue",
    ai: {
      does: "Раскладывает обращения по темам",
      tool: aiTools.gigachat,
      toolLabel: "GigaChat в\u00A0cloud.ru",
    },
    decides: "Поддержка",
  },
];

export function stageAt(id: StageId): Stage {
  const stage = stages.find((candidate) => candidate.id === id);
  if (!stage) throw new Error(`No stage ${id}`);
  return stage;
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
