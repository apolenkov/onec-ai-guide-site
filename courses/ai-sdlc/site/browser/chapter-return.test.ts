// Return addresses keep their place under both local files and published pages.
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { runBrowser } from "./fixtures.ts";

function open(search: string, root = "file:///course/") {
  const map = new URL(root + "index.html#library-workflow");
  const back = {
    href: root + "journey.html",
    hidden: true,
    replaceChildren: mock.fn<(label: string) => void>(),
  };
  const next = new URL(root + "docs/measurement.html#time");
  const stageLink = {
    get href() {
      return next.href;
    },
    setAttribute: (_name: string, href: string) => {
      next.href = href;
    },
  };
  runBrowser("chapter-return.browser.ts", {
    location: { search },
    URL,
    URLSearchParams,
    document: {
      querySelector: (selector: string) => (selector === "[data-course-map]" ? map : back),
      querySelectorAll: () => [stageLink],
    },
  });
  return { map, back, next };
}

test("a chapter opened from a stage returns to the map entry or the stage it came from", () => {
  const { map, back, next } = open("?stage=code");
  assert.equal(map.href, "file:///course/index.html#stage-code");
  assert.equal(back.href, "file:///course/journey.html#code");
  assert.equal(back.hidden, false);
  assert.equal(next.href, "file:///course/docs/measurement.html?stage=code#time");
});

test("a chapter opened from practice returns to its step and keeps it in related links", () => {
  const { map, back, next } = open("?from=workflow", "https://example.test/site/");
  assert.equal(map.href, "https://example.test/site/index.html#practice-workflow");
  assert.equal(back.href, "https://example.test/site/practice.html#workflow");
  assert.equal(back.hidden, false);
  assert.equal(next.search, "?from=workflow");
});

test("overview and team links return to their section of the map", () => {
  const overview = open("?from=overview");
  const team = open("?stage=missing&from=team");
  assert.equal(overview.map.hash, "#sources");
  assert.equal(team.map.hash, "#team");
  assert.equal(team.next.search, "?from=team");
  assert.ok(overview.back.hidden && team.back.hidden);
});

test("an unknown context leaves only the default map link", () => {
  const { map, back, next } = open("?stage=unknown&from=unknown");
  assert.equal(map.hash, "#library-workflow");
  assert.equal(next.search, "");
  assert.equal(back.hidden, true);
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
