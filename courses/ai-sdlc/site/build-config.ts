// Chapters, topic groups and copied files of the published edition.
// A copied `<name>.browser.ts` is written as `<name>.js` by `toBrowserJs`.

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

/** The chapter of a source file; a source that is not published stops the build. */
export function chapterOf(source: string): Chapter {
  const chapter = chapters.find(([candidate]) => candidate === source);
  if (!chapter) throw new Error(`No chapter is published from ${source}`);
  return chapter;
}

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
  ["site/atlas.browser.ts", "atlas.js"],
  ["site/overview.css", "overview.css"],
  ["site/overview-figure.css", "overview-figure.css"],
  ["site/atlas.css", "atlas.css"],
  ["site/legacy.browser.ts", "legacy.js"],
  ["site/map.css", "map.css"],
  ["site/site.css", "site.css"],
  ["site/team-reader.css", "team-reader.css"],
  ["site/learning-path.browser.ts", "learning-path.js"],
  ["site/order-example.browser.ts", "order-example.js"],
  ["site/chapter-return.browser.ts", "chapter-return.js"],
];

// Where each source ends up in the published site; links between chapters resolve through it.
export const outputForSource = new Map<string, string>([
  ...chapters.map(([source, output]): [string, string] => [source, output]),
  ...copiedFiles.map(([source, output]): [string, string] => [source, output]),
  ["site/atlas.html", "journey.html"],
]);
