// Return addresses keep their place under both local files and published pages.
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { runBrowser } from "./fixtures.ts";

interface AddedLink {
  className: string;
  dataset: Record<string, string>;
  href: string;
  textContent: string;
}

function linkTo(href: string) {
  const link = {
    href,
    setAttribute: (_name: string, value: string) => {
      link.href = value;
    },
  };
  return link;
}

function open(search: string, { root = "file:///course/", exercise = false } = {}) {
  const map = new URL(root + "index.html#library-workflow");
  const next = linkTo(root + "docs/measurement.html#time");
  const outside = linkTo("https://example.org/docs/guide.html");
  const append = mock.fn<(link: AddedLink) => void>();
  Object.assign(map, { parentElement: { append } });
  runBrowser("chapter-return.browser.ts", {
    location: { search },
    URL,
    URLSearchParams,
    document: {
      querySelector: (selector: string) => {
        if (selector === "[data-exercise-back]") return exercise ? {} : null;
        return selector === "[data-course-map]" ? map : null;
      },
      querySelectorAll: () => [next, outside],
      createElement: () => ({ className: "", dataset: {}, href: "", textContent: "" }),
    },
  });
  const back = append.mock.calls[0]?.arguments[0];
  return { map, back, next, outside };
}

test("a chapter opened from a stage returns to the map entry or the stage it came from", () => {
  const { map, back, next, outside } = open("?stage=code");
  assert.equal(map.href, "file:///course/index.html#stage-code");
  assert.equal(back?.href, "file:///course/journey.html#code");
  assert.equal(back.textContent, "К этапу «Код»");
  assert.equal(outside.href, "https://example.org/docs/guide.html");
  assert.equal(next.href, "file:///course/docs/measurement.html?stage=code#time");
});

test("a chapter opened from practice returns to its step and keeps it in related links", () => {
  const { map, back, next } = open("?from=workflow", { root: "https://example.test/site/" });
  assert.equal(map.href, "https://example.test/site/index.html#practice-workflow");
  assert.equal(back?.href, "https://example.test/site/practice.html#workflow");
  assert.equal(new URL(next.href).search, "?from=workflow");
});

test("overview and team links return to their section of the map", () => {
  const overview = open("?from=overview");
  const team = open("?stage=missing&from=team");
  assert.equal(overview.map.hash, "#sources");
  assert.equal(team.map.hash, "#team");
  assert.equal(new URL(team.next.href).search, "?from=team");
  assert.deepEqual([overview.back, team.back], [undefined, undefined]);
});

test("an unknown context leaves only the default map link", () => {
  const { map, back, next } = open("?stage=unknown&from=unknown");
  assert.equal(map.hash, "#library-workflow");
  assert.equal(new URL(next.href).search, "");
  assert.equal(back, undefined);
});

test("a template keeps the stage in its links and returns only to its exercise", () => {
  const { back, next } = open("?stage=code", { exercise: true });
  assert.equal(back, undefined);
  assert.equal(new URL(next.href).search, "?stage=code");
});

test("the template and its example return to the exact chapter continuation", () => {
  for (const chapter of ["evidence.html", "evidence-02.html"]) {
    const back = {
      href: `file:///course/docs/${chapter}#exercise`,
      dataset: { exerciseBack: "Кейсы и бенчмарки" },
      textContent: "",
    };
    const next = {
      href: "file:///course/templates/case-card-example.html",
      getAttribute: () => "case-card-example.html",
    };
    runBrowser("chapter-return.browser.ts", {
      location: { search: "?part=03" },
      URL,
      URLSearchParams,
      document: {
        querySelector: (selector: string) => (selector === "[data-exercise-next]" ? next : null),
        querySelectorAll: (selector: string) => (selector === "[data-exercise-back]" ? [back] : []),
      },
    });
    assert.equal(back.href, "file:///course/docs/evidence-03.html");
    assert.equal(back.textContent, "Назад к заданию в главе «Кейсы и бенчмарки», часть 3");
    assert.equal(next.href, "file:///course/templates/case-card-example.html?part=03");
  }
});
