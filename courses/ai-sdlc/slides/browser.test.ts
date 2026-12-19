// Tests of the browser scripts of the decks: links.browser.ts and the slide scripts run in a vm on a fake page.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test, { type Mock, mock } from "node:test";
import vm from "node:vm";

import { toBrowserJs } from "../../../tools/lib/browser.ts";
import { fillData } from "./data-tokens.ts";

const SLIDES = import.meta.dirname;

function browserJs(path: string): string {
  return fillData(toBrowserJs(readFileSync(join(SLIDES, path), "utf8")));
}

interface FakeLink {
  getAttribute: (name: string) => string | null;
  setAttribute: Mock<(name: string, value: string) => void>;
}

function fakeLink(href: string): FakeLink {
  const setAttribute = mock.fn<(name: string, value: string) => void>();
  return { getAttribute: (name) => (name === "href" ? href : null), setAttribute };
}

function attribute(link: FakeLink, name: string): string | undefined {
  return link.setAttribute.mock.calls.filter((call) => call.arguments[0] === name).at(-1)
    ?.arguments[1];
}

test("links.browser.ts rewrites g: and m: links and opens every link in a new tab", () => {
  const guide = fakeLink("g:docs/pilot.html");
  const root = fakeLink("g:");
  const report = fakeLink("m:");
  const external = fakeLink("https://example.test/page");
  const mail = fakeLink("mailto:user@example.test");
  const links = [guide, root, report, external, mail];
  vm.runInNewContext(browserJs("links.browser.ts"), {
    document: { querySelectorAll: () => links },
  });
  assert.equal(
    attribute(guide, "href"),
    "https://apolenkov.github.io/onec-ai-guide-site/docs/pilot.html",
  );
  assert.equal(attribute(root, "href"), "https://apolenkov.github.io/onec-ai-guide-site/");
  assert.match(attribute(report, "href") ?? "", /^https:\/\/filerepository\.1c\.ru\//u);
  assert.equal(attribute(external, "href"), undefined);
  assert.equal(attribute(mail, "href"), undefined);
  links.forEach((link) => {
    assert.equal(attribute(link, "target"), "_blank");
    assert.equal(attribute(link, "rel"), "noopener");
  });
});

interface DeckScript {
  path: string;
  name: string;
  slides: number;
}

const DECK_SCRIPTS: readonly DeckScript[] = [
  { path: "ai-in-1c-development/slides-2.browser.ts", name: "slides-2", slides: 6 },
  { path: "sdlc-standard-and-ai/slides-1.browser.ts", name: "slides-1", slides: 2 },
  { path: "sdlc-standard-and-ai/slides-2.browser.ts", name: "slides-2", slides: 5 },
  { path: "sdlc-standard-and-ai/slides-3.browser.ts", name: "slides-3", slides: 3 },
];

type Insert = Mock<(position: string, markup: string) => void>;

function runDeck(js: string, hasStage = true): Insert {
  const insert = mock.fn<(position: string, markup: string) => void>();
  const stage = { insertAdjacentHTML: insert };
  const getElementById = (id: string): object | undefined =>
    hasStage && id === "stage" ? stage : undefined;
  vm.runInNewContext(js, { document: { getElementById } });
  return insert;
}

function insertedMarkup(script: DeckScript): string {
  const { arguments: args } = runDeck(browserJs(script.path)).mock.calls[0] ?? { arguments: [] };
  assert.equal(args[0], "beforeend");
  return args[1] ?? "";
}

DECK_SCRIPTS.forEach((script) => {
  test(`${script.path}: inserts ${String(script.slides)} slides with filled numbers and sources`, () => {
    const markup = insertedMarkup(script);
    assert.equal((markup.match(/<section class="slide/gu) ?? []).length, script.slides);
    assert.doesNotMatch(markup, /\{\{/u);
    assert.match(markup, /<footer>/u);
  });

  test(`${script.path}: stops when the page has no #stage`, () => {
    const js = browserJs(script.path);
    assert.throws(
      () => {
        runDeck(js, false);
      },
      new RegExp(`${script.name}: на странице нет #stage`, "u"),
    );
  });
});
