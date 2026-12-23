// Sources of the published pages, their reading order and copied files. The pages themselves are in course-pages.ts.
// A copied `<name>.browser.ts` is written as `<name>.js` by `toBrowserJs`.

import { PART_SUFFIX } from "../../../scripts/lib/site.ts";
import { recorded } from "../../../scripts/recorded-addresses.ts";
import { aiDlc, courseGroups, homePage, ownPages, pageAt } from "./course-pages.ts";
import { stageOutput, stages } from "./guide/stages.ts";

export type Chapter = [source: string, output: string, title: string];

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
}

const SDLC_RESEARCH = "docs/sdlc-research/sdlc-research.md";
const DECISION = "docs/decision/decision.md";
const EVIDENCE = "docs/evidence/evidence.md";
const LEARNING = "docs/learning/learning.md";

const chapterFiles: readonly (readonly [source: string, output: string])[] = [
  [SDLC_RESEARCH, "docs/sdlc-research.html"],
  ["docs/astra-platform/astra-platform.md", "docs/astra-platform.html"],
  [DECISION, "docs/decision.html"],
  ["docs/operating-model/operating-model.md", "docs/operating-model.html"],
  ["docs/team/team.md", "docs/team-patterns.html"],
  [EVIDENCE, "docs/evidence.html"],
  ["docs/business-cases/business-cases.md", "docs/business-cases.html"],
  ["docs/tools/tools.md", "docs/tools.html"],
  ["docs/pilot/pilot.md", "docs/pilot.html"],
  ["docs/metrics/metrics.md", "docs/measurement.html"],
  [LEARNING, "docs/learning.html"],
  ["docs/ai-dlc.md", "docs/ai-dlc.html"],
  ["docs/ai-dlc/01-method.md", "docs/ai-dlc/01-method.html"],
  ["docs/ai-dlc/02-onec.md", "docs/ai-dlc/02-onec.html"],
  ["docs/ai-dlc/03-transition.md", "docs/ai-dlc/03-transition.html"],
  ["docs/ai-dlc/04-background.md", "docs/ai-dlc/04-background.html"],
  ["docs/ai-dlc/05-sources.md", "docs/ai-dlc/05-sources.html"],
  ["docs/templates/task.md", "templates/task.html"],
];

export const chapters: readonly Chapter[] = chapterFiles.map(([source, output]) => [
  source,
  output,
  pageAt(output).title,
]);

/** The chapter of a source file; a source that is not published stops the build. */
export function chapterOf(source: string): Chapter {
  const chapter = chapters.find(([candidate]) => candidate === source);
  if (!chapter) throw new Error(`No chapter is published from ${source}`);
  return chapter;
}

/** The two pages of the course that are not chapters but stand in the reading order. */
const landingOutputs = ["journey.html", "practice.html"];
const readOutputs = new Set([...landingOutputs, ...chapters.map(([, output]) => output)]);

/** Lines of reading: the "back" and "next" links walk along one line and end at the contents. */
export const readingLines: readonly (readonly string[])[] = [
  courseGroups.filter(({ id }) => id === "map" || id === "workflow"),
  courseGroups.filter(({ id }) => id === "reference"),
  courseGroups.filter(({ id }) => id === "experience"),
  [aiDlc],
].map((sections) =>
  sections
    .flatMap(ownPages)
    .map(({ output }) => output)
    .filter((output) => readOutputs.has(output)),
);

interface Exercise {
  /** The name shared by the files of a template and its sample. */
  name: string;
  chapter: string;
  section: string;
}

const exercises: readonly Exercise[] = [
  {
    name: "stage-map",
    chapter: SDLC_RESEARCH,
    section: "задание-карта-семи-этапов-для-своей-заявки",
  },
  { name: "choice-sheet", chapter: DECISION, section: "задание-лист-выбора" },
  { name: "case-card", chapter: EVIDENCE, section: "задание-карточка-кейса" },
  { name: "training-plan", chapter: LEARNING, section: "задание-план-первого-прохода" },
];

function templatePage({ name, chapter, section }: Exercise): TemplatePage {
  const output = `templates/${name}.html`;
  const source = `docs/templates/${name}.md`;
  const { title } = pageAt(output);
  const download = `templates/${name}.md`;
  return { source, output, title, kind: "template", chapter, section, download };
}

function samplePage({ name, chapter, section }: Exercise): TemplatePage {
  const output = `templates/${name}-example.html`;
  const source = `docs/templates/${name}-example.md`;
  return { source, output, title: pageAt(output).title, kind: "example", chapter, section };
}

/** A template and then its sample, exercise by exercise. */
export const templatePages: readonly TemplatePage[] = exercises.flatMap((exercise) => [
  templatePage(exercise),
  samplePage(exercise),
]);

export const copiedFiles: [source: string, output: string][] = [
  ["../../tools/course/code-scroll.browser.ts", "code-scroll.js"],
  ["../../tools/course/course-variables.css", "course-variables.css"],
  ["docs/templates/pilot.csv", "templates/pilot.csv"],
  ["docs/templates/stage-map.md", "templates/stage-map.md"],
  ["docs/templates/choice-sheet.md", "templates/choice-sheet.md"],
  ["docs/templates/case-card.md", "templates/case-card.md"],
  ["docs/templates/training-plan.md", "templates/training-plan.md"],
  ["slides/training/briefing.html", "training/briefing.html"],
  ["slides/training/briefing.css", "training/briefing.css"],
  ["site/icon.svg", "icon.svg"],
  ["site/guide/styles/tokens.css", "styles/tokens.css"],
  ["site/guide/styles/guide.css", "styles/guide.css"],
  ["site/guide/styles/pictures.css", "styles/pictures.css"],
  ["site/browser/atlas.browser.ts", "atlas.js"],
  ["site/styles/overview.css", "overview.css"],
  ["site/styles/overview-figure.css", "overview-figure.css"],
  ["site/styles/atlas.css", "atlas.css"],
  ["site/styles/course-look.css", "course-look.css"],
  ["site/styles/course-menu.css", "course-menu.css"],
  ["site/styles/map.css", "map.css"],
  ["site/styles/site.css", "site.css"],
  ["site/styles/team-reader.css", "team-reader.css"],
  ["site/browser/learning-path.browser.ts", "learning-path.js"],
  ["site/browser/order-example.browser.ts", "order-example.js"],
  ["site/browser/chapter-return.browser.ts", "chapter-return.js"],
  ["site/browser/moved-page.browser.ts", "moved-page.js"],
  ["site/browser/page-controls.browser.ts", "page-controls.js"],
];

/** A published address of a former later part of a chapter, with the ids it held. */
export interface FormerPart {
  output: string;
  chapter: string;
  ids: readonly string[];
}

/** Chapters were once cut into several pages; the recorded addresses of the later parts keep working. */
export const formerParts: readonly FormerPart[] = Object.entries(recorded.pages)
  .filter(([page]) => PART_SUFFIX.test(page))
  .map(([output, ids]) => ({
    output,
    chapter: output.replace(PART_SUFFIX, ""),
    ids: ids.filter((id) => id !== "main"),
  }));

// Where each source ends up in the published site; links between chapters resolve through it.
const publishedSources = new Map<string, string>([
  ...chapters.map(([source, output]): [string, string] => [source, output]),
  ...templatePages.map(({ source, output }): [string, string] => [source, output]),
  ["site/pages/overview.html", homePage.output],
  ["site/pages/atlas.html", "journey.html"],
  ["site/pages/practice.html", "practice.html"],
]);
for (const [source, output] of copiedFiles) {
  if (!publishedSources.has(source)) publishedSources.set(source, output);
}
export const outputForSource = publishedSources;

// The publication list. Chapters, template pages and copied files above are part of it; a file or a
// local link outside the list stops the build. publication-guard.ts reads it.
/** Pages that landing.ts composes and the pages of the guide (guide/guide-pages.ts). */
export const landingPages = [
  homePage.output,
  ...landingOutputs,
  ...stages.map(({ id }) => stageOutput(id)),
  "start.html",
  "sources.html",
];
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
