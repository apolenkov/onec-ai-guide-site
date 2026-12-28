// Проверяем сохранность старых адресов и якорей.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import vm from "node:vm";

import { EXAMPLE_URL, ROOT } from "../../../../scripts/lib/site.ts";
import { courseMoves, formerPages } from "../build-config.ts";
import { idsOf, linksIn, partOf, targetOf } from "../built-pages.ts";
import { guidePages } from "../guide/guide-pages.ts";
import { stages } from "../guide/stages.ts";
import { movedPages, movedTo } from "./moved-pages.ts";

const places = new Map(guidePages().map(({ output, html }) => [output, new Set(idsOf(html))]));
const moved = new Map(movedPages().map(({ output, html }) => [output, html]));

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

test("the stages of the former stage page lead to their places, each named by its stage", () => {
  const [, ...links] = linksOf("journey.html");
  assert.deepEqual(
    links.map(({ href, text }) => [href, text]),
    stages.map(({ id, title }) => [`ai.html#${id}`, title]),
  );
});

test("the former page of a stage leads to its place on the process and names the stage", () => {
  for (const { id, title } of stages) {
    const [link, ...others] = linksOf(`process/${id}.html`);
    assert.deepEqual(others, [], id);
    assert.deepEqual([link?.href, link?.text], [`../ai.html#${id}`, title]);
  }
});

test("the roles of the former chapter are on the page of the AI, its release at its stage", () => {
  for (const output of ["docs/operating-model.html", "docs/operating-model-02.html"]) {
    const [main, release, ...others] = linksOf(output).map(({ href }) => targetOf(output, href));
    assert.equal(main?.output, "ai.html", output);
    assert.deepEqual(release, { output: "ai.html", id: "delivery" }, output);
    assert.deepEqual(others, [], output);
  }
});

test("a missing blank opens the page of the same blank, the table of the pilot opens the process with the AI", async () => {
  const html = await readFile(path.join(ROOT, "404.html"), "utf8");
  const script = partOf(html, /<script>([\s\S]*?)<\/script[^>]*>/iu);
  const openedAt = (file: string): string[] => {
    const opened: string[] = [];
    vm.runInNewContext(script, {
      location: {
        pathname: `/onec-ai-guide-site/${file}`,
        replace: (address: string) => opened.push(address),
      },
      document: { querySelector: () => null },
      CSS: { escape: String },
    });
    return opened;
  };
  for (const name of ["case-card", "choice-sheet", "stage-map", "training-plan"]) {
    assert.ok(moved.has(`templates/${name}.html`), name);
    assert.deepEqual(openedAt(`templates/${name}.md`), [
      `/onec-ai-guide-site/templates/${name}.html`,
    ]);
  }
  assert.deepEqual(openedAt("templates/pilot.csv"), ["/onec-ai-guide-site/ai.html"]);
  assert.deepEqual(openedAt("docs/none.md"), []);
});

test("the former pages of ADP and of a team, and their chapters, lead to their places in one step", () => {
  for (const output of ["adp.html", "docs/astra-platform.html", "docs/astra-platform-02.html"])
    assert.equal(movedTo(output), "infra.html#adp", output);
  for (const output of ["team.html", "docs/team-patterns.html"])
    assert.equal(movedTo(output), "ai.html#tools", output);
});

test("no former page leads to another former page", () => {
  for (const { output } of formerPages)
    for (const { href } of linksOf(output)) {
      const target = targetOf(output, href)?.output ?? "";
      assert.ok(!moved.has(target), `${output}: ${href}`);
    }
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

/** У каждого из восьми адресов курса своё назначение. */
test("every course address leads to the example on GitHub", () => {
  assert.deepEqual(
    courseMoves.map(({ output }) => output.replace("courses/onec-learning/slides/", "")).sort(),
    [
      "audit.html",
      "index.html",
      "lab.html",
      "phone-ai.html",
      "phone-checks.html",
      "phone.html",
      "primer.html",
      "setup.html",
    ],
  );
  for (const { output, to, name } of courseMoves) {
    assert.ok(to === EXAMPLE_URL || to.startsWith(`${EXAMPLE_URL}/`), output);
    assert.equal(movedTo(output), to, output);
    const html = moved.get(output) ?? "";
    assert.ok(html !== "", `${output}: no page`);
    assert.ok(html.includes(`href="${to}" data-moved>`), `${output}: the main link`);
    assert.ok(html.includes(`>${name}`), `${output}: the words of the link`);
    assert.ok(html.includes(`<link rel="canonical" href="${to}">`), `${output}: canonical`);
    assert.match(html, /<meta name="robots" content="noindex">/u, output);
  }
});

test("an address outside the site to another repository stops the build", () => {
  for (const to of ["https://github.com/someone/else", `${EXAMPLE_URL}/../../someone/else`])
    assert.throws(
      () =>
        movedPages([
          {
            output: "courses/onec-learning/slides/other.html",
            to,
            name: "x",
            description: "x",
          },
        ]),
      /may leave the site only to https:\/\/github\.com\/apolenkov\/onec-order-reference/u,
      to,
    );
});

test("no page of the guide links a former address", () => {
  for (const { output, html } of guidePages())
    for (const { href } of linksIn(html))
      assert.ok(!moved.has(targetOf(output, href)?.output ?? ""), `${output}: ${href}`);
});

test("the former sources chapter leads to sources, not just any existing guide page", () => {
  for (const [output, destination] of [
    ["docs/ai-dlc/05-sources.html", "sources.html"],
    ["docs/ai-dlc/04-background.html", "ai.html"],
  ] as const) {
    const [link] = linksOf(output);
    assert.ok(link, output);
    assert.deepEqual(targetOf(output, link.href), { output: destination, id: "" }, output);
  }
});
