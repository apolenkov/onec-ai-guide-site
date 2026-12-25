// Tests of the one setting that leads the example links of the phone deck to another repository.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { buildLearningDeck, courseResources, pointExampleLinks } from "./build.ts";

const OTHER_REPOSITORY = "https://github.com/example/reference";
const PAGES = ["phone.html", "phone-ai.html"] as const;

function built(t: test.TestContext, repository: string): (page: string) => string {
  const dir = mkdtempSync(join(tmpdir(), "onec-learning-links-"));
  t.after(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  buildLearningDeck(dir, repository);
  return (page) => readFileSync(join(dir, page), "utf8");
}

test("the links of the example take the layout of the other repository", () => {
  const sources = "https://github.com/apolenkov/onec-ai-guide-site";
  const page = [
    `${sources}/blob/main/examples/order-phone/config/Configuration.xml`,
    `${sources}/tree/main/examples/order-phone/config/`,
    `${sources}/tree/main/examples/order-phone/start/`,
    `${sources}/blob/main/examples/order-phone/test.os?plain=1`,
  ].join(" ");
  assert.equal(
    pointExampleLinks(page, OTHER_REPOSITORY),
    [
      `${OTHER_REPOSITORY}/blob/main/src/Configuration.xml`,
      `${OTHER_REPOSITORY}/tree/main/src/`,
      `${OTHER_REPOSITORY}/tree/track/ai/src/`,
      `${OTHER_REPOSITORY}/blob/main/test.os?plain=1`,
    ].join(" "),
  );
});

test("without the setting the built deck keeps its pages", (t) => {
  const read = built(t, "");
  for (const page of PAGES) {
    assert.equal(read(page), readFileSync(join(import.meta.dirname, page), "utf8"), page);
  }
  assert.equal(read("phone-notes.js"), courseResources().get("phone-notes.js"));
});

test("with the setting no link of the built deck stays in the example folder", (t) => {
  const read = built(t, OTHER_REPOSITORY);
  for (const page of PAGES) assert.doesNotMatch(read(page), /examples\/order-phone\//u, page);
});

test("with the setting the paths and commands are named as the other repository has them", (t) => {
  const read = built(t, OTHER_REPOSITORY);
  const first = read("phone.html");
  const second = read("phone-ai.html");
  const notes = read("phone-notes.js");
  for (const text of [first, second, notes]) {
    assert.doesNotMatch(text, /(?<![\w./-])(?:config|start)\/|check:order-phone|examples\//u);
  }
  assert.match(first, /<code>npm run check<\/code>/u);
  assert.match(first, /\/blob\/main\/check\/core\.ts"\s*>check\/core\.ts</u);
  assert.match(first, /\/blob\/main\/check\.ts\?plain=1"\s*>check\.ts</u);
  assert.match(second, />src\/ \(ветка track\/ai\)</u);
  assert.match(second, />src\/</u);
  assert.match(notes, /check\/core\.ts закрепляет предрелиз/u);
  const addresses = (text: string): string[] => text.match(/https:[^"]+/gu) ?? [];
  assert.deepEqual(addresses(notes), addresses(courseResources().get("phone-notes.js") ?? ""));
});
