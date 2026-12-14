// Chapters, topic groups and copied files of the published edition.

export type Chapter = [source: string, output: string, title: string];

export interface Topic {
  id: string;
  title: string;
  sources: string[];
  parts?: string[];
}

export const chapters: Chapter[] = [
  [
    "docs/sdlc-research.md",
    "docs/sdlc-research.html",
    "Практики по этапам разработки",
  ],
  [
    "docs/astra-platform.md",
    "docs/astra-platform.html",
    "Astra Developer Platform и 1С",
  ],
  ["docs/decision.md", "docs/decision.html", "Выбор решения и процесса"],
  [
    "docs/operating-model.md",
    "docs/operating-model.html",
    "Как устроена работа команды",
  ],
  [
    "docs/team-patterns.md",
    "docs/team-patterns.html",
    "Как организовать разработку 1С с ИИ",
  ],
  ["docs/evidence.md", "docs/evidence.html", "Разработка и бенчмарки"],
  ["docs/business-cases.md", "docs/business-cases.html", "Бизнес-процессы"],
  ["docs/tools.md", "docs/tools.html", "Инструменты"],
  ["docs/pilot.md", "docs/pilot.html", "Порядок разработки доработок 1С"],
  ["docs/measurement.md", "docs/measurement.html", "Измерение результата"],
  ["docs/learning.md", "docs/learning.html", "Обучение"],
  ["docs/ai-dlc.md", "docs/ai-dlc.html", "Переход на AWS AI-DLC"],
  [
    "docs/ai-dlc/01-method.md",
    "docs/ai-dlc/01-method.html",
    "AI-DLC по первоисточникам",
  ],
  ["docs/ai-dlc/02-onec.md", "docs/ai-dlc/02-onec.html", "AI-DLC в команде 1С"],
  [
    "docs/ai-dlc/03-transition.md",
    "docs/ai-dlc/03-transition.html",
    "Переход от SDLC к AI-DLC",
  ],
  [
    "docs/ai-dlc/04-background.md",
    "docs/ai-dlc/04-background.html",
    "AI-DLC: фон и нерешенное",
  ],
  [
    "docs/ai-dlc/05-sources.md",
    "docs/ai-dlc/05-sources.html",
    "AI-DLC: источники",
  ],
  ["docs/templates/task.md", "templates/task.html", "Карточка задачи"],
];

export const topics: Topic[] = [
  {
    id: "map",
    title: "Этапы и платформы",
    sources: ["docs/sdlc-research.md", "docs/astra-platform.md"],
  },
  {
    id: "experience",
    title: "Опыт применения",
    sources: ["docs/evidence.md", "docs/business-cases.md"],
  },
  {
    id: "choice",
    title: "Выбор решения",
    sources: ["docs/decision.md", "docs/tools.md"],
  },
  {
    id: "workflow",
    title: "Организация работы",
    sources: [
      "docs/operating-model.md",
      "docs/team-patterns.md",
      "docs/pilot.md",
      "docs/measurement.md",
      "docs/learning.md",
      "docs/ai-dlc.md",
      "docs/templates/task.md",
    ],
    // Parts of a split chapter: reachable from its first page, not listed in the library.
    parts: [
      "docs/ai-dlc/01-method.md",
      "docs/ai-dlc/02-onec.md",
      "docs/ai-dlc/03-transition.md",
      "docs/ai-dlc/04-background.md",
      "docs/ai-dlc/05-sources.md",
    ],
  },
];

export const copiedFiles: [source: string, output: string][] = [
  ["docs/templates/pilot.csv", "templates/pilot.csv"],
  ["site/.exports/docs/decision.docx", "docs/decision.docx"],
  ["site/.exports/docs/decision.pdf", "docs/decision.pdf"],
  ["site/.exports/docs/operating-model.docx", "docs/operating-model.docx"],
  ["site/.exports/docs/operating-model.pdf", "docs/operating-model.pdf"],
  ["slides/training/briefing.html", "training/briefing.html"],
  ["slides/training/briefing.css", "training/briefing.css"],
  ["site/.exports/training/briefing.pdf", "training/briefing.pdf"],
  ["site/.exports/training/briefing.pptx", "training/briefing.pptx"],
  ["site/atlas.js", "atlas.js"],
  ["site/overview.css", "overview.css"],
  ["site/overview-figure.css", "overview-figure.css"],
  ["site/atlas.css", "atlas.css"],
  ["site/legacy.js", "legacy.js"],
  ["site/map.css", "map.css"],
  ["site/site.css", "site.css"],
  ["site/team-reader.css", "team-reader.css"],
  ["site/learning-path.js", "learning-path.js"],
  ["site/order-example.js", "order-example.js"],
  ["site/chapter-return.js", "chapter-return.js"],
];
