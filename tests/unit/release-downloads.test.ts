// Tests of preparing a release in a branch and checking it before the release is published.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import { prepareRelease } from "../../scripts/prepare-release.ts";
import {
  digest,
  READING_MAP,
  readRelease,
  releaseUrl,
  restoreRelease,
} from "../../scripts/restore-pdf.ts";

const OLD_TAG = "guide-pdf-20260101";
const NEW_TAG = "guide-pdf-20260102";
const EDITIONS = ["docs/decision.pdf", "training/briefing.pdf", "training/briefing.pptx"];
const ARCHIVED = "downloads/knowledge-map.pdf";
const DOWNLOADS = [...EDITIONS, ARCHIVED];
const SOURCES = [
  "README.md",
  "404.html",
  READING_MAP,
  "courses/ai-sdlc/site/pages/overview.html",
  "courses/ai-sdlc/slides/training/briefing.html",
];
const BUILT_PAGES = ["index.html", "training/briefing.html"];
const roots: string[] = [];
after(() => Promise.all(roots.map((root) => rm(root, { recursive: true, force: true }))));

const links = (tag: string): string =>
  DOWNLOADS.map((file) => releaseUrl(tag) + path.basename(file)).join("\n");

async function put(root: string, file: string, text: string): Promise<void> {
  await mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await writeFile(path.join(root, file), text);
}

/** A small tree with the released files, the pages that link them and both lists. */
async function releasedTree(): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), "release-downloads-"));
  roots.push(root);
  for (const file of DOWNLOADS) await put(root, file, `released ${file}`);
  for (const file of [...SOURCES, ...BUILT_PAGES]) await put(root, file, links(OLD_TAG));
  const digests = DOWNLOADS.map((file) => [file, digest(Buffer.from(`released ${file}`))]);
  const files: unknown = Object.fromEntries(digests);
  await put(root, "scripts/pdf-release.json", JSON.stringify({ tag: OLD_TAG, files }));
  const editions = [{ html: [], downloads: EDITIONS, facts: [] }];
  const facts = { editions, archived: { files: [ARCHIVED] } };
  await put(root, "scripts/download-facts.json", JSON.stringify(facts));
  return root;
}

/** Stands for npm run build:site, which carries the links from the sources to the pages. */
async function buildPages(root: string): Promise<void> {
  for (const page of BUILT_PAGES) await put(root, page, links(NEW_TAG));
}

test("a prepared release passes the local check before it is published", async (context) => {
  const download = context.mock.method(globalThis, "fetch", () =>
    Promise.reject(new Error("the release is not published")),
  );
  const root = await releasedTree();
  await put(root, "docs/decision.pdf", "reprinted");
  await assert.rejects(restoreRelease(root), /docs\/decision\.pdf: SHA-256 differs/);

  assert.deepEqual(await prepareRelease(NEW_TAG, root), ["docs/decision.pdf"]);
  await buildPages(root);
  await restoreRelease(root);

  const release = await readRelease(root);
  assert.equal(release.tag, NEW_TAG);
  assert.equal(release.files["docs/decision.pdf"], digest(Buffer.from("reprinted")));
  assert.deepEqual(Object.keys(release.files), DOWNLOADS);
  for (const file of SOURCES) {
    assert.equal(await readFile(path.join(root, file), "utf8"), links(NEW_TAG), file);
  }
  assert.equal(download.mock.callCount(), 0);
});

test("the check names a page that still links the previous release", async () => {
  const root = await releasedTree();
  await prepareRelease(NEW_TAG, root);
  await assert.rejects(restoreRelease(root), /^Error: index\.html: missing .*guide-pdf-20260102/);
});

test("the check names the reading map when only it links the previous release", async () => {
  const root = await releasedTree();
  await prepareRelease(NEW_TAG, root);
  await buildPages(root);
  await put(root, READING_MAP, links(OLD_TAG));
  await assert.rejects(
    restoreRelease(root),
    /^Error: .*reading-map\.md: missing .*guide-pdf-20260102/,
  );
});

test("a missing file is downloaded and must match its digest", async (context) => {
  const root = await releasedTree();
  const target = path.join(root, "training/briefing.pptx");
  await rm(target);
  let body = "damaged";
  context.mock.method(globalThis, "fetch", () => Promise.resolve(new Response(body)));
  await assert.rejects(restoreRelease(root), /training\/briefing\.pptx: SHA-256 differs/);
  body = "released training/briefing.pptx";
  await restoreRelease(root);
  assert.equal(await readFile(target, "utf8"), body);
});

const REFUSED = [
  {
    name: "a changed archived file",
    change: (root: string) => put(root, ARCHIVED, "reprinted"),
    tag: NEW_TAG,
    message: /knowledge-map\.pdf: an archived file must not change/,
  },
  {
    name: "a download that is not here",
    change: (root: string) => rm(path.join(root, "training/briefing.pptx")),
    tag: NEW_TAG,
    message: /briefing\.pptx: no local file/,
  },
  {
    name: "a source without the release link",
    change: (root: string) => put(root, "404.html", "no links"),
    tag: NEW_TAG,
    message: /404\.html: no link to/,
  },
  {
    name: "a tag of another form",
    change: () => Promise.resolve(),
    tag: "latest",
    message: /"latest" is not a tag/,
  },
] as const;

for (const { name, change, tag, message } of REFUSED) {
  test(`${name} is refused and nothing is written`, async () => {
    const root = await releasedTree();
    await change(root);
    await assert.rejects(prepareRelease(tag, root), message);
    assert.equal((await readRelease(root)).tag, OLD_TAG);
    assert.equal(await readFile(path.join(root, "README.md"), "utf8"), links(OLD_TAG));
  });
}
