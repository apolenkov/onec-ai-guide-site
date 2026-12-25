// Tests of the one setting that leads the example links of the phone deck to another repository.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { buildLearningDeck, courseResources, parseRepository, pointExampleLinks } from "./build.ts";

const OTHER_REPOSITORY = "https://github.com/example/reference";
const PAGES = ["phone.html", "phone-checks.html", "phone-ai.html"] as const;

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
  const checks = read("phone-checks.html");
  const second = read("phone-ai.html");
  const notes = read("phone-notes.js");
  for (const text of [first, checks, second, notes]) {
    assert.doesNotMatch(text, /(?<![\w./-])(?:config|start)\/|check:order-phone|examples\//u);
  }
  assert.match(checks, /<code>npm run check<\/code>/u);
  assert.match(checks, /\/blob\/main\/check\/core\.ts"\s*>check\/core\.ts</u);
  assert.match(checks, /\/blob\/main\/check\.ts\?plain=1"\s*>check\.ts</u);
  assert.match(second, />src\/ \(ветка track\/ai\)</u);
  assert.match(second, />src\/</u);
  assert.match(notes, /check\/core\.ts закрепляет предрелиз/u);
  const addresses = (text: string): string[] => text.match(/https:[^"]+/gu) ?? [];
  assert.deepEqual(addresses(notes), addresses(courseResources().get("phone-notes.js") ?? ""));
});

function links(page: string): string[] {
  return [...page.matchAll(/href="(https:[^"]+)"/gu)].map((match) => match[1] ?? "");
}

test("with the setting the links of the built pages lead to the given address", (t) => {
  const read = built(t, OTHER_REPOSITORY);
  for (const page of PAGES) {
    const source = links(readFileSync(join(import.meta.dirname, page), "utf8"));
    const led = links(read(page)).filter((href) => href.startsWith(`${OTHER_REPOSITORY}/`));
    assert.ok(led.length > 0, page);
    assert.equal(led.length, source.filter((href) => href.includes("/order-phone/")).length, page);
    for (const href of led) assert.match(href, /\/(?:blob|tree)\/(?:main|track\/ai)\//u, page);
  }
});

test("with the setting the count of the sets follows the other table of cases", (t) => {
  const read = built(t, OTHER_REPOSITORY);
  assert.match(read("phone-checks.html"), /знает<br \/>18 случаев/u);
  assert.match(read("phone-checks.html"), /адрес, 18 наборов/u);
  const notes = read("phone-notes.js");
  assert.match(notes, /в репозитории по ссылкам 18 наборов\. 25\.12\.2026 на примере курса тест/u);
  assert.match(notes, /из файлов папки src\/ на ветках main и track\/ai/u);
});

test("the setting loses spaces and closing slashes and refuses another kind of address", () => {
  assert.equal(parseRepository(), "");
  assert.equal(parseRepository("  "), "");
  assert.equal(parseRepository(`  ${OTHER_REPOSITORY}//\n`), OTHER_REPOSITORY);
  for (const value of [
    "/",
    "example/reference",
    "https://gitlab.com/example/reference",
    "https://github.com/example",
    "https://github.com/example/..",
    "https://github.com/example/reference/tree/main",
    `${OTHER_REPOSITORY}.git`,
    `${OTHER_REPOSITORY}.git/`,
    `${OTHER_REPOSITORY}.GIT`,
    `${OTHER_REPOSITORY}?tab=1`,
  ]) {
    assert.throws(() => parseRepository(value), /ONEC_EXAMPLE_REPO must look like/u, value);
  }
  assert.throws(() => {
    buildLearningDeck(tmpdir(), "example/reference");
  }, /ONEC_EXAMPLE_REPO must look like/u);
});
