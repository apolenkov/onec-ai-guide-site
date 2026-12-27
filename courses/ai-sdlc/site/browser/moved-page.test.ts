import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { runBrowser } from "./fixtures.ts";

const SITE = "https://example.test/site/";

const RELEASE = "допуск-выпуск-и-откат";

/** Разные якоря старой страницы могут вести на разные страницы. */
function open(address: string): string[] {
  const { hash, protocol } = new URL(address);
  const replace = mock.fn<(url: string) => void>();
  runBrowser("moved-page.browser.ts", {
    location: { hash, protocol, replace },
    document: {
      querySelector: () => ({ href: `${SITE}index.html` }),
      querySelectorAll: () => [
        { href: `${SITE}ai.html#code`, parentElement: { id: "code" } },
        { href: `${SITE}ai.html#delivery`, parentElement: { id: RELEASE } },
      ],
    },
  });
  return replace.mock.calls.map((call) => call.arguments[0]);
}

test("a saved place with a new place of its own opens it", () => {
  assert.deepEqual(open(`${SITE}journey.html#code`), [`${SITE}ai.html#code`]);
});

test("a saved place with a Russian name opens its place: the address has it encoded", () => {
  const address = `${SITE}docs/operating-model.html#${RELEASE}`;
  assert.match(new URL(address).hash, /^#%D0/u);
  assert.deepEqual(open(address), [`${SITE}ai.html#delivery`]);
});

test("a place with a broken encoding opens the main page", () => {
  for (const place of ["%", "%D0", "%D0%B4%", "code%E0%A4%A"])
    assert.deepEqual(open(`${SITE}journey.html#${place}`), [`${SITE}index.html`], place);
});

test("any other saved address opens the main page", () => {
  for (const address of ["journey.html", "journey.html#stages", "journey.html?stage=code"])
    assert.deepEqual(open(SITE + address), [`${SITE}index.html`]);
});

test("from a disk the reader stays and follows the link", () => {
  assert.deepEqual(open("file:///course/journey.html#code"), []);
});
