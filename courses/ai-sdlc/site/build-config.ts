// Chapters, topic groups and copied files of the published edition.
// A copied `<name>.browser.ts` is written as `<name>.js` by `toBrowserJs`.

export type Chapter = [source: string, output: string, title: string];

interface TopicPartGroup {
  chapter: string;
  sources: string[];
}

export interface Topic {
  id: string;
  title: string;
  sources: string[];
  parts?: TopicPartGroup[];
}

export interface TemplatePage {
  source: string;
  output: string;
  title: string;
  kind: "template" | "example";
  /** The chapter that assigns the task with this template or sample. */
  chapter: string;
  /** The heading id of that task section. */
  section: string;
  /** The downloadable Markdown file of a template. */
  download?: string;
  next: { output: string; title: string };
}

const SPLIT_CHAPTER = "docs/ai-dlc.md";
const SDLC_RESEARCH = "docs/sdlc-research/sdlc-research.md";
const DECISION = "docs/decision/decision.md";
const EVIDENCE = "docs/evidence/evidence.md";
const LEARNING = "docs/learning/learning.md";

export const chapters: Chapter[] = [
  [SDLC_RESEARCH, "docs/sdlc-research.html", "Практики по этапам разработки"],
  [
    "docs/astra-platform/astra-platform.md",
    "docs/astra-platform.html",
    "Astra Developer Platform и 1С",
  ],
  [DECISION, "docs/decision.html", "Выбор решения и процесса"],
  [
    "docs/operating-model/operating-model.md",
    "docs/operating-model.html",
    "Как устроена работа команды",
  ],
  ["docs/team/team.md", "docs/team-patterns.html", "Как организовать разработку 1С с ИИ"],
  [EVIDENCE, "docs/evidence.html", "Разработка и бенчмарки"],
  ["docs/business-cases/business-cases.md", "docs/business-cases.html", "Бизнес-процессы"],
  ["docs/tools/tools.md", "docs/tools.html", "Инструменты"],
  ["docs/pilot/pilot.md", "docs/pilot.html", "Порядок разработки доработок 1С"],
  ["docs/metrics/metrics.md", "docs/measurement.html", "Измерение результата"],
  [LEARNING, "docs/learning.html", "Обучение"],
  [SPLIT_CHAPTER, "docs/ai-dlc.html", "Переход на AWS AI-DLC"],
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
    sources: [SDLC_RESEARCH, "docs/astra-platform/astra-platform.md"],
  },
  {
    id: "experience",
    title: "Опыт применения",
    sources: ["docs/evidence/evidence.md", "docs/business-cases/business-cases.md"],
  },
  {
    id: "choice",
    title: "Выбор решения",
    sources: [DECISION, "docs/tools/tools.md"],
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
      "docs/templates/task.md",
    ],
  },
];

/** The optional track: the full AI-DLC chapters stay published, but outside the mandatory route. */
export interface OptionalTrack {
  id: string;
  title: string;
  note: string;
  sources: string[];
}

export const optionalTrack: OptionalTrack = {
  id: "ai-dlc",
  title: "AI-DLC по желанию",
  note: "Полный разбор AWS AI-DLC для тех, кто планирует переход. В обязательном маршруте остается короткий вход в главе «Обучение».",
  sources: [
    SPLIT_CHAPTER,
    "docs/ai-dlc/01-method.md",
    "docs/ai-dlc/02-onec.md",
    "docs/ai-dlc/03-transition.md",
    "docs/ai-dlc/04-background.md",
    "docs/ai-dlc/05-sources.md",
  ],
};

export function topicHasSource(topic: Topic, source: string): boolean {
  return (
    topic.sources.includes(source) ||
    (topic.parts ?? []).some((group) => group.sources.includes(source))
  );
}

export interface RouteGroup {
  id: string;
  title: string;
  sources: string[];
}

/** The mandatory topic or optional track a published chapter belongs to. */
export function routeGroupOf(source: string): RouteGroup | undefined {
  const topic = topics.find((group) => topicHasSource(group, source));
  if (topic) return topic;
  return optionalTrack.sources.includes(source) ? optionalTrack : undefined;
}

function topicChapterOrder(topic: Topic): string[] {
  const groups = topic.parts ?? [];
  const unknownChapters = groups
    .map((group) => group.chapter)
    .filter((chapter) => !topic.sources.includes(chapter));
  if (unknownChapters.length > 0) {
    throw new Error(
      `Parts in topic ${topic.id} name chapters missing from sources: ${unknownChapters.join(", ")}`,
    );
  }
  return topic.sources.flatMap((source) => [
    source,
    ...groups.filter((group) => group.chapter === source).flatMap((group) => group.sources),
  ]);
}

/** Builds the mandatory reading order and rejects missing, extra or duplicated chapters and parts. */
export function buildChapterOrder(
  topicList: readonly Topic[],
  chapterList: readonly Chapter[],
  optionalSources: readonly string[] = [],
): readonly string[] {
  const mandatory = topicList.flatMap(topicChapterOrder);
  const order = [...mandatory, ...optionalSources];
  const duplicates = [...new Set(order.filter((source, index) => order.indexOf(source) !== index))];
  if (duplicates.length > 0) {
    throw new Error(`Chapter appears in chapterOrder more than once: ${duplicates.join(", ")}`);
  }
  const published = chapterList.map(([source]) => source);
  const missing = published.filter((source) => !order.includes(source));
  if (missing.length > 0) {
    throw new Error(`chapterOrder is missing chapters: ${missing.join(", ")}`);
  }
  const extra = order.filter((source) => !published.includes(source));
  if (extra.length > 0) {
    throw new Error(`chapterOrder names unpublished chapters: ${extra.join(", ")}`);
  }
  return mandatory;
}

/** The reading order of the mandatory route, including the parts of split chapters. */
export const chapterOrder: readonly string[] = buildChapterOrder(
  topics,
  chapters,
  optionalTrack.sources,
);

/** The reading order of the optional AI-DLC track. */
export const optionalChapterOrder: readonly string[] = optionalTrack.sources;

/** Anchor of a chapter's entry on the course map, also used from continuation pages. */
export function chapterMapId(source: string): string {
  const [, output] = chapterOf(source);
  return `chapter-${output.replaceAll("/", "-").replace(/\.html$/u, "")}`;
}

export const templatePages: readonly TemplatePage[] = [
  {
    source: "docs/templates/stage-map.md",
    output: "templates/stage-map.html",
    title: "Карта семи этапов",
    kind: "template",
    chapter: SDLC_RESEARCH,
    section: "задание-карта-семи-этапов-для-своей-заявки",
    download: "templates/stage-map.md",
    next: {
      output: "templates/stage-map-example.html",
      title: "Карта семи этапов: заполненный образец",
    },
  },
  {
    source: "docs/templates/stage-map-example.md",
    output: "templates/stage-map-example.html",
    title: "Карта семи этапов: заполненный образец",
    kind: "example",
    chapter: SDLC_RESEARCH,
    section: "задание-карта-семи-этапов-для-своей-заявки",
    next: { output: "docs/astra-platform.html", title: "Astra Developer Platform и 1С" },
  },
  {
    source: "docs/templates/choice-sheet.md",
    output: "templates/choice-sheet.html",
    title: "Лист выбора",
    kind: "template",
    chapter: DECISION,
    section: "задание-лист-выбора",
    download: "templates/choice-sheet.md",
    next: {
      output: "templates/choice-sheet-example.html",
      title: "Лист выбора: заполненный образец",
    },
  },
  {
    source: "docs/templates/choice-sheet-example.md",
    output: "templates/choice-sheet-example.html",
    title: "Лист выбора: заполненный образец",
    kind: "example",
    chapter: DECISION,
    section: "задание-лист-выбора",
    next: { output: "docs/tools.html", title: "Инструменты" },
  },
  {
    source: "docs/templates/case-card.md",
    output: "templates/case-card.html",
    title: "Карточка кейса",
    kind: "template",
    chapter: EVIDENCE,
    section: "задание-карточка-кейса",
    download: "templates/case-card.md",
    next: {
      output: "templates/case-card-example.html",
      title: "Карточка кейса: заполненный образец",
    },
  },
  {
    source: "docs/templates/case-card-example.md",
    output: "templates/case-card-example.html",
    title: "Карточка кейса: заполненный образец",
    kind: "example",
    chapter: EVIDENCE,
    section: "задание-карточка-кейса",
    next: { output: "docs/business-cases.html", title: "Бизнес-процессы" },
  },
  {
    source: "docs/templates/training-plan.md",
    output: "templates/training-plan.html",
    title: "План первого прохода",
    kind: "template",
    chapter: LEARNING,
    section: "задание-план-первого-прохода",
    download: "templates/training-plan.md",
    next: {
      output: "templates/training-plan-example.html",
      title: "План первого прохода: заполненный образец",
    },
  },
  {
    source: "docs/templates/training-plan-example.md",
    output: "templates/training-plan-example.html",
    title: "План первого прохода: заполненный образец",
    kind: "example",
    chapter: LEARNING,
    section: "задание-план-первого-прохода",
    next: { output: "templates/task.html", title: "Карточка задачи" },
  },
];

export const copiedFiles: [source: string, output: string][] = [
  ["../../tools/course/code-scroll.browser.ts", "code-scroll.js"],
  ["../../tools/course/course-look.css", "course-look.css"],
  ["docs/templates/pilot.csv", "templates/pilot.csv"],
  ["docs/templates/stage-map.md", "templates/stage-map.md"],
  ["docs/templates/choice-sheet.md", "templates/choice-sheet.md"],
  ["docs/templates/case-card.md", "templates/case-card.md"],
  ["docs/templates/training-plan.md", "templates/training-plan.md"],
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
const publishedSources = new Map<string, string>([
  ...chapters.map(([source, output]): [string, string] => [source, output]),
  ...templatePages.map(({ source, output }): [string, string] => [source, output]),
  ["site/pages/atlas.html", "journey.html"],
]);
for (const [source, output] of copiedFiles) {
  if (!publishedSources.has(source)) publishedSources.set(source, output);
}
export const outputForSource = publishedSources;

// The publication list. Chapters, template pages and copied files above are part of it; a file or a
// local link outside the list stops the build. publication-guard.ts reads it.
/** Pages that landing.ts composes. */
export const landingPages = ["index.html", "journey.html", "practice.html"];
/** Pages of the repository root that are kept by hand. */
export const keptFiles = ["404.html"];
/** Folders of the repository root that the build does not make and pages may link to. */
export const keptFolders = ["docs/media/", "examples/", "openspec/"];
/** The kinds of files the build may carry to the repository root. */
export const publishedExtensions = [
  ".html",
  ".css",
  ".js",
  ".csv",
  ".md",
  ".svg",
  ".png",
  ".woff2",
];
/** Course documents that have no page but that pages open on GitHub. */
export const linkedDocuments = ["docs/sdlc-standard/transition/07-transition.md"];
/** Sources that stay in the repository: no page or download links or names them. */
export const repositoryOnly = ["docs/sdlc-standard/director-talk/08-director-talk.md"];
