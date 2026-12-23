// What may be published: the built site passes, and everything outside the list stops the build.
import assert from "node:assert/strict";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import JSZip from "jszip";

import { checkDownloads } from "../../../scripts/check-downloads.ts";
import { nodeText, parseDocument } from "../../../scripts/lib/html.ts";
import {
  listFiles,
  normalizeText,
  REPOSITORY_URL,
  ROOT,
  SITE_URL,
} from "../../../scripts/lib/site.ts";
import { smallPdf } from "../../../tests/helpers/small-pdf.ts";
import { temporaryFolder } from "../../../tests/helpers/temporary-folder.ts";
import { buildPages, buildSite } from "./build.ts";
import { keptFiles, publishedExtensions, repositoryOnly } from "./build-config.ts";
import {
  forbiddenIn,
  pageProblems,
  publicationProblems,
  textProblems,
} from "./publication-guard.ts";

const subjectRoot = path.resolve(import.meta.dirname, "..");
const SCENARIO = repositoryOnly[0] ?? "";
const SCENARIO_LINK = `${REPOSITORY_URL}blob/main/courses/ai-sdlc/${SCENARIO}`;
// Made from parts, so the repository itself holds no string that looks like a real number.
const TICKET = ["TASK", "1"].join("-");
const MACHINE_PATH = ["", "Users", "someone", "notes.md"].join("/");
const LONG_LINE = 80;

async function folderWith(files: Readonly<Record<string, string | Uint8Array>>): Promise<string> {
  const folder = await temporaryFolder("publication");
  for (const [name, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(folder, name)), { recursive: true });
    await writeFile(path.join(folder, name), content);
  }
  return folder;
}

test("the built site and the pages kept by hand may be published", async () => {
  const folder = await folderWith({});
  await buildSite(subjectRoot, path.join(folder, "site"));
  for (const file of keptFiles) {
    assert.deepEqual(pageProblems(file, await readFile(path.join(ROOT, file), "utf8")), []);
  }
});

test("a file outside the list and an unknown kind of file are refused", async () => {
  const folder = await folderWith({ "extra.html": "", "favicon.ico": "", "logo.svg": "<svg/>" });
  assert.deepEqual(await publicationProblems(folder), [
    "extra.html: not in the publication list of build-config.ts",
    "favicon.ico: unknown kind of file, see publishedExtensions in build-config.ts",
    "logo.svg: not in the publication list of build-config.ts",
  ]);
});

test("pictures and fonts are carried to the root and not read as text", async () => {
  const files = ["docs/media/a.png", "docs/media/b.svg", "docs/media/c.woff2"];
  const folder = await folderWith(Object.fromEntries(files.map((file) => [file, TICKET])));
  assert.deepEqual(await listFiles(publishedExtensions, folder), files);
  assert.deepEqual(await publicationProblems(folder), [
    `docs/media/b.svg: an internal number: "${TICKET}"`,
  ]);
});

const REFUSED = [
  ["a path of a local machine", MACHINE_PATH],
  ["a path under the home folder", ["~", "work", "notes"].join("/")],
  ["an address of a local file", "file:///tmp/page.html"],
  ["an internal number", TICKET],
  ["an internal decision", ["decision", "100"].join("-")],
  ["the repository-only scenario", "08-director-talk.md"],
] as const;

for (const [name, value] of REFUSED) {
  test(`${name} is refused in a page and in a search index`, () => {
    assert.equal(textProblems("index.html", `<p>${value}</p>`).length, 1);
    assert.equal(forbiddenIn("search.json", JSON.stringify({ text: value })).length, 1);
  });
}

test("page numbers and addresses of other sites are not mistaken for private strings", () => {
  const text = "decision-02.html https://example.com/home/page GPT-5 UTF-8";
  assert.deepEqual(forbiddenIn("index.html", text), []);
});

const UNPUBLISHED = [
  "docs/unknown.html",
  "../courses/ai-sdlc/docs/reading-map.md",
  `${SITE_URL}docs/unknown.html`,
  `${REPOSITORY_URL}blob/main/scripts/serve.ts`,
  `${REPOSITORY_URL}tree/main/courses/ai-sdlc/docs/sdlc-standard`,
];

for (const link of UNPUBLISHED) {
  test(`a link to ${link} is refused`, () => {
    assert.deepEqual(textProblems("index.html", `<a href="${link}">x</a>`), [
      `index.html: links a file outside the publication list: "${link}"`,
    ]);
  });
}

test("links to published files, kept folders and other sites pass", () => {
  const links = [
    "docs/decision-02.html#x",
    "#map",
    SITE_URL,
    `${REPOSITORY_URL}tree/main/examples/order-address`,
    `${REPOSITORY_URL}blob/main/courses/ai-sdlc/docs/decision/decision.md`,
    `${REPOSITORY_URL}issues/new`,
    "https://example.com/page",
  ];
  const html = links.map((link) => `<a href="${link}">x</a>`).join("");
  assert.deepEqual(textProblems("index.html", html), []);
});

test("a stylesheet may not load an unpublished file", () => {
  assert.equal(textProblems("site.css", "a { background: url(secret.png); }").length, 1);
  assert.equal(textProblems("site.css", '@import url("secret.css");').length, 1);
  assert.equal(textProblems("site.css", '@import "secret.css";').length, 1);
  assert.deepEqual(textProblems("site.css", '@import url("course-variables.css");'), []);
});

/** A copy of the course sources with one paragraph added to a chapter. */
async function courseWith(paragraph: string): Promise<string> {
  const folder = await folderWith({});
  const root = path.join(folder, "courses", "ai-sdlc");
  await cp(subjectRoot, root, { recursive: true });
  // The build also reads the browser code of the courses and the 1C example.
  for (const shared of [path.join("tools", "course"), "examples"]) {
    await cp(path.join(ROOT, shared), path.join(folder, shared), { recursive: true });
  }
  const chapter = path.join(root, "docs", "learning", "learning.md");
  // Right before the first section: the end of a split chapter may hold only its continuation.
  const text = await readFile(chapter, "utf8");
  await writeFile(
    chapter,
    text.replace("\n## ", () => `\n${paragraph}\n\n## `),
  );
  return root;
}

const STOPPED = [
  [`[сценарий](${SCENARIO_LINK})`, /stays in the repository.*\n.*outside the publication list/su],
  ["[сценарий](../sdlc-standard/director-talk/08-director-talk.md)", /Unmapped local link/u],
  [`Номер ${TICKET}.`, /an internal number/u],
] as const;

for (const [paragraph, message] of STOPPED) {
  test(`the text "${paragraph}" in a chapter stops the build`, async () => {
    const root = await courseWith(paragraph);
    await assert.rejects(buildSite(root, path.join(root, "out")), message);
  });
}

test("no page repeats a paragraph of the repository-only scenario", async () => {
  const scenario = await readFile(path.join(subjectRoot, SCENARIO), "utf8");
  const paragraphs = scenario
    .split("\n")
    .filter((line) => line.length >= LONG_LINE && !line.startsWith("|"))
    .map((line) =>
      normalizeText(line.replace(/\[([^\]]*)\]\([^)]*\)/gu, "$1").replace(/\*/gu, "")),
    );
  assert.ok(paragraphs.length > 0);
  const pages = await buildPages(subjectRoot);
  const text = normalizeText(pages.map(({ html }) => nodeText(parseDocument(html))).join(" "));
  assert.deepEqual(
    paragraphs.filter((paragraph) => text.includes(paragraph)),
    [],
  );
});

/** The errors of the download check for one archived file. */
async function downloadErrors(name: string, content: string | Uint8Array): Promise<string[]> {
  const manifest = JSON.stringify({ editions: [], archived: { files: [name] } });
  const root = await folderWith({ "scripts/download-facts.json": manifest, [name]: content });
  return (await checkDownloads(root)).errors;
}

test("the metadata of a PDF may not hold an internal number", async () => {
  const errors = await downloadErrors("a.pdf", smallPdf({ title: TICKET, lines: ["Text"] }));
  assert.deepEqual(errors, [`a.pdf: an internal number: "${TICKET}"`]);
});

test("the properties of a PowerPoint file may not hold a path of a machine", async () => {
  const deck = new JSZip();
  deck.file("docProps/core.xml", `<cp:coreProperties>${MACHINE_PATH}</cp:coreProperties>`);
  const errors = await downloadErrors("a.pptx", await deck.generateAsync({ type: "uint8array" }));
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? "", /^a\.pptx: a path of a local machine/u);
});

test("a download that cannot be read is an error, not a pass", async () => {
  const errors = await downloadErrors("a.pdf", "not a PDF");
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? "", /^a\.pdf: cannot be read: /u);
});
