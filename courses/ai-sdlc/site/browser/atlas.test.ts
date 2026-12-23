// Tests of atlas.browser.ts: one stage is open at a time, the address names it, the return follows it.
import assert from "node:assert/strict";
import test, { type Mock, mock } from "node:test";

import {
  ElementStub,
  eventPlayer,
  type Handler,
  HTMLDetailsElementStub,
  HTMLElementStub,
  lastToggle,
  type Listen,
  runBrowser,
} from "./fixtures.ts";

interface FakeSummary {
  readonly parentElement: Stage;
  focus: Mock<(options: unknown) => void>;
}

interface Stage {
  readonly fakeRole: "details";
  readonly id: string;
  readonly summary: FakeSummary;
  readonly dataset: { phase?: string };
  current?: string;
  setAttribute: (name: string, value: string) => void;
  removeAttribute: (name: string) => void;
  readonly open: boolean;
  toggleAttribute: Mock<(name: string, force: boolean) => void>;
  querySelector: (selector: string) => FakeSummary | undefined;
  scrollIntoView: Mock<(options: unknown) => void>;
}

function fakeStage(id: string): Stage {
  const summaryFocus = mock.fn<(options: unknown) => void>();
  const toggleAttribute = mock.fn<(name: string, force: boolean) => void>();
  const node: Stage = {
    fakeRole: "details",
    id,
    dataset: id === "code" ? {} : { phase: "Понять задачу" },
    setAttribute(name, value) {
      if (name === "aria-current") node.current = value;
    },
    removeAttribute(name) {
      if (name === "aria-current") delete node.current;
    },
    get summary(): FakeSummary {
      return { parentElement: node, focus: summaryFocus };
    },
    get open(): boolean {
      return (
        toggleAttribute.mock.calls.filter((call) => call.arguments[0] === "open").at(-1)
          ?.arguments[1] ?? false
      );
    },
    toggleAttribute,
    querySelector: (selector) => (selector === "summary" ? node.summary : undefined),
    scrollIntoView: mock.fn<(options: unknown) => void>(),
  };
  return node;
}

interface Page {
  stages: Stage[];
  mapLink: { hash: string };
  stageStep: { replaceChildren: Mock<(text: string) => void> };
  position: { replaceChildren: Mock<(text: string) => void> };
  locator: { toggleAttribute: Mock<(name: string, force: boolean) => void> };
  pushState: Mock<(state: null, title: string, url: string) => void>;
  allButtons: AllButtons;
  setHash: (next: string) => void;
  event: (type: string, payload?: object) => void;
  click: (target: unknown, overrides?: object) => { prevented: boolean };
}

interface AllButtons {
  addEventListener: Mock<(type: string, handler: Handler) => void>;
  toggleAttribute: Mock<(name: string, force: boolean) => void>;
}

function pageParts(stages: Stage[]) {
  const allButtons: AllButtons = {
    addEventListener: mock.fn<(type: string, handler: Handler) => void>(),
    toggleAttribute: mock.fn<(name: string, force: boolean) => void>(),
  };
  const mapLink = { hash: "map" };
  const stageStep = { replaceChildren: mock.fn<(text: string) => void>() };
  const locator = { toggleAttribute: mock.fn<(name: string, force: boolean) => void>() };
  const position = {
    replaceChildren: mock.fn<(text: string) => void>(),
    closest: (selector: string) => (selector === ".reader-locator" ? locator : null),
  };
  const document = {
    querySelectorAll: (selector: string) => {
      if (selector === "details.stage") return stages;
      return [];
    },
    querySelector: (selector: string) => {
      if (selector === "[data-stage-step]") return stageStep;
      if (selector === "[data-stage-all]") return allButtons;
      return selector === "[data-course-map]" ? mapLink : undefined;
    },
    getElementById: (id: string) => (id === "reading-position" ? position : undefined),
  };
  return { mapLink, stageStep, locator, position, allButtons, document };
}

function clickOn(
  event: (type: string, payload?: object) => void,
  target: unknown,
  overrides: object = {},
): { prevented: boolean } {
  const preventDefault = mock.fn<() => void>();
  const payload = {
    target,
    button: 0,
    defaultPrevented: false,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    preventDefault,
    ...overrides,
  };
  event("click", payload);
  return { prevented: preventDefault.mock.callCount() > 0 };
}

interface AtlasRun {
  document: object;
  listen: Listen;
  hash: Mock<(next: string) => void>;
  pushState: Mock<(state: null, title: string, url: string) => void>;
}

function runAtlas({ document, listen, hash, pushState }: AtlasRun): void {
  const location = {
    get hash(): string {
      return hash.mock.calls.at(-1)?.arguments[0] ?? "";
    },
  };
  runBrowser("atlas.browser.ts", {
    document: { ...document, addEventListener: listen },
    window: { addEventListener: listen },
    history: { pushState },
    location,
    URL,
    Element: ElementStub,
    HTMLElement: HTMLElementStub,
    HTMLDetailsElement: HTMLDetailsElementStub,
  });
}

function open(initialHash: string): Page {
  const stages = ["requirements", "design", "code"].map(fakeStage);
  const { mapLink, stageStep, locator, position, allButtons, document } = pageParts(stages);
  const listen = mock.fn<(type: string, handler: Handler) => void>();
  const hash = mock.fn<(next: string) => void>();
  hash(initialHash);
  const pushState = mock.fn((_state: null, _title: string, url: string) => {
    hash(url);
  });
  runAtlas({ document, listen, hash, pushState });
  const event = eventPlayer(listen);
  return {
    stages,
    mapLink,
    stageStep,
    position,
    locator,
    pushState,
    allButtons,
    setHash: (next): void => {
      hash(next);
    },
    event,
    click: (target, overrides = {}) => clickOn(event, target, overrides),
  };
}

function openIds(page: Page): string[] {
  return page.stages.filter((stage) => stage.open).map((stage) => stage.id);
}

function positionText(page: Page): string | undefined {
  return page.position.replaceChildren.mock.calls.at(-1)?.arguments[0];
}

function activeId(page: Page): string | undefined {
  return page.stages.find((stage) => stage.current === "step")?.id;
}

test("starting the course keeps the example in view with requirements open", () => {
  const page = open("");
  assert.deepEqual(openIds(page), ["requirements"]);
  assert.equal(page.stages[0]?.scrollIntoView.mock.callCount(), 0);
  assert.equal(page.mapLink.hash, "stage-requirements");
  assert.equal(page.stageStep.replaceChildren.mock.calls.at(-1)?.arguments[0], "Этап 1 из 3");
});

test("the address opens one stage, marks the stage and shows the reading position", () => {
  const page = open("#design");
  assert.deepEqual(
    [openIds(page), activeId(page), lastToggle(page.locator, "hidden")],
    [["design"], "design", false],
  );
  assert.equal(positionText(page), "Этап 2 из 3 · Понять задачу");
  assert.equal(page.stages[1]?.scrollIntoView.mock.callCount(), 1);
  assert.equal(page.mapLink.hash, "stage-design");
});

test("an unknown address opens the first stage, and #stages closes all with the locator hidden", () => {
  const unknown = open("#missing");
  assert.deepEqual(openIds(unknown), ["requirements"]);
  assert.equal(positionText(unknown), "Этап 1 из 3 · Понять задачу");
  const overview = open("#stages");
  assert.deepEqual([openIds(overview), lastToggle(overview.locator, "hidden")], [[], true]);
  assert.equal(overview.position.replaceChildren.mock.callCount(), 0);
  assert.equal(overview.stageStep.replaceChildren.mock.calls.at(-1)?.arguments[0], "Все этапы");
  const noPhase = open("#code");
  assert.equal(positionText(noPhase), "Этап 3 из 3");
});

test("clicking a summary closes or opens its stage and focuses the opened summary", () => {
  const page = open("#design");
  const design = page.stages[1];
  assert.ok(design);
  const summary = design.summary;
  const closing = page.click({
    fakeRole: "summary",
    closest: (selector: string) => (selector === "details.stage > summary" ? summary : null),
  });
  assert.deepEqual(
    [closing.prevented, openIds(page), positionText(page), design.scrollIntoView.mock.callCount()],
    [true, [], "Этап 2 из 3 · Понять задачу", 1],
  );
  const opening = page.click({
    fakeRole: "summary",
    closest: (selector: string) => (selector === "details.stage > summary" ? summary : null),
  });
  assert.equal(opening.prevented, true);
  assert.deepEqual(
    [openIds(page), summary.focus.mock.callCount(), design.scrollIntoView.mock.callCount()],
    [["design"], 1, 2],
  );
});

test("clicking a link to a stage opens it and ignores modified or non-element clicks", () => {
  const page = open("#design");
  const link = { hash: "#code" };
  const target = {
    fakeRole: "element",
    closest: (selector: string) => (selector === "a[href^='#']" ? link : null),
  };
  const opened = page.click(target);
  assert.deepEqual(
    [opened.prevented, openIds(page), activeId(page), page.pushState.mock.callCount()],
    [true, ["code"], "code", 1],
  );
  const modified = page.click(target, { metaKey: true });
  const nonElement = page.click("text");
  assert.deepEqual(
    [modified.prevented, nonElement.prevented, openIds(page), page.pushState.mock.callCount()],
    [false, false, ["code"], 1],
  );
});

test("a hashchange event opens the stage named in the address", () => {
  const page = open("#design");
  page.setHash("#requirements");
  page.event("hashchange");
  assert.deepEqual(
    [openIds(page), activeId(page), positionText(page)],
    [["requirements"], "requirements", "Этап 1 из 3 · Понять задачу"],
  );
});

function pressAll(page: Page, expand: "open" | "close"): void {
  page.allButtons.addEventListener.mock.calls[0]?.arguments[1]({
    target: { fakeRole: "button", dataset: { expand } },
  });
}

test("the buttons over the list open and close all stages", () => {
  const page = open("#design");
  assert.equal(lastToggle(page.allButtons, "hidden"), false);
  pressAll(page, "open");
  assert.deepEqual(openIds(page), ["requirements", "design", "code"]);
  assert.deepEqual([activeId(page), lastToggle(page.locator, "hidden")], [undefined, true]);
  // With several stages open the browser closes the one whose summary is clicked and keeps the others.
  const summary = page.stages[0]?.summary;
  const clicked = page.click({
    fakeRole: "summary",
    closest: (selector: string) => (selector === "details.stage > summary" ? summary : null),
  });
  assert.equal(clicked.prevented, false);
  pressAll(page, "close");
  assert.deepEqual(openIds(page), []);
});

test("a page without stages is left alone", () => {
  assert.doesNotThrow(() => {
    runBrowser("atlas.browser.ts", {
      document: { querySelectorAll: () => [] },
      Element: ElementStub,
    });
  });
});
