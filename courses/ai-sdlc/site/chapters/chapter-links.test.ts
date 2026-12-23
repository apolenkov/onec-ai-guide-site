// Guards of chapter-links.ts: heading ids, the pages that hold the headings and rewritten links between chapters.

import assert from "node:assert/strict";
import { test } from "node:test";

import MarkdownIt from "markdown-it";

import {
  addHeadingIds,
  type Anchor,
  chapterPageAnchors,
  rewriteChapterLinks,
} from "./chapter-links.ts";

const md = new MarkdownIt({ html: false, linkify: true });
const parse = (text: string) => md.parse(text, {});
const render = (tokens: ReturnType<typeof parse>) => md.renderer.render(tokens, md.options, {});

test("headings get ids from their text; repeats are numbered, renamed headings keep their old id", () => {
  const tokens = addHeadingIds(
    parse("# Один\n\n## Два\n\n## Два\n\n## Тарифы публичного API\n\n## !!!\n"),
  );
  assert.deepEqual(
    tokens.filter((token) => token.type === "heading_open").map((token) => token.attrGet("id")),
    ["один", "два", "два-2", "доступ-и-цены", null],
  );
});

test("an anchor names the page of its heading, by its id and by its source slug", () => {
  const tokens = addHeadingIds(parse("# Один\n\n## Тарифы публичного API\n"));
  const anchors = chapterPageAnchors(tokens, "a.html");
  assert.deepEqual(anchors.get("один"), { output: "a.html", id: "один" });
  assert.deepEqual(anchors.get("доступ-и-цены"), { output: "a.html", id: "доступ-и-цены" });
  assert.deepEqual(anchors.get("тарифы-публичного-api"), {
    output: "a.html",
    id: "доступ-и-цены",
  });
});

test("equal headings: the first one keeps its text as an anchor, an id wins over a source slug", () => {
  const anchors = chapterPageAnchors(addHeadingIds(parse("## Два\n\n## Два\n")), "a.html");
  assert.deepEqual(anchors.get("два"), { output: "a.html", id: "два" });
  assert.deepEqual(anchors.get("два-2"), { output: "a.html", id: "два-2" });
  assert.equal(anchors.size, 2);
});

test("a source slug that two headings share belongs to the heading that got the id", () => {
  const tokens = addHeadingIds(parse("## Тарифы публичного API\n\n## Тарифы публичного API\n"));
  const anchors = chapterPageAnchors(tokens, "a.html");
  assert.deepEqual(anchors.get("доступ-и-цены-2"), { output: "a.html", id: "доступ-и-цены-2" });
  assert.deepEqual(anchors.get("тарифы-публичного-api"), { output: "a.html", id: "доступ-и-цены" });
});

const outputs = new Map([
  ["docs/a.md", "docs/a.html"],
  ["docs/b.md", "docs/b.html"],
]);
const anchorsOfB = new Map<string, Anchor>([["раздел", { output: "docs/b.html", id: "раздел" }]]);
const chapterAnchors = new Map([["docs/b.md", anchorsOfB]]);

function rewrite(text: string, output = "docs/a.html"): string {
  const context = { source: "docs/a.md", output, chapterAnchors, outputForSource: outputs };
  return render(rewriteChapterLinks(parse(text), context));
}

test("a link to a chapter section lands on the page that holds the section", () => {
  assert.match(rewrite("[b](b.md#раздел)\n"), /<a href="b\.html#раздел">b<\/a>/u);
});

test("a link to a whole chapter goes to its page", () => {
  assert.match(rewrite("[b](b.md)\n"), /<a href="b\.html">/u);
});

test("an outside link stays as it is", () => {
  assert.match(
    rewrite("[x](https://example.org/a.md#b) [y](mailto:a@b.c)\n"),
    /href="https:\/\/example\.org\/a\.md#b".*href="mailto:a@b\.c"/u,
  );
});

test("Russian letters of an outside address stand as they are, other codes stay", () => {
  const address = "https://example.org/%D0%94%D0%BE%D0%BA%20%D0%B0%2F1?x=%20#%E2%82%AC";
  const html = rewrite(`[x](${address})\n`);
  const [, href = ""] = /href="([^"]+)"/u.exec(html) ?? [];
  assert.equal(href, "https://example.org/Док%20а%2F1?x=%20#%E2%82%AC");
  assert.equal(new URL(href).href, new URL(address).href);
});

test("a link to the same page keeps only its fragment", () => {
  const rewritten = rewriteChapterLinks(parse("[here](#x)\n"), {
    source: "docs/a.md",
    output: "docs/a.html",
    chapterAnchors: new Map([["docs/a.md", new Map([["x", { output: "docs/a.html", id: "x" }]])]]),
    outputForSource: outputs,
  });
  assert.match(render(rewritten), /<a href="#x">/u);
});

test("an unmapped link and a missing anchor stop the build", () => {
  assert.throws(() => rewrite("[c](c.md)\n"), /Unmapped local link in docs\/a\.md: c\.md/u);
  assert.throws(
    () => rewrite("[b](b.md#нет)\n"),
    /Missing chapter anchor in docs\/a\.md: b\.md#%D0%BD%D0%B5%D1%82/u,
  );
});

test("a link to another file of the same chapter stays on the page", () => {
  const rewritten = rewriteChapterLinks(parse("[далее](a-more.md#раздел)\n"), {
    source: "docs/a.md",
    output: "docs/a.html",
    chapterAnchors: new Map([
      ["docs/a-more.md", new Map([["раздел", { output: "docs/a.html", id: "раздел" }]])],
    ]),
    outputForSource: outputs,
  });
  assert.match(
    render(rewritten),
    /<a href="#%D1%80%D0%B0%D0%B7%D0%B4%D0%B5%D0%BB"|<a href="#раздел"/u,
  );
});

test("a link to a form of the exercise carries no part number", () => {
  const rewritten = rewriteChapterLinks(parse("[form](templates/example.md)\n"), {
    source: "docs/a.md",
    output: "docs/a.html",
    chapterAnchors: new Map(),
    outputForSource: new Map([["docs/templates/example.md", "templates/example.html"]]),
  });
  assert.match(render(rewritten), /href="\.\.\/templates\/example\.html"/u);
});
