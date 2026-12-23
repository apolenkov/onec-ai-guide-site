// Tests of learning-path.browser.ts: one step is shown at a time, the address and links point to it.
import assert from "node:assert/strict";
import test, { type Mock, mock } from "node:test";

import {
  ElementStub,
  eventPlayer,
  type Handler,
  HTMLDetailsElementStub,
  lastAttribute as attribute,
  lastToggle as toggle,
  type Listen,
  runBrowser,
} from "./fixtures.ts";

interface Heading {
  setAttribute: Mock<(name: string, value: string) => void>;
  focus: Mock<(options: unknown) => void>;
  scrollIntoView: Mock<(options: unknown) => void>;
}

interface FakeAnchor {
  readonly fakeRole: "anchor";
  readonly hash: string;
  setAttribute: Mock<(name: string, value: string) => void>;
  removeAttribute: Mock<(name: string) => void>;
}

interface FakeNode {
  readonly fakeRole: string;
  readonly id?: string;
  readonly parentElement: FakeNode | null;
  readonly hidden?: boolean;
  setAttribute?: Mock<(name: string, value: string) => void>;
  removeAttribute?: Mock<(name: string) => void>;
  toggleAttribute: Mock<(name: string, force: boolean) => void>;
  focus?: Mock<(options: unknown) => void>;
  scrollIntoView: Mock<(options: unknown) => void>;
  querySelector: (selector: string) => Heading | undefined;
  closest: (selector: string) => FakeNode | null;
  matches: (selector: string) => boolean;
}

function fakeAnchor(href: string): FakeAnchor {
  return {
    fakeRole: "anchor",
    hash: href,
    setAttribute: mock.fn<(name: string, value: string) => void>(),
    removeAttribute: mock.fn<(name: string) => void>(),
  };
}

function fakeDetails(id: string, parentElement: FakeNode | null = null): FakeNode {
  const toggleAttribute = mock.fn<(name: string, force: boolean) => void>();
  return {
    fakeRole: "details",
    id,
    parentElement,
    get hidden(): boolean {
      return toggle({ toggleAttribute }, "hidden") ?? false;
    },
    toggleAttribute,
    scrollIntoView: mock.fn<(options: unknown) => void>(),
    querySelector: () => undefined,
    closest: () => null,
    matches: () => false,
  };
}

interface Step extends FakeNode {
  readonly id: string;
  readonly hidden: boolean;
  readonly heading: Heading;
}

function fakeStep(id: string): Step {
  const toggleAttribute = mock.fn<(name: string, force: boolean) => void>();
  const heading: Heading = {
    setAttribute: mock.fn<(name: string, value: string) => void>(),
    focus: mock.fn<(options: unknown) => void>(),
    scrollIntoView: mock.fn<(options: unknown) => void>(),
  };
  const node: Step = {
    fakeRole: "section",
    id,
    heading,
    parentElement: null,
    get hidden(): boolean {
      return toggle({ toggleAttribute }, "hidden") ?? false;
    },
    setAttribute: mock.fn<(name: string, value: string) => void>(),
    removeAttribute: mock.fn<(name: string) => void>(),
    toggleAttribute,
    focus: mock.fn<(options: unknown) => void>(),
    scrollIntoView: mock.fn<(options: unknown) => void>(),
    querySelector: (selector) => (selector === "h2" ? heading : undefined),
    closest: (selector) => (selector.includes("[data-step]") ? node : null),
    matches: (selector) => selector === "[data-step]" || selector === "[data-step], h2",
  };
  return node;
}

interface Navigation extends FakeNode {
  querySelectorAll: (selector: string) => FakeAnchor[];
}

function fakeNavigation(links: FakeAnchor[]): Navigation {
  return {
    fakeRole: "nav",
    id: "guide-steps",
    parentElement: null,
    toggleAttribute: mock.fn<(name: string, force: boolean) => void>(),
    scrollIntoView: mock.fn<(options: unknown) => void>(),
    querySelector: () => undefined,
    querySelectorAll: (selector: string) => (selector === 'a[href^="#"]' ? links : []),
    closest: () => null,
    matches: () => false,
  };
}

function nodeTarget(node: FakeNode, parent: FakeNode | null, step: Step) {
  return {
    ...node,
    parentElement: parent,
    closest: (selector: string): FakeNode | null => {
      if (selector === "[data-step]") return step;
      return null;
    },
    matches: () => false,
  };
}

interface Page {
  steps: Step[];
  links: FakeAnchor[];
  navigation: Navigation;
  files: FakeNode;
  nested: FakeNode;
  details: FakeNode[];
  footerNext: Pick<FakeNode, "toggleAttribute">;
  setHash: (next: string) => void;
  event: (type: string, payload?: object) => void;
  visible: () => string[];
}

function fakeDownloads(files: FakeNode): FakeNode {
  const node: FakeNode & { contains: (target: unknown) => boolean } = {
    fakeRole: "html",
    id: "downloads",
    parentElement: null,
    toggleAttribute: mock.fn<(name: string, force: boolean) => void>(),
    scrollIntoView: mock.fn<(options: unknown) => void>(),
    querySelector: () => undefined,
    closest: () => null,
    matches: () => false,
    contains: (target) => target === node || target === files,
  };
  return node;
}

interface PageParts {
  steps: Step[];
  navigation: Navigation;
  files: FakeNode;
  downloads: FakeNode;
  nested: FakeNode;
  footerNext?: Pick<FakeNode, "toggleAttribute">;
}

function idFinder(parts: PageParts): (id: string) => FakeNode | undefined {
  return (id): FakeNode | undefined => {
    if (id === "nested") return parts.nested;
    if (id === "downloads") return parts.downloads;
    if (id === "files") return parts.files;
    if (id === "guide-steps") return parts.navigation;
    return parts.steps.find((step) => step.id === id);
  };
}

function runPage(parts: PageParts, listen: Listen, hash: Mock<(next: string) => void>): void {
  const { steps, navigation } = parts;
  runBrowser("learning-path.browser.ts", {
    document: {
      querySelectorAll: (selector: string) => (selector === "[data-step]" ? steps : []),
      querySelector: (selector: string) => {
        if (selector === ".course-footer a:not([rel])") return parts.footerNext;
        return selector === ".guide-steps" ? navigation : undefined;
      },
      getElementById: idFinder(parts),
      addEventListener: listen,
    },
    window: { addEventListener: listen },
    location: {
      get hash(): string {
        return hash.mock.calls.at(-1)?.arguments[0] ?? "";
      },
    },
    Element: ElementStub,
    HTMLDetailsElement: HTMLDetailsElementStub,
  });
}

function open(hashValue: string): Page {
  const experience = fakeStep("experience");
  const choice = fakeStep("choice");
  const workflow = fakeStep("workflow");
  const steps = [experience, choice, workflow];
  const links = [fakeAnchor("#experience"), fakeAnchor("#choice"), fakeAnchor("#workflow")];
  const navigation = fakeNavigation(links);
  const files = fakeDetails("files");
  const details = [files];
  const downloads = fakeDownloads(files);
  const nested = nodeTarget(fakeDetails("nested"), files, workflow);
  const listen = mock.fn<(type: string, handler: Handler) => void>();
  const hash = mock.fn<(next: string) => void>();
  hash(hashValue);
  const footerNext = { toggleAttribute: mock.fn<(name: string, force: boolean) => void>() };
  runPage({ steps, navigation, files, downloads, nested, footerNext }, listen, hash);
  return {
    footerNext,
    steps,
    links,
    navigation,
    files,
    nested,
    details,
    setHash: (next): void => {
      hash(next);
    },
    event: eventPlayer(listen),
    visible: (): string[] => steps.filter((step) => !step.hidden).map((step) => step.id),
  };
}

test("the step named in the address is shown, marked and focused", () => {
  const page = open("#choice");
  assert.deepEqual(page.visible(), ["choice"]);
  assert.equal(attribute(page.links[1] ?? fakeAnchor(""), "aria-current"), "step");
  assert.equal(attribute(page.links[0] ?? fakeAnchor(""), "aria-current"), undefined);
  const heading = page.steps[1]?.heading;
  assert.ok(heading);
  assert.deepEqual(
    [
      [...(heading.setAttribute.mock.calls.at(-1)?.arguments ?? [])],
      heading.focus.mock.callCount(),
      heading.scrollIntoView.mock.callCount(),
    ],
    [["tabindex", "-1"], 1, 1],
  );
});

test("following a step link switches the step; modified clicks keep the current one", () => {
  const page = open("");
  assert.deepEqual(page.visible(), ["experience"]);
  const link = page.links[2];
  assert.ok(link);
  const target = {
    fakeRole: "html",
    closest: (selector: string) => (selector === 'a[href^="#"]' ? link : null),
  };
  page.event("click", { button: 0, target });
  assert.deepEqual(page.visible(), ["workflow"]);
  assert.equal(attribute(link, "aria-current"), "step");
  page.event("click", { button: 0, metaKey: true, target });
  page.event("click", { button: 1, target });
  assert.deepEqual(page.visible(), ["workflow"]);
});

test("hashchange and pageshow follow the address, and a malformed hash falls back to the first step", () => {
  const page = open("");
  page.setHash("#workflow");
  page.event("hashchange");
  assert.deepEqual(page.visible(), ["workflow"]);
  page.setHash("#missing");
  page.event("pageshow");
  assert.deepEqual(page.visible(), ["experience"]);
  page.setHash("#%E0%A4%A");
  page.event("hashchange");
  assert.deepEqual(page.visible(), ["experience"]);
});

test("a target in downloads keeps the current step and opens the files disclosure", () => {
  const page = open("#workflow");
  page.setHash("#files");
  page.event("hashchange");
  assert.deepEqual(page.visible(), ["workflow"]);
  assert.equal(toggle(page.files, "open"), true);
  assert.equal(page.files.scrollIntoView.mock.callCount(), 1);
});

test("a nested target keeps the current step and opens its details ancestors", () => {
  const page = open("#workflow");
  const nested = page.nested as FakeNode & { scrollIntoView: Mock<(options: unknown) => void> };
  page.setHash("#nested");
  page.event("hashchange");
  assert.deepEqual(page.visible(), ["workflow"]);
  assert.equal(toggle(page.details[0] ?? page.files, "open"), true);
  assert.equal(nested.scrollIntoView.mock.callCount(), 1);
});

test("a target of the step list keeps the visible step", () => {
  const page = open("#choice");
  const navigation = page.navigation as Navigation & {
    scrollIntoView: Mock<(options: unknown) => void>;
  };
  page.setHash("#guide-steps");
  page.event("hashchange");
  assert.deepEqual(page.visible(), ["choice"]);
  assert.equal(navigation.scrollIntoView.mock.callCount(), 1);
});

test("the script returns when the page has no guide steps", () => {
  assert.doesNotThrow(() => {
    runBrowser("learning-path.browser.ts", {
      document: {
        querySelectorAll: () => [],
        querySelector: () => undefined,
        getElementById: () => undefined,
        addEventListener: () => undefined,
      },
      window: { addEventListener: () => undefined },
      location: { hash: "" },
      Element: ElementStub,
      HTMLDetailsElement: HTMLDetailsElementStub,
    });
  });
});

test("with the script the footer does not lead past the later steps", () => {
  assert.equal(toggle(open("#experience").footerNext, "hidden"), true);
});
