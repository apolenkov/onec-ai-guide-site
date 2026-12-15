// Tests of deck.ts and of the page script deck.browser.ts: the script runs in a vm on a fake page.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type Mock, mock } from "node:test";
import vm from "node:vm";

import { toBrowserJs } from "../lib/browser.ts";
import { DECK_SOURCE, writeDeckScript } from "./deck.ts";

function inFolder(run: (folder: string) => void): void {
  const folder = mkdtempSync(join(tmpdir(), "deck-script-"));
  try {
    run(folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test("deck.js is the page script of a source with the types stripped", () => {
  inFolder((folder) => {
    const source = join(folder, "page.browser.ts");
    writeFileSync(
      source,
      "const n: number = 1;\naddEventListener('click', (e: MouseEvent) => console.log(n, e));\n",
    );
    writeDeckScript(folder, source);
    const js = readFileSync(join(folder, "deck.js"), "utf8");
    assert.doesNotMatch(js, /: number|: MouseEvent/);
    assert.match(js, /addEventListener\('click', \(e\) => console\.log\(n, e\)\)/);
    assert.doesNotMatch(js, /\b(import|export)\b/);
  });
});

test("the pager of the decks is written as it is transpiled, without a module wrapper", () => {
  inFolder((folder) => {
    writeDeckScript(folder);
    const js = readFileSync(join(folder, "deck.js"), "utf8");
    assert.equal(js, toBrowserJs(readFileSync(DECK_SOURCE, "utf8")));
    assert.doesNotMatch(js, /\b(import|export)\b/);
    assert.match(js, /getElementById\("stage"\)/);
  });
});

interface Span {
  classList: { add: Mock<(name: string) => void> };
  replaceChildren: Mock<(text: string) => void>;
}

/** Runs deck.js in a fresh context that has the globals of a page: `page` holds the fake ones. */
function runPage(js: string, page: Record<string, unknown>): void {
  vm.runInNewContext(js, { innerWidth: 1600, innerHeight: 900, parseInt, Math, ...page });
}

/** Runs deck.js on a page of `count` slides, each with a footer; returns the spans added to the footers. */
function footerSpans(js: string, count: number, numbered: boolean): Span[] {
  const appendChild = mock.fn((span: Span): Span => span);
  const slide = {
    classList: { toggle: (): void => undefined },
    toggleAttribute: (): void => undefined,
    querySelector: () => ({ appendChild }),
  };
  const stage = {
    style: { setProperty: (): void => undefined },
    hasAttribute: (name: string): boolean => numbered && name === "data-page-numbers",
    querySelectorAll: () => Array.from({ length: count }, () => slide),
    addEventListener: (): void => undefined,
  };
  runPage(js, {
    document: {
      getElementById: () => stage,
      createElement: (): Span => ({ classList: { add: mock.fn() }, replaceChildren: mock.fn() }),
    },
    history: { replaceState: (): void => undefined },
    location: { hash: "" },
    addEventListener: (): void => undefined,
  });
  return appendChild.mock.calls.map((call) => call.arguments[0]);
}

test('the footers get "N из M" only when the stage has data-page-numbers', () => {
  const js = toBrowserJs(readFileSync(DECK_SOURCE, "utf8"));
  assert.deepEqual(
    footerSpans(js, 3, true).map((span) => [
      span.classList.add.mock.calls.map((call) => call.arguments[0]).join(" "),
      span.replaceChildren.mock.calls.at(-1)?.arguments[0],
    ]),
    [
      ["pg", "1 из 3"],
      ["pg", "2 из 3"],
      ["pg", "3 из 3"],
    ],
  );
  assert.deepEqual(footerSpans(js, 3, false), []);
});

interface PagerEvent {
  key?: string;
  code?: string;
  shiftKey?: boolean;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  target?: FakeElement;
}

/** An event as the handlers get it: `prevented` tells whether one of them called preventDefault. */
interface PlayedEvent extends PagerEvent {
  readonly prevented: boolean;
  preventDefault: () => void;
}

type Handler = (event: PlayedEvent) => void;
type Listen = Mock<(type: string, handler: Handler) => void>;
type ReplaceState = (state: null, title: string, url: string) => void;

const FAKE_ELEMENT = Symbol("fake element");

/** An element that is, or sits inside, a link: what the page script asks `closest("a")`. */
interface FakeElement {
  readonly [FAKE_ELEMENT]: true;
  closest: (selector: string) => object | null;
}

function fakeElement(inLink: boolean): FakeElement {
  return {
    [FAKE_ELEMENT]: true,
    closest: (selector) => (inLink && selector === "a" ? {} : null),
  };
}

/** Stands for `Element` on the page: what the page script tests for with `instanceof Element`. */
const ElementStub = {
  [Symbol.hasInstance]: (value: unknown): boolean =>
    typeof value === "object" && value !== null && FAKE_ELEMENT in value,
};

interface FakeSlide {
  toggleAttribute: Mock<(name: string, force: boolean) => void>;
  classList: {
    toggle: Mock<(name: string, force: boolean) => void>;
    contains: (name: string) => boolean;
  };
  querySelector: () => null;
}

function fakeSlide(): FakeSlide {
  const toggle = mock.fn<(name: string, force: boolean) => void>();
  return {
    toggleAttribute: mock.fn<(name: string, force: boolean) => void>(),
    classList: { toggle, contains: () => toggle.mock.calls.at(-1)?.arguments[1] ?? false },
    querySelector: () => null,
  };
}

/** A slide is inert when its last `toggleAttribute("inert", force)` said so. */
function isInert(slide: FakeSlide): boolean {
  return slide.toggleAttribute.mock.calls.at(-1)?.arguments[1] ?? false;
}

/** A slide is on when its last `classList.toggle("on", force)` said so. */
function isOn(slide: FakeSlide): boolean {
  return slide.classList.contains("on");
}

/** Plays an event of `type` to the handlers that the page registered with `listen`. */
function playEvent(listen: Listen, type: string, event: PagerEvent): PlayedEvent {
  const preventDefault = mock.fn((): void => undefined);
  const played: PlayedEvent = {
    ...event,
    preventDefault,
    get prevented(): boolean {
      return preventDefault.mock.callCount() > 0;
    },
  };
  listen.mock.calls
    .filter((call) => call.arguments[0] === type)
    .forEach((call) => {
      call.arguments[1](played);
    });
  return played;
}

/** The stage of the page: the slides in it and the registry of its handlers. */
function fakeStage(slides: FakeSlide[], listen: Listen) {
  return {
    style: { setProperty: (): void => undefined },
    hasAttribute: (): boolean => false,
    querySelectorAll: () => slides,
    addEventListener: listen,
  };
}

/** The document of the page; `entered` and `left` count the calls of the full screen. */
function fakeDocument(stage: object) {
  const requestFullscreen = mock.fn((): Promise<void> => Promise.resolve());
  const exitFullscreen = mock.fn((): Promise<void> => Promise.resolve());
  return {
    entered: (): number => requestFullscreen.mock.callCount(),
    left: (): number => exitFullscreen.mock.callCount(),
    page: {
      getElementById: () => stage,
      documentElement: { requestFullscreen },
      exitFullscreen,
      get fullscreenElement(): object | null {
        return requestFullscreen.mock.callCount() > exitFullscreen.mock.callCount() ? {} : null;
      },
    },
  };
}

/** The address of the page is what its last replaceState wrote, `hash` before the first one. */
function fakeLocation(
  replaceState: Mock<(state: null, title: string, url: string) => void>,
  hash: string,
) {
  return {
    get hash(): string {
      return replaceState.mock.calls.at(-1)?.arguments[2] ?? hash;
    },
  };
}

/** deck.js running on a page of `count` slides opened at `hash`; `key`, `click` and `hashchange` play the events of the browser. */
function openDeck(count: number, hash: string) {
  const slides = Array.from({ length: count }, fakeSlide);
  const listen = mock.fn<(type: string, handler: Handler) => void>();
  const replaceState = mock.fn<ReplaceState>();
  const { entered, left, page } = fakeDocument(fakeStage(slides, listen));
  runPage(toBrowserJs(readFileSync(DECK_SOURCE, "utf8")), {
    document: page,
    history: { replaceState },
    location: fakeLocation(replaceState, hash),
    Element: ElementStub,
    addEventListener: listen,
  });
  return {
    shown: (): number[] => slides.flatMap((slide, index) => (isOn(slide) ? [index + 1] : [])),
    inert: (): number[] => slides.flatMap((slide, index) => (isInert(slide) ? [index + 1] : [])),
    address: (): string => fakeLocation(replaceState, hash).hash,
    fullscreen: (): number[] => [entered(), left()],
    key: (key: string, event: PagerEvent = {}) =>
      playEvent(listen, "keydown", { key, code: "", target: fakeElement(false), ...event }),
    click: (event: PagerEvent = {}) =>
      playEvent(listen, "click", { target: fakeElement(false), ...event }),
    hashchange: (next: string): void => {
      replaceState(null, "", next);
      playEvent(listen, "hashchange", {});
    },
  };
}

test("the arrows page the slides; only the current one is on and reachable, the address names it", () => {
  const deck = openDeck(3, "");
  assert.deepEqual([deck.shown(), deck.inert(), deck.address()], [[1], [2, 3], "#1"]);
  assert.equal(deck.key("ArrowRight").prevented, true);
  assert.deepEqual([deck.shown(), deck.inert(), deck.address()], [[2], [1, 3], "#2"]);
  deck.key("End");
  assert.deepEqual([deck.shown(), deck.address()], [[3], "#3"]);
  deck.key("ArrowRight");
  assert.equal(deck.address(), "#3");
  deck.key("Home");
  deck.key("ArrowLeft");
  assert.deepEqual([deck.shown(), deck.address()], [[1], "#1"]);
  deck.key("ArrowRight", { ctrlKey: true });
  assert.deepEqual(deck.shown(), [1]);
});

test("every key of the pager pages from the current slide; only paging keys are prevented", () => {
  const keys: [string, number, boolean][] = [
    ["ArrowRight", 4, true],
    ["ArrowDown", 4, true],
    ["PageDown", 4, true],
    [" ", 4, true],
    ["Enter", 4, true],
    ["ArrowLeft", 2, true],
    ["ArrowUp", 2, true],
    ["PageUp", 2, true],
    ["Backspace", 2, true],
    ["Home", 1, false],
    ["End", 5, false],
    ["Tab", 3, false],
    ["constructor", 3, false],
    ["toString", 3, false],
  ];
  keys.forEach(([key, slide, prevented]) => {
    const deck = openDeck(5, "#3");
    assert.equal(deck.key(key).prevented, prevented, key);
    assert.deepEqual([deck.shown(), deck.address()], [[slide], `#${String(slide)}`], key);
  });
});

test("Meta, Ctrl and Alt leave every key to the browser", () => {
  ["metaKey", "ctrlKey", "altKey"].forEach((modifier) => {
    const deck = openDeck(5, "#3");
    ["ArrowRight", "ArrowLeft", "Home", "End", "Enter", " "].forEach((key) => {
      assert.equal(deck.key(key, { [modifier]: true }).prevented, false, `${modifier} ${key}`);
    });
    assert.deepEqual([deck.shown(), deck.address(), deck.fullscreen()], [[3], "#3", [0, 0]]);
    deck.key("f", { code: "KeyF", [modifier]: true });
    assert.deepEqual(deck.fullscreen(), [0, 0], modifier);
  });
});

test("the key F, found by its code, enters the full screen and the next press leaves it", () => {
  const deck = openDeck(3, "#2");
  assert.equal(deck.key("f", { code: "KeyF" }).prevented, false);
  assert.deepEqual([deck.fullscreen(), deck.shown()], [[1, 0], [2]]);
  deck.key("a", { code: "KeyF" });
  assert.deepEqual(deck.fullscreen(), [1, 1]);
  deck.key("f", { code: "KeyG" });
  assert.deepEqual(deck.fullscreen(), [1, 1]);
});

test("a click pages forward, with Shift back", () => {
  const deck = openDeck(3, "#2");
  assert.deepEqual(deck.shown(), [2]);
  deck.click();
  assert.deepEqual(deck.shown(), [3]);
  deck.click({ shiftKey: true });
  assert.deepEqual(deck.shown(), [2]);
});

test("a link in a slide keeps its own click and Enter", () => {
  const deck = openDeck(3, "");
  const inLink = fakeElement(true);
  assert.equal(deck.key("Enter", { target: inLink }).prevented, false);
  deck.click({ target: inLink });
  assert.deepEqual(deck.shown(), [1]);
  assert.equal(deck.key("Enter").prevented, true);
  assert.deepEqual(deck.shown(), [2]);
});

test("a change of the address in the browser pages the deck", () => {
  const deck = openDeck(3, "#1");
  deck.hashchange("#3");
  assert.deepEqual([deck.shown(), deck.inert()], [[3], [1, 2]]);
  deck.hashchange("#9");
  assert.deepEqual(deck.shown(), [3]);
  deck.hashchange("");
  assert.deepEqual(deck.shown(), [1]);
});
