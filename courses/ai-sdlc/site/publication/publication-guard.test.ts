// What may be published: the built site passes, and everything outside the list stops the build.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { EXAMPLE_URL, REPOSITORY_URL, ROOT, SITE_URL } from "../../../../scripts/lib/site.ts";
import { temporaryFolder } from "../../../../tests/helpers/temporary-folder.ts";
import { buildPages, buildSite } from "../build.ts";
import { keptFiles } from "../build-config.ts";
import {
  forbiddenIn,
  pageProblems,
  publicationProblems,
  textProblems,
} from "./publication-guard.ts";

// Made from parts, so the repository itself holds no string that looks like a real number.
const TICKET = ["TASK", "1"].join("-");
const MACHINE_PATH = ["", "Users", "someone", "notes.md"].join("/");

async function folderWith(files: Readonly<Record<string, string>>): Promise<string> {
  const folder = await temporaryFolder("publication");
  for (const [name, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(folder, name)), { recursive: true });
    await writeFile(path.join(folder, name), content);
  }
  return folder;
}

test("the built site and the pages kept by hand may be published", async () => {
  await buildSite(path.join(await folderWith({}), "site"));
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

const REFUSED = [
  ["a path of a local machine", MACHINE_PATH],
  ["a path under the home folder", ["~", "work", "notes"].join("/")],
  ["an address of a local file", "file:///tmp/page.html"],
  ["an internal number", TICKET],
  ["an internal decision", ["decision", "100"].join("-")],
] as const;

for (const [name, value] of REFUSED) {
  test(`${name} is refused in a page and in a script`, () => {
    assert.equal(textProblems("index.html", `<p>${value}</p>`).length, 1);
    assert.equal(forbiddenIn("page-controls.js", `// ${value}`).length, 1);
  });
}

test("page numbers and addresses of other sites are not mistaken for private strings", () => {
  const text = "decision-02.html https://example.com/home/page GPT-5 UTF-8";
  assert.deepEqual(forbiddenIn("index.html", text), []);
});

const UNPUBLISHED = [
  "docs/unknown.html",
  "../courses/ai-sdlc/README.md",
  `${SITE_URL}docs/unknown.html`,
  `${REPOSITORY_URL}blob/main/scripts/serve.ts`,
  `${REPOSITORY_URL}tree/main/courses/ai-sdlc`,
  // The course pages stayed as addresses that lead on; the files the course asked for did not stay.
  "courses/onec-learning/slides/course.css",
];

for (const link of UNPUBLISHED) {
  test(`a link to ${link} is refused`, () => {
    assert.deepEqual(textProblems("index.html", `<a href="${link}">x</a>`), [
      `index.html: links a file outside the publication list: "${link}"`,
    ]);
  });
}

test("links to published files, the example on GitHub and other sites pass", () => {
  const links = [
    "process/code.html#x",
    "#map",
    "courses/onec-learning/slides/index.html",
    SITE_URL,
    `${REPOSITORY_URL}tree/main/examples/order-address`,
    `${REPOSITORY_URL}issues/new`,
    EXAMPLE_URL,
    `${EXAMPLE_URL}/blob/main/docs/tutorial.md`,
    "https://example.com/page",
  ];
  const html = links.map((link) => `<a href="${link}">x</a>`).join("");
  assert.deepEqual(textProblems("index.html", html), []);
});

test("a stylesheet may not load an unpublished file", () => {
  const styles = "styles/guide.css";
  assert.equal(textProblems(styles, "a { background: url(secret.png); }").length, 1);
  assert.equal(textProblems(styles, '@import url("secret.css");').length, 1);
  assert.equal(textProblems(styles, '@import "secret.css";').length, 1);
  assert.deepEqual(textProblems(styles, '@import url("tokens.css");'), []);
});

test("an internal number in the text of one page stops the build", async () => {
  const [first, ...others] = buildPages();
  assert.ok(first);
  const spoiled = { ...first, html: first.html.replace("</main>", `<p>${TICKET}</p></main>`) };
  await assert.rejects(
    buildSite(path.join(await folderWith({}), "site"), [spoiled, ...others]),
    /an internal number/u,
  );
});

test("the site is built into an empty folder only", async () => {
  await assert.rejects(buildSite(await folderWith({ "a.txt": "" })), /must be empty/u);
});
