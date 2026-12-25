// What the site publishes: its pages, the copied files and the files of the root that are kept by hand.
// publication-guard.ts stops the build on a file or a local link outside these lists.
// A copied `<name>.browser.ts` is written as `<name>.js` by `toBrowserJs`.

import { EXAMPLE_URL } from "../../../scripts/lib/site.ts";
import { recorded } from "../../../scripts/recorded-addresses.ts";

export const HOME = "index.html";
/** The process with the AI. */
export const AI = "ai.html";

/** The pages of the guide (guide/guide-pages.ts). */
export const guideOutputs: readonly string[] = [
  HOME,
  AI,
  "faq.html",
  "start.html",
  "start-windows.html",
  "start-debian.html",
  "infra.html",
  "price.html",
  "sources.html",
];

/** Pages of the repository root that are kept by hand. */
export const keptFiles: readonly string[] = ["404.html"];

/** A published address without a page of its own now, and the ids it held. */
export interface FormerPage {
  output: string;
  ids: readonly string[];
}

/** The addresses readers may have saved (scripts/recorded-addresses.ts); moved-pages.ts leads each one on. */
export const formerPages: readonly FormerPage[] = Object.entries(recorded.pages)
  .filter(([output]) => !guideOutputs.includes(output) && !keptFiles.includes(output))
  .map(([output, ids]) => ({ output, ids: ids.filter((id) => id !== "main") }));

export const copiedFiles: readonly (readonly [source: string, output: string])[] = [
  ["icon.svg", "icon.svg"],
  ["guide/styles/tokens.css", "styles/tokens.css"],
  ["guide/styles/guide.css", "styles/guide.css"],
  ["guide/styles/process.css", "styles/process.css"],
  ["guide/styles/pictures.css", "styles/pictures.css"],
  ["guide/styles/sections.css", "styles/sections.css"],
  ["guide/styles/start.css", "styles/start.css"],
  ["guide/styles/faq.css", "styles/faq.css"],
  ["browser/moved-page.browser.ts", "moved-page.js"],
  ["browser/menu.browser.ts", "menu.js"],
  ["browser/page-controls.browser.ts", "page-controls.js"],
];

/** Folders of the repository that pages may link to on GitHub. */
export const linkedFolders: readonly string[] = ["examples/", "openspec/"];

/** A former address of the course that leads outside the site: where it leads and what the page says about it. */
export interface CourseMove {
  output: string;
  /** The place on GitHub that holds the subject now; only EXAMPLE_URL may take a page out of the site. */
  to: string;
  /** The words on the link to that place. */
  name: string;
  /** What the page says about the new place. */
  description: string;
}

const SLIDES = "courses/onec-learning/slides";
const ON_GITHUB = "Пример на GitHub";
const TUTORIAL = `${EXAMPLE_URL}/blob/main/docs/tutorial.md`;
const AI_DOCUMENT = `${EXAMPLE_URL}/blob/main/docs/ai.md`;
const PHONE = "Пример «Телефон» на GitHub";
/** What every page says when the example itself holds the subject. */
const IN_EXAMPLE = "Теперь об этом пример на GitHub: он сделан по тому же стандарту.";
/** What a page says when a document of the example holds the subject. */
const inDocument = (file: string): string =>
  `Теперь об этом ${file} в примере на GitHub: он сделан по тому же стандарту.`;

const courseMove = (page: string, place: Omit<CourseMove, "output">): CourseMove => ({
  output: `${SLIDES}/${page}.html`,
  ...place,
});

/** The course addresses readers may have saved; each stays a small page that leads to the example on GitHub. */
export const courseMoves: readonly CourseMove[] = [
  courseMove("index", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("setup", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("lab", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("audit", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("primer", { to: EXAMPLE_URL, name: ON_GITHUB, description: IN_EXAMPLE }),
  courseMove("phone", { to: TUTORIAL, name: PHONE, description: inDocument("tutorial.md") }),
  courseMove("phone-checks", { to: TUTORIAL, name: PHONE, description: inDocument("tutorial.md") }),
  courseMove("phone-ai", {
    to: AI_DOCUMENT,
    name: "Пример «Телефон» с ИИ на GitHub",
    description: inDocument("ai.md"),
  }),
];

/** The kinds of files the build may carry to the repository root. */
export const publishedExtensions: readonly string[] = [".html", ".css", ".js", ".svg"];

/** The complete public site file list, shared by its build guard and local preview. */
export const publishedFiles: ReadonlySet<string> = new Set([
  ...guideOutputs,
  ...keptFiles,
  ...copiedFiles.map(([, output]) => output),
  ...formerPages.map(({ output }) => output),
  ...courseMoves.map(({ output }) => output),
]);
