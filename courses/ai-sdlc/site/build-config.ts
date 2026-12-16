// Chapters, topic groups and copied files of the published edition.
// A copied `<name>.browser.ts` is written as `<name>.js` by `toBrowserJs`.

import { exportsList } from "./fetch-exports.ts";

export type Chapter = [source: string, output: string, title: string];

export interface Topic {
  id: string;
  title: string;
  sources: string[];
  parts?: string[];
}

export const chapters: Chapter[] = [
  [
    "docs/sdlc-research/sdlc-research.md",
    "docs/sdlc-research.html",
    "Практики по этапам разработки",
  ],
  [
    "docs/astra-platform/astra-platform.md",
    "docs/astra-platform.html",
    "Astra Developer Platform и 1С",
  ],
  ["docs/decision/decision.md", "docs/decision.html", "Выбор решения и процесса"],
  [
    "docs/operating-model/operating-model.md",
    "docs/operating-model.html",
    "Как устроена работа команды",
  ],
  ["docs/team/team.md", "docs/team-patterns.html", "Как организовать разработку 1С с ИИ"],
  ["docs/evidence/evidence.md", "docs/evidence.html", "Разработка и бенчмарки"],
  ["docs/business-cases/business-cases.md", "docs/business-cases.html", "Бизнес-процессы"],
  ["docs/tools/tools.md", "docs/tools.html", "Инструменты"],
  ["docs/pilot/pilot.md", "docs/pilot.html", "Порядок разработки доработок 1С"],
  ["docs/metrics/metrics.md", "docs/measurement.html", "Измерение результата"],
  ["docs/learning/learning.md", "docs/learning.html", "Обучение"],
  ["docs/ai-dlc.md", "docs/ai-dlc.html", "Переход на AWS AI-DLC"],
  ["docs/ai-dlc/01-method.md", "docs/ai-dlc/01-method.html", "AI-DLC по первоисточникам"],
  ["docs/ai-dlc/02-onec.md", "docs/ai-dlc/02-onec.html", "AI-DLC в команде 1С"],
  ["docs/ai-dlc/03-transition.md", "docs/ai-dlc/03-transition.html", "Переход от SDLC к AI-DLC"],
  ["docs/ai-dlc/04-background.md", "docs/ai-dlc/04-background.html", "AI-DLC: фон и нерешенное"],
  ["docs/ai-dlc/05-sources.md", "docs/ai-dlc/05-sources.html", "AI-DLC: источники"],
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
    sources: ["docs/sdlc-research/sdlc-research.md", "docs/astra-platform/astra-platform.md"],
  },
  {
    id: "experience",
    title: "Опыт применения",
    sources: ["docs/evidence/evidence.md", "docs/business-cases/business-cases.md"],
  },
  {
    id: "choice",
    title: "Выбор решения",
    sources: ["docs/decision/decision.md", "docs/tools/tools.md"],
  },
  {
    id: "workflow",
    title: "Организация работы",
    sources: [
      "docs/operating-model/operating-model.md",
      "docs/team/team.md",
      "docs/pilot/pilot.md",
      "docs/metrics/metrics.md",
      "docs/learning/learning.md",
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

function topicChapterOrder(topic: Topic): string[] {
  return topic.sources.flatMap((source) => {
    const stem = source.replace(/\.md$/u, "");
    const parts = (topic.parts ?? []).filter((part) => part.startsWith(`${stem}/`));
    return [source, ...parts];
  });
}

/** The reading order of chapters, including the parts of split chapters. */
export const chapterOrder: readonly string[] = topics.flatMap(topicChapterOrder);

/** Anchor of a chapter's entry on the course map, also used from continuation pages. */
export function chapterMapId(source: string): string {
  const [, output] = chapterOf(source);
  return `chapter-${output.replaceAll("/", "-").replace(/\.html$/u, "")}`;
}

const exportPrefix = "site/.exports/";

export const copiedFiles: [source: string, output: string][] = [
  ["docs/templates/pilot.csv", "templates/pilot.csv"],
  ...exportsList.map(({ name }): [string, string] => [`${exportPrefix}${name}`, name]),
  ["slides/training/briefing.html", "training/briefing.html"],
  ["slides/training/briefing.css", "training/briefing.css"],
  ["site/browser/atlas.browser.ts", "atlas.js"],
  ["site/styles/overview.css", "overview.css"],
  ["site/styles/overview-figure.css", "overview-figure.css"],
  ["site/styles/atlas.css", "atlas.css"],
  ["site/styles/map.css", "map.css"],
  ["site/styles/site.css", "site.css"],
  ["site/styles/team-reader.css", "team-reader.css"],
  ["site/browser/learning-path.browser.ts", "learning-path.js"],
  ["site/browser/order-example.browser.ts", "order-example.js"],
  ["site/browser/chapter-return.browser.ts", "chapter-return.js"],
];

// Where each source ends up in the published site; links between chapters resolve through it.
export const outputForSource = new Map<string, string>([
  ...chapters.map(([source, output]): [string, string] => [source, output]),
  ...copiedFiles.map(([source, output]): [string, string] => [source, output]),
  ["site/pages/atlas.html", "journey.html"],
]);
