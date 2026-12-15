// Tests of chapter-return.browser.ts: the way back from a chapter carries the stage or the page it came from.
import assert from "node:assert/strict";
import test, { type Mock, mock } from "node:test";

import { lastAttribute, runBrowser } from "./fixtures.ts";

interface FakeLink {
  readonly href: string;
  setAttribute: Mock<(name: string, value: string) => void>;
  replaceChildren: Mock<(text: string) => void>;
}

function fakeLink(href: string): FakeLink {
  const setAttribute = mock.fn<(name: string, value: string) => void>();
  const replaceChildren = mock.fn<(text: string) => void>();
  return {
    get href(): string {
      return (
        setAttribute.mock.calls.filter((call) => call.arguments[0] === "href").at(-1)
          ?.arguments[1] ?? href
      );
    },
    setAttribute,
    replaceChildren,
  };
}

function value(link: FakeLink, name: string): string | undefined {
  return lastAttribute(link, name);
}

function label(link: FakeLink): string | undefined {
  return link.replaceChildren.mock.calls.at(-1)?.arguments[0];
}

function open(search: string): { returnLinks: FakeLink[]; stageLinks: FakeLink[] } {
  const returnLinks = [fakeLink("https://example.test/docs/pilot.html")];
  const stageLinks = [fakeLink("https://example.test/docs/measurement.html")];
  const querySelectorAll = (selector: string): FakeLink[] => {
    if (selector === "[data-return-link]") return returnLinks;
    if (selector === "[data-stage-link]") return stageLinks;
    return [];
  };
  runBrowser("chapter-return.browser.ts", {
    location: { search },
    URL,
    URLSearchParams,
    document: { querySelectorAll },
  });
  return { returnLinks, stageLinks };
}

test("a chapter opened from a stage returns to that stage and keeps it in its links", () => {
  const { returnLinks, stageLinks } = open("?stage=code");
  const [back] = returnLinks;
  const [stage] = stageLinks;
  assert.ok(back && stage);
  assert.equal(value(back, "href"), "https://example.test/docs/pilot.html#code");
  assert.equal(label(back), '← К этапу "Код"');
  assert.equal(value(stage, "href"), "https://example.test/docs/measurement.html?stage=code");
});

test("a chapter opened from the overview returns to the sources of the main page", () => {
  const { returnLinks, stageLinks } = open("?from=overview");
  const [back] = returnLinks;
  const [stage] = stageLinks;
  assert.ok(back && stage);
  assert.equal(value(back, "href"), "https://example.test/docs/index.html#sources");
  assert.equal(label(back), "← К источникам на главной");
  assert.equal(value(stage, "href"), "https://example.test/docs/measurement.html?from=overview");
});

test("a chapter opened from the team page returns to the team section", () => {
  const { returnLinks, stageLinks } = open("?from=team");
  const [back] = returnLinks;
  const [stage] = stageLinks;
  assert.ok(back && stage);
  assert.equal(value(back, "href"), "https://example.test/docs/index.html#team");
  assert.equal(label(back), "← К работе команды на главной");
  assert.equal(value(stage, "href"), "https://example.test/docs/measurement.html?from=team");
});

test("an unknown stage falls back to the overview or leaves the links intact", () => {
  const known = open("?stage=missing&from=team");
  const [back] = known.returnLinks;
  assert.ok(back);
  assert.equal(value(back, "href"), "https://example.test/docs/index.html#team");
  const plain = open("");
  const [untouched] = plain.returnLinks;
  assert.ok(untouched);
  assert.deepEqual(
    [value(untouched, "href"), untouched.replaceChildren.mock.callCount()],
    [undefined, 0],
  );
});
