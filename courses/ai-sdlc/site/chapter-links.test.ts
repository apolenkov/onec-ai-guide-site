import assert from "node:assert/strict";
import { test } from "node:test";
import MarkdownIt from "markdown-it";
import {
  assignHeadingIds,
  chapterPageAnchors,
  rewriteChapterLinks,
  type Anchor,
} from "./chapter-links.ts";

const md = new MarkdownIt({ html: false, linkify: true });
const parse = (text: string) => md.parse(text, {});
const render = (tokens: ReturnType<typeof parse>) =>
  md.renderer.render(tokens, md.options, {});

test("headings get ids from their text; repeats are numbered, renamed headings keep their old id", () => {
  const tokens = parse(
    "# Один\n\n## Два\n\n## Два\n\n## Тарифы публичного API\n\n## !!!\n",
  );
  assignHeadingIds(tokens);
  assert.deepEqual(
    tokens
      .filter((token) => token.type === "heading_open")
      .map((token) => token.attrGet("id")),
    ["один", "два", "два-2", "доступ-и-цены", null],
  );
});

test("an anchor knows the page of its heading, by its id and by its source slug", () => {
  const page1 = parse("# Один\n");
  const page2 = parse("## Тарифы публичного API\n");
  for (const tokens of [page1, page2]) assignHeadingIds(tokens);
  const anchors = chapterPageAnchors([page1, page2], ["a.html", "a-02.html"]);
  assert.deepEqual(anchors.get("один"), { output: "a.html", id: "один" });
  assert.deepEqual(anchors.get("доступ-и-цены"), {
    output: "a-02.html",
    id: "доступ-и-цены",
  });
  assert.deepEqual(anchors.get("тарифы-публичного-api"), {
    output: "a-02.html",
    id: "доступ-и-цены",
  });
});

const outputs = new Map([
  ["docs/a.md", "docs/a.html"],
  ["docs/b.md", "docs/b.html"],
]);
const anchorsOfB = new Map<string, Anchor>([
  ["раздел", { output: "docs/b-02.html", id: "раздел" }],
]);
const chapterAnchors = new Map([["docs/b.md", anchorsOfB]]);

function rewrite(text: string, output = "docs/a.html"): string {
  const tokens = parse(text);
  rewriteChapterLinks(tokens, "docs/a.md", output, chapterAnchors, outputs);
  return render(tokens);
}

test("a link to a chapter section lands on the page that holds the section", () => {
  assert.match(
    rewrite("[b](b.md#раздел)\n"),
    /<a href="b-02\.html#раздел" data-stage-link="">b<\/a>/u,
  );
});

test("a link to a whole chapter goes to its first page", () => {
  assert.match(
    rewrite("[b](b.md)\n"),
    /<a href="b\.html" data-stage-link="">/u,
  );
});

test("an outside link stays as it is", () => {
  assert.match(
    rewrite("[x](https://example.org/a.md#b) [y](mailto:a@b.c)\n"),
    /href="https:\/\/example\.org\/a\.md#b".*href="mailto:a@b\.c"/u,
  );
});

test("a link to the same page keeps only its fragment", () => {
  const tokens = parse("[here](#x)\n");
  rewriteChapterLinks(
    tokens,
    "docs/a.md",
    "docs/a.html",
    new Map([
      ["docs/a.md", new Map([["x", { output: "docs/a.html", id: "x" }]])],
    ]),
    outputs,
  );
  assert.match(render(tokens), /<a href="#x">/u);
});

test("an unmapped link and a missing anchor stop the build", () => {
  assert.throws(
    () => rewrite("[c](c.md)\n"),
    /Unmapped local link in docs\/a\.md: c\.md/u,
  );
  assert.throws(
    () => rewrite("[b](b.md#нет)\n"),
    /Missing chapter anchor in docs\/a\.md: b\.md#%D0%BD%D0%B5%D1%82/u,
  );
});
