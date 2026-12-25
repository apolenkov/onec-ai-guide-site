// What the site publishes: its pages, the copied files and the files of the root that are kept by hand.
// publication-guard.ts stops the build on a file or a local link outside these lists.
// A copied `<name>.browser.ts` is written as `<name>.js` by `toBrowserJs`.

import { recorded } from "../../../scripts/recorded-addresses.ts";

export const HOME = "index.html";
/** The process with the AI. */
export const AI = "ai.html";

/** The pages of the guide (guide/guide-pages.ts). */
export const guideOutputs: readonly string[] = [
  HOME,
  AI,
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
  ["browser/moved-page.browser.ts", "moved-page.js"],
  ["browser/menu.browser.ts", "menu.js"],
  ["browser/page-controls.browser.ts", "page-controls.js"],
];

/** Folders of the repository that pages may link to on GitHub. */
export const linkedFolders: readonly string[] = ["examples/", "openspec/"];

/** Pages the repository publishes next to the site, such as the learning course; a page may link to them. */
export const servedPages: readonly string[] = ["courses/onec-learning/slides/index.html"];

/** The kinds of files the build may carry to the repository root. */
export const publishedExtensions: readonly string[] = [".html", ".css", ".js", ".svg"];
