// Check the rendered pages, including repeated chips and links in the price table.
import assert from "node:assert/strict";
import { test } from "node:test";

import { textParts } from "../../../../scripts/lib/html.ts";
import { linksIn, textOf } from "../built-pages.ts";
import type { Page } from "./components/layout.ts";
import { guidePages } from "./guide-pages.ts";
import { type ExampleTool, exampleTools } from "./tools.ts";

const { bsl, oneScript, sync, vanessa, unit } = exampleTools;
const pages = guidePages();

// In reading order: review, tests, then the three ways of working on the home page.
const places = new Map<string, readonly ExampleTool[]>([
  ["index.html", [bsl, unit, vanessa, sync, bsl, bsl, vanessa, bsl, unit]],
  ["ai.html", [oneScript]],
  ["price.html", [oneScript, bsl, unit, vanessa, sync]],
  ["sources.html", [bsl, oneScript, unit, vanessa, sync]],
]);

function checkCaptions({ output, html }: Page): void {
  assert.doesNotMatch(textOf(html), /в примере (?:нет|вручную)/u);
  const expected = places.get(output) ?? [];
  const captions = linksIn(html).filter(({ text }) => text.includes("в примере,"));
  const visible = textParts(html).filter((text) => text.includes("в примере,"));
  assert.equal(visible.length, captions.length, `${output}: caption without a link`);
  assert.equal(captions.length, expected.length, `${output}: missing or extra caption`);
  for (const [index, item] of expected.entries()) {
    const actual = captions[index];
    const label = `${item.name}: ${item.status}`;
    assert.ok(actual, label);
    assert.equal(actual.href, item.href, label);
    if (actual.tag.includes("aria-label=")) {
      assert.ok(actual.tag.includes(`aria-label="${label}"`), label);
      assert.equal(actual.text, item.status, label);
    } else {
      assert.equal(actual.text, label, label);
    }
  }
}

test("every tool caption links to its example with the same status on every page", () => {
  for (const page of pages) checkCaptions(page);
});

test("a different status or a caption without a link fails the comparison", () => {
  const page = pages.find(({ output }) => output === "price.html");
  assert.ok(page);
  const label = `${oneScript.name}: ${oneScript.status}`;
  const wrong = page.html.replace(label, `${oneScript.name}: ${sync.status}`);
  assert.notEqual(wrong, page.html);
  assert.throws(() => {
    checkCaptions({ ...page, html: wrong });
  }, /OneScript/u);

  const plain = page.html.replace(`<a href="${oneScript.href}">${label}</a>`, label);
  assert.notEqual(plain, page.html);
  assert.throws(() => {
    checkCaptions({ ...page, html: plain });
  }, /caption without a link/u);
});
