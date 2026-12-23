// The former addresses: each one still opens, keeps its places and leads to a page and a place that exist.
import assert from "node:assert/strict";
import { test } from "node:test";

import { formerPages } from "./build-config.ts";
import { idsOf, linksIn, partOf, targetOf } from "./built-pages.ts";
import { guidePages } from "./guide/guide-pages.ts";
import { stageOutput, stages } from "./guide/stages.ts";
import { movedPages, movedTo } from "./moved-pages.ts";

const places = new Map(guidePages().map(({ output, html }) => [output, new Set(idsOf(html))]));
const moved = new Map(movedPages().map(({ output, html }) => [output, html]));

/** The links of a former page below its menu. */
function linksOf(output: string): ReturnType<typeof linksIn> {
  return linksIn(partOf(moved.get(output) ?? "", /<main[^>]*>([\s\S]*)<\/main>/u));
}

test("every former page keeps its places and leads to a page and a place that exist", () => {
  assert.ok(formerPages.length >= 49);
  for (const { output, ids } of formerPages) {
    const html = moved.get(output) ?? "";
    assert.deepEqual(idsOf(html).toSorted(), ["main", ...ids].toSorted(), output);
    assert.match(html, /<meta name="robots" content="noindex">/u, output);
    const targets = linksOf(output).map(({ href }) => targetOf(output, href));
    assert.ok(targets.length > 0, output);
    for (const target of targets) {
      const found = places.get(target?.output ?? "");
      assert.ok(found, output);
      assert.ok(target?.id === "" || found.has(target?.id ?? ""), `${output}: ${target?.id ?? ""}`);
    }
    const canonical = partOf(html, /rel="canonical" href="([^"]+)"/u);
    const main = targets[0]?.output ?? "";
    assert.ok(canonical.endsWith(main === "index.html" ? "/onec-ai-guide-site/" : main), output);
  }
});

test("the stages of the former stage page lead to their own pages", () => {
  const [, ...links] = linksOf("journey.html");
  assert.deepEqual(
    links.map(({ href }) => href),
    stages.map(({ id }) => stageOutput(id)),
  );
});

test("a former part of a chapter goes where its chapter goes", () => {
  assert.equal(movedTo("docs/tools-02.html"), movedTo("docs/tools.html"));
});

test("a former address without a new place stops the build", () => {
  assert.throws(
    () => movedPages([{ output: "docs/none.html", ids: [] }]),
    /No new place for the former address docs\/none\.html/u,
  );
});

test("no page of the guide links a former address", () => {
  for (const { output, html } of guidePages())
    for (const { href } of linksIn(html))
      assert.ok(!moved.has(targetOf(output, href)?.output ?? ""), `${output}: ${href}`);
});
