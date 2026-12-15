// Tests of atlas.browser.ts: one stage is open at a time, the address names it, links carry the stage.
import assert from "node:assert/strict";
import test, { type Mock, mock } from "node:test";

import {
  ElementStub,
  eventPlayer,
  type Handler,
  HTMLDetailsElementStub,
  lastAttribute,
  lastToggle,
  type Listen,
  runBrowser,
} from "./fixtures.ts";

interface FakeSummary {
  readonly parentElement: Stage;
  focus: Mock<(options: unknown) => void>;
}

interface RefLink {
  readonly href: string;
  getAttribute: (name: string) => string | null;
  setAttribute: Mock<(name: string, value: string) => void>;
}

interface Stage {
  readonly fakeRole: "details";
  readonly id: string;
  readonly summary: FakeSummary;
  readonly references: RefLink[];
  readonly open: boolean;
  toggleAttribute: Mock<(name: string, force: boolean) => void>;
  querySelector: (selector: string) => FakeSummary | undefined;
  querySelectorAll: (selector: string) => RefLink[];
  scrollIntoView: Mock<(options: unknown) => void>;
}

interface Phase {
  querySelector: (selector: string) => { textContent: string } | undefined;
}

interface NavLink {
  readonly href: string;
  readonly hash: string;
  readonly phase: Phase | undefined;
  setAttribute: Mock<(name: string, value: string) => void>;
  removeAttribute: Mock<(name: string) => void>;
  changes: Mock<(name: string, value: string | null) => void>;
  closest: (selector: string) => Phase | null;
}

function fakeRefLink(href: string): RefLink {
  return {
    href: new URL(href, "https://site.test/journey.html").href,
    getAttribute: (name) => (name === "href" ? href : null),
    setAttribute: mock.fn<(name: string, value: string) => void>(),
  };
}

function fakeStage(id: string, references: RefLink[]): Stage {
  const summaryFocus = mock.fn<(options: unknown) => void>();
  const toggleAttribute = mock.fn<(name: string, force: boolean) => void>();
  const node: Stage = {
    fakeRole: "details",
    id,
    get summary(): FakeSummary {
      return { parentElement: node, focus: summaryFocus };
    },
    references,
    get open(): boolean {
      return (
        toggleAttribute.mock.calls.filter((call) => call.arguments[0] === "open").at(-1)
          ?.arguments[1] ?? false
      );
    },
    toggleAttribute,
    querySelector: (selector) => (selector === "summary" ? node.summary : undefined),
    querySelectorAll: (selector) => (selector === ".stage-references a[href]" ? references : []),
    scrollIntoView: mock.fn<(options: unknown) => void>(),
  };
  return node;
}

function fakePhase(title: string): Phase {
  return {
    querySelector: (selector) => (selector === "h3" ? { textContent: title } : undefined),
  };
}

function fakeNavLink(id: string, phase: Phase | undefined): NavLink {
  const changes = mock.fn<(name: string, value: string | null) => void>();
  return {
    href: `#${id}`,
    hash: `#${id}`,
    phase,
    changes,
    setAttribute: mock.fn((name: string, value: string) => {
      changes(name, value);
    }),
    removeAttribute: mock.fn((name: string) => {
      changes(name, null);
    }),
    closest: (selector) => (selector === ".phase-group" ? (phase ?? null) : null),
  };
}

function ariaCurrent(link: NavLink): string | null | undefined {
  return link.changes.mock.calls.filter((call) => call.arguments[0] === "aria-current").at(-1)
    ?.arguments[1];
}

interface Page {
  stages: Stage[];
  navLinks: NavLink[];
  position: { replaceChildren: Mock<(text: string) => void> };
  locator: { toggleAttribute: Mock<(name: string, force: boolean) => void> };
  pushState: Mock<(state: null, title: string, url: string) => void>;
  setHash: (next: string) => void;
  event: (type: string, payload?: object) => void;
  click: (target: unknown, overrides?: object) => { prevented: boolean };
}

function pageParts(stages: Stage[], navLinks: NavLink[]) {
  const locator = { toggleAttribute: mock.fn<(name: string, force: boolean) => void>() };
  const position = {
    replaceChildren: mock.fn<(text: string) => void>(),
    closest: (selector: string) => (selector === ".reader-locator" ? locator : null),
  };
  const active = (): NavLink | undefined => navLinks.find((link) => ariaCurrent(link) === "step");
  const document = {
    querySelectorAll: (selector: string) => {
      if (selector === "details.stage") return stages;
      if (selector === ".stage-nav a[href^='#']") return navLinks;
      return [];
    },
    querySelector: (selector: string) =>
      selector === ".stage-nav [aria-current='step']" ? active() : undefined,
    getElementById: (id: string) => (id === "reading-position" ? position : undefined),
  };
  return { locator, position, document };
}

function stageSet(): { stages: Stage[]; navLinks: NavLink[] } {
  const phases = [fakePhase("Понять задачу"), fakePhase("Понять задачу"), undefined];
  const ids = ["requirements", "design", "code"];
  const references = [
    [fakeRefLink("docs/tools.html"), fakeRefLink("https://external.test/a")],
    [fakeRefLink("templates/task.html")],
    [fakeRefLink("templates/task.html")],
  ];
  const stages = ids.map((id, index) => fakeStage(id, references[index] ?? []));
  const navLinks = ids.map((id, index) => fakeNavLink(id, phases[index]));
  return { stages, navLinks };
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
    HTMLDetailsElement: HTMLDetailsElementStub,
  });
}

function open(initialHash: string): Page {
  const { stages, navLinks } = stageSet();
  const { locator, position, document } = pageParts(stages, navLinks);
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
    navLinks,
    position,
    locator,
    pushState,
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
  return page.navLinks.find((link) => ariaCurrent(link) === "step")?.hash.slice(1);
}

test("the address opens one stage, marks its link and shows the reading position", () => {
  const page = open("#design");
  assert.deepEqual(
    [openIds(page), activeId(page), lastToggle(page.locator, "hidden")],
    [["design"], "design", false],
  );
  assert.equal(positionText(page), "Этап 2 из 3 · Понять задачу");
  assert.equal(page.stages[1]?.scrollIntoView.mock.callCount(), 1);
});

test("an unknown address opens the first stage, and #stages closes all with the locator hidden", () => {
  const unknown = open("#missing");
  assert.deepEqual(openIds(unknown), ["requirements"]);
  assert.equal(positionText(unknown), "Этап 1 из 3 · Понять задачу");
  const overview = open("#stages");
  assert.deepEqual([openIds(overview), lastToggle(overview.locator, "hidden")], [[], true]);
  assert.equal(overview.position.replaceChildren.mock.callCount(), 0);
  const noPhase = open("#code");
  assert.equal(positionText(noPhase), "Этап 3 из 3");
});

test("carrying the stage adds it to chapter and template links only", () => {
  const page = open("#design");
  const references = page.stages[1]?.references ?? [];
  assert.equal(
    lastAttribute(references[0] ?? fakeRefLink("templates/task.html"), "href"),
    "https://site.test/templates/task.html?stage=design",
  );
  const firstStage = page.stages[0]?.references ?? [];
  assert.equal(
    lastAttribute(firstStage[0] ?? fakeRefLink("docs/tools.html"), "href"),
    "https://site.test/docs/tools.html?stage=requirements",
  );
  assert.equal(
    lastAttribute(firstStage[1] ?? fakeRefLink("https://external.test/a"), "href"),
    undefined,
  );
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
  const link = page.navLinks[2];
  assert.ok(link);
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

test("a page without stages is left alone", () => {
  assert.doesNotThrow(() => {
    runBrowser("atlas.browser.ts", {
      document: { querySelectorAll: () => [] },
      Element: ElementStub,
    });
  });
});
