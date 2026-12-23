// The former addresses of chapter parts: each one still opens and leads into the chapter.
import assert from "node:assert/strict";
import { test } from "node:test";

import { formerParts } from "./build-config.ts";
import { builtPages, idsOf, linksIn, partOf, targetOf } from "./built-pages.ts";
import { movedPages } from "./moved-pages.ts";

async function chapterPages(): Promise<{ output: string; html: string }[]> {
  return [...(await builtPages())].map(([output, html]) => ({ output, html }));
}

test("every former part address leads into its chapter, section by section", async () => {
  const pages = await chapterPages();
  const places = new Map(pages.map(({ output, html }) => [output, new Set(idsOf(html))]));
  const moved = movedPages(pages);
  assert.equal(moved.length, 20);
  for (const { output, html } of moved) {
    const part = formerParts.find((candidate) => candidate.output === output);
    assert.ok(part, output);
    assert.match(html, /<meta name="robots" content="noindex">/u, output);
    assert.ok(partOf(html, /rel="canonical" href="([^"]+)"/u).endsWith(part.chapter), output);
    assert.ok(!places.has(output), `${output} is also a page of the course`);
    const targets = linksIn(html).map(({ href }) => targetOf(output, href));
    assert.deepEqual(
      targets.map((target) => target?.id),
      [part.ids[0], ...part.ids],
      output,
    );
    for (const target of targets) {
      assert.equal(target?.output, part.chapter, output);
      assert.ok(places.get(part.chapter)?.has(target.id), `${output}: #${target.id}`);
    }
    assert.deepEqual(idsOf(html), ["main", ...part.ids], output);
  }
});

test("a lost section or chapter of a former address stops the build", async () => {
  const pages = await chapterPages();
  const part = { output: "docs/pilot-02.html", chapter: "docs/pilot.html", ids: ["нет"] };
  assert.throws(() => movedPages(pages, [part]), /docs\/pilot\.html has no section #нет/u);
  assert.throws(() => movedPages([], [part]), /No chapter for the former address/u);
});
