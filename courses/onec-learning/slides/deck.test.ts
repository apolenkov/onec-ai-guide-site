// Tests of the learning deck scripts notes.browser.ts and deck.browser.ts: the notes and sources
// load first, then the page script runs in a vm on a fake page.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test, { type Mock, mock } from "node:test";
import vm from "node:vm";

import { toBrowserJs } from "../../../tools/lib/browser.ts";

const SLIDES = import.meta.dirname;
const NOTES_JS = toBrowserJs(readFileSync(join(SLIDES, "notes.browser.ts"), "utf8"));
const DECK_JS = toBrowserJs(readFileSync(join(SLIDES, "deck.browser.ts"), "utf8"));

interface KeyEvent {
  key?: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
}

interface PlayedEvent extends KeyEvent {
  preventDefault: Mock<() => void>;
}

type Handler = (event: PlayedEvent) => void;
type ClickHandler = () => void;
type Listen = Mock<(type: string, handler: Handler) => void>;

interface ElementOptions {
  id?: string;
  role?: string;
  width?: number;
  height?: number;
  slides?: FakeElement[];
}

interface FakeElement {
  tag: string;
  readonly id: string;
  fakeRole: string;
  clientWidth: number;
  clientHeight: number;
  append: Mock<(...nodes: unknown[]) => void>;
  prepend: Mock<(...nodes: unknown[]) => void>;
  replaceChildren: Mock<(...nodes: unknown[]) => void>;
  setAttribute: Mock<(name: string, value: string) => void>;
  addEventListener: Mock<(type: string, handler: ClickHandler) => void>;
  toggleAttribute: Mock<(name: string, force: boolean) => void>;
  classList: { toggle: Mock<(name: string, force: boolean) => void> };
  style: { setProperty: Mock<(name: string, value: string) => void> };
  showModal: Mock<() => void>;
  close: Mock<() => void>;
  querySelectorAll: Mock<(selector: string) => FakeElement[]>;
  readonly open: boolean;
}

function fakeRoleOf(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || !("fakeRole" in value)) return undefined;
  return typeof value.fakeRole === "string" ? value.fakeRole : undefined;
}

function isFakeElement(value: unknown): value is FakeElement {
  return fakeRoleOf(value) !== undefined;
}

function hasRole(value: unknown, role?: string): boolean {
  const actual = fakeRoleOf(value);
  return actual !== undefined && (role === undefined || actual === role);
}

const HTMLElementStub = {
  name: "HTMLElement",
  [Symbol.hasInstance]: (value: unknown): boolean => hasRole(value),
};

const HTMLButtonElementStub = {
  name: "HTMLButtonElement",
  [Symbol.hasInstance]: (value: unknown): boolean => hasRole(value, "button"),
};

const HTMLOutputElementStub = {
  name: "HTMLOutputElement",
  [Symbol.hasInstance]: (value: unknown): boolean => hasRole(value, "output"),
};

const HTMLDialogElementStub = {
  name: "HTMLDialogElement",
  [Symbol.hasInstance]: (value: unknown): boolean => hasRole(value, "dialog"),
};

function resizeObserver(callback: () => void): { observe: (element: unknown) => void } {
  return {
    observe: (): void => {
      callback();
    },
  };
}

function fakeElement(tag: string, options: ElementOptions = {}): FakeElement {
  const showModal = mock.fn<() => void>();
  const close = mock.fn<() => void>();
  const setAttribute = mock.fn<(name: string, value: string) => void>();
  const slides = options.slides ?? [];
  return {
    tag,
    get id(): string {
      const id = setAttribute.mock.calls.filter((call) => call.arguments[0] === "id").at(-1);
      return id?.arguments[1] ?? options.id ?? "";
    },
    fakeRole: options.role ?? "html",
    clientWidth: options.width ?? 0,
    clientHeight: options.height ?? 0,
    append: mock.fn<(...nodes: unknown[]) => void>(),
    prepend: mock.fn<(...nodes: unknown[]) => void>(),
    replaceChildren: mock.fn<(...nodes: unknown[]) => void>(),
    setAttribute,
    addEventListener: mock.fn<(type: string, handler: ClickHandler) => void>(),
    toggleAttribute: mock.fn<(name: string, force: boolean) => void>(),
    classList: { toggle: mock.fn<(name: string, force: boolean) => void>() },
    style: { setProperty: mock.fn<(name: string, value: string) => void>() },
    showModal,
    close,
    querySelectorAll: mock.fn<(selector: string) => FakeElement[]>(() => slides),
    get open(): boolean {
      return showModal.mock.callCount() > close.mock.callCount();
    },
  };
}

function contentOf(element: FakeElement): unknown[] {
  const replaced = element.replaceChildren.mock.calls.at(-1)?.arguments;
  if (replaced) return [...replaced];
  return element.append.mock.calls.flatMap((call) => call.arguments);
}

function textOf(node: unknown): string {
  if (typeof node === "string") return node;
  if (!isFakeElement(node)) return "";
  return contentOf(node).map(textOf).join("");
}

function elementAt(nodes: readonly unknown[], index: number): FakeElement {
  const node = nodes[index];
  if (!isFakeElement(node)) throw new Error(`no element at ${String(index)}`);
  return node;
}

function partOf(element: FakeElement, method: "append" | "prepend"): unknown[] {
  return element[method].mock.calls.flatMap((call) => call.arguments);
}

function slidePart(slide: FakeElement, method: "append" | "prepend"): FakeElement {
  return elementAt(partOf(slide, method), 0);
}

function attribute(element: FakeElement, name: string): string | undefined {
  return element.setAttribute.mock.calls.filter((call) => call.arguments[0] === name).at(-1)
    ?.arguments[1];
}

function isActive(slide: FakeElement): boolean {
  const toggle = slide.classList.toggle.mock.calls
    .filter((call) => call.arguments[0] === "active")
    .at(-1);
  return toggle?.arguments[1] ?? false;
}

function isDisabled(button: FakeElement): boolean {
  const toggle = button.toggleAttribute.mock.calls
    .filter((call) => call.arguments[0] === "disabled")
    .at(-1);
  return toggle?.arguments[1] ?? false;
}

function click(element: FakeElement): void {
  element.addEventListener.mock.calls
    .filter((call) => call.arguments[0] === "click")
    .forEach((call) => {
      call.arguments[1]();
    });
}

function playEvent(listen: Listen, type: string, event: KeyEvent = {}): PlayedEvent {
  const played: PlayedEvent = { ...event, preventDefault: mock.fn<() => void>() };
  const handlers = listen.mock.calls
    .filter((call) => call.arguments[0] === type)
    .map((call) => call.arguments[1]);
  handlers.forEach((handler) => {
    handler(played);
  });
  return played;
}

function wasPrevented(event: PlayedEvent): boolean {
  return event.preventDefault.mock.callCount() > 0;
}

interface FakePage {
  slides: FakeElement[];
  stage: FakeElement;
  prev: FakeElement;
  next: FakeElement;
  counter: FakeElement;
  notes: FakeElement;
  noteText: FakeElement;
  notesButton: FakeElement;
  closeNotes: FakeElement;
  elements: Record<string, FakeElement>;
  listen: Listen;
  assigned: Mock<(url: string) => void>;
  narrow?: boolean;
  hash: string;
}

function fakeSlides(count: number): FakeElement[] {
  return Array.from({ length: count }, (_, index) =>
    fakeElement("section", { id: `s${String(index + 1)}` }),
  );
}

function fakePage(count: number, hash: string): FakePage {
  const slides = fakeSlides(count);
  const stage = fakeElement("main", { id: "stage", width: 1280, height: 360, slides });
  const listen = mock.fn<(type: string, handler: Handler) => void>();
  const assigned = mock.fn<(url: string) => void>();
  const prev = fakeElement("button", { id: "prev", role: "button" });
  const next = fakeElement("button", { id: "next", role: "button" });
  const counter = fakeElement("output", { id: "counter", role: "output" });
  const notes = fakeElement("dialog", { id: "notes", role: "dialog" });
  const noteText = fakeElement("div", { id: "noteText" });
  const notesButton = fakeElement("button", { id: "notesButton", role: "button" });
  const closeNotes = fakeElement("button", { id: "closeNotes", role: "button" });
  const elements = { stage, prev, next, counter, notes, noteText, notesButton, closeNotes };
  return {
    slides,
    stage,
    prev,
    next,
    counter,
    notes,
    noteText,
    notesButton,
    closeNotes,
    elements,
    listen,
    assigned,
    hash,
  };
}

function fakeLocation(
  assigned: Mock<(url: string) => void>,
  listen: Listen,
  initialHash: string,
): { readonly hash: string; assign: (url: string) => void } {
  return {
    get hash(): string {
      return assigned.mock.calls.at(-1)?.arguments[0] ?? initialHash;
    },
    assign: (url: string): void => {
      assigned(url);
      playEvent(listen, "hashchange", {});
    },
  };
}

function pageContext(page: FakePage): Record<string, unknown> {
  const { elements, listen, assigned, hash } = page;
  return {
    document: {
      getElementById: (id: string): FakeElement | undefined => elements[id],
      createElement: (tag: string): FakeElement => fakeElement(tag),
    },
    window: { addEventListener: listen, matchMedia: () => ({ matches: page.narrow ?? false }) },
    location: fakeLocation(assigned, listen, hash),
    ResizeObserver: resizeObserver,
    HTMLElement: HTMLElementStub,
    HTMLButtonElement: HTMLButtonElementStub,
    HTMLOutputElement: HTMLOutputElementStub,
    HTMLDialogElement: HTMLDialogElementStub,
    Math,
    String,
    Array,
  };
}

function loadDeck(page: FakePage, notesJs: string = NOTES_JS): void {
  const context = vm.createContext(pageContext(page));
  vm.runInContext(notesJs, context);
  vm.runInContext(DECK_JS, context);
}

interface Deck extends FakePage {
  shown: () => number[];
  address: () => string;
  key: (key: string, event?: KeyEvent) => PlayedEvent;
  hashchange: (next: string) => void;
  assignedUrls: () => string[];
}

function deckView(page: FakePage): Deck {
  const { slides, listen, assigned, hash } = page;
  const hashchange = (next: string): void => {
    assigned(next);
    playEvent(listen, "hashchange", {});
  };
  return {
    ...page,
    shown: (): number[] => slides.flatMap((slide, index) => (isActive(slide) ? [index + 1] : [])),
    address: (): string => assigned.mock.calls.at(-1)?.arguments[0] ?? hash,
    key: (key: string, event: KeyEvent = {}): PlayedEvent =>
      playEvent(listen, "keydown", { ...event, key }),
    hashchange,
    assignedUrls: (): string[] => assigned.mock.calls.map((call) => call.arguments[0]),
  };
}

function openDeck(count: number, hash: string): Deck {
  const page = fakePage(count, hash);
  loadDeck(page);
  return deckView(page);
}

test("notes.js keeps a source and note for every slide and rejects unknown references", () => {
  const context = vm.createContext({});
  vm.runInContext(NOTES_JS, context);
  assert.equal(String(vm.runInContext("slideNotes.length", context)), "12");
  assert.equal(String(vm.runInContext("Object.keys(sources).length", context)), "13");
  assert.doesNotThrow(() => vm.runInContext('validateNoteRefs(["platform"])', context));
  assert.throws(
    () => vm.runInContext('validateNoteRefs(["missing"])', context),
    /notes\.js: unknown source missing/,
  );
});

test("every slide gets its chapter header and folio", () => {
  const deck = openDeck(12, "#s1");
  const chapters = [
    "Как устроена 1С",
    "Как устроена 1С",
    "Как устроена 1С",
    "Как устроена 1С",
    "Как устроена 1С",
    "ИИ в разработке 1С",
    "ИИ в разработке 1С",
    "ИИ в разработке 1С",
    "ИИ в разработке 1С",
    "ИИ в разработке 1С",
    "ИИ в разработке 1С",
    "1С и ИИ с нуля",
  ];
  deck.slides.forEach((slide, index) => {
    const header = slidePart(slide, "prepend");
    assert.equal(attribute(header, "class"), "running");
    const [chapter, folio] = contentOf(header);
    assert.equal(textOf(chapter), chapters[index]);
    assert.equal(textOf(folio), `${String(index + 1).padStart(2, "0")} / 12`);
  });
});

test("every slide gets a print footer with links to its sources", () => {
  const deck = openDeck(12, "#s1");
  deck.slides.forEach((slide, index) => {
    const footer = slidePart(slide, "append");
    assert.equal(attribute(footer, "class"), "print-sources");
    const content = contentOf(footer);
    assert.equal(content[0], "Источники", `slide ${String(index + 1)}`);
    const links = content.slice(1).filter(isFakeElement);
    assert.ok(links.length > 0, `sources of slide ${String(index + 1)}`);
    links.forEach((link) => {
      assert.equal(attribute(link, "target"), "_blank");
      assert.equal(attribute(link, "rel"), "noopener noreferrer");
      assert.match(attribute(link, "href") ?? "", /^https:\/\//);
      assert.notEqual(textOf(link), "");
    });
  });
});

test("the print footer puts the titles and urls of the slide references in order", () => {
  const deck = openDeck(12, "#s1");
  const first = contentOf(slidePart(elementAt(deck.slides, 0), "append")).slice(1);
  const firstLinks = first.filter(isFakeElement);
  assert.deepEqual(firstLinks.map(textOf), ["Платформа 1С", "Регистр накопления"]);
  assert.deepEqual(
    firstLinks.map((link) => attribute(link, "href")),
    ["https://v8.1c.ru/platforma/", "https://v8.1c.ru/platforma/registr-nakopleniya/"],
  );
  const fourth = contentOf(slidePart(elementAt(deck.slides, 3), "append")).slice(1);
  const fourthLinks = fourth.filter(isFakeElement);
  assert.deepEqual(fourthLinks.map(textOf), [
    "Описание документа",
    "Модуль, строки 69–104",
    "Среда 1С:EDT",
  ]);
  assert.match(attribute(elementAt(fourthLinks, 0), "href") ?? "", /РасходТовара\.mdo$/);
});

test("the notes button opens the dialog for the current slide with its sources", () => {
  const deck = openDeck(12, "#s2");
  assert.equal(deck.notes.open, false);
  click(deck.notesButton);
  assert.equal(deck.notes.open, true);
  assert.equal(attribute(deck.notes, "aria-labelledby"), "note-title");
  const content = contentOf(deck.noteText);
  const title = elementAt(content, 0);
  const paragraph = elementAt(content, 1);
  const list = elementAt(content, 2);
  assert.equal(textOf(title), "Заметки к слайду 2");
  assert.equal(attribute(title, "id"), "note-title");
  assert.match(textOf(paragraph), /^Если вы пишете на TypeScript/);
  const items = contentOf(list).filter(isFakeElement);
  assert.equal(items.length, 2);
  const links = items.map((item) => elementAt(contentOf(item), 0));
  assert.deepEqual(links.map(textOf), ["Платформа 1С", "Среда 1С:EDT"]);
  assert.deepEqual(
    links.map((link) => attribute(link, "href")),
    ["https://v8.1c.ru/platforma/", "https://edt.1c.ru/"],
  );
});

test("the close button closes the notes dialog", () => {
  const deck = openDeck(12, "#s1");
  click(deck.notesButton);
  assert.equal(deck.notes.open, true);
  click(deck.closeNotes);
  assert.equal(deck.notes.open, false);
});

test("moving to another slide closes the notes dialog and opens the new note", () => {
  const deck = openDeck(12, "#s3");
  click(deck.notesButton);
  assert.equal(deck.notes.open, true);
  click(deck.next);
  assert.equal(deck.notes.open, false);
  assert.deepEqual(deck.shown(), [4]);
  click(deck.notesButton);
  assert.equal(textOf(elementAt(contentOf(deck.noteText), 0)), "Заметки к слайду 4");
});

test("while the notes dialog is open, keys do not page the deck", () => {
  const deck = openDeck(12, "#s3");
  click(deck.notesButton);
  assert.equal(wasPrevented(deck.key("ArrowRight")), false);
  assert.deepEqual([deck.shown(), deck.address(), deck.notes.open], [[3], "#s3", true]);
  click(deck.closeNotes);
  deck.key("ArrowRight");
  assert.deepEqual(deck.shown(), [4]);
});

test("the next and previous buttons page the slides and update the counter", () => {
  const deck = openDeck(12, "#s1");
  assert.deepEqual(
    [deck.shown(), deck.address(), isDisabled(deck.prev), isDisabled(deck.next)],
    [[1], "#s1", true, false],
  );
  assert.equal(textOf(deck.counter), "1 / 12");
  click(deck.next);
  assert.deepEqual(
    [deck.shown(), deck.address(), isDisabled(deck.prev), isDisabled(deck.next)],
    [[2], "#s2", false, false],
  );
  assert.equal(textOf(deck.counter), "2 / 12");
  click(deck.prev);
  click(deck.prev);
  assert.deepEqual(
    [deck.shown(), deck.address(), deck.assignedUrls()],
    [[1], "#s1", ["#s2", "#s1"]],
  );
  deck.key("End");
  assert.equal(isDisabled(deck.next), true);
  click(deck.next);
  assert.deepEqual([deck.shown(), deck.address(), textOf(deck.counter)], [[12], "#s12", "12 / 12"]);
});

test("the arrow, page, Home and End keys page from the current slide", () => {
  const cases: [string, number, boolean][] = [
    ["ArrowRight", 7, true],
    ["PageDown", 7, true],
    ["ArrowLeft", 5, true],
    ["PageUp", 5, true],
    ["Home", 1, true],
    ["End", 12, true],
    ["Enter", 6, false],
    [" ", 6, false],
    ["Tab", 6, false],
  ];
  cases.forEach(([key, slide, shouldPrevent]) => {
    const deck = openDeck(12, "#s6");
    assert.equal(wasPrevented(deck.key(key)), shouldPrevent, key);
    assert.deepEqual([deck.shown(), deck.address()], [[slide], `#s${String(slide)}`], key);
  });
});

test("Alt, Ctrl and Meta leave every key to the browser", () => {
  ["altKey", "ctrlKey", "metaKey"].forEach((modifier) => {
    const deck = openDeck(12, "#s6");
    ["ArrowRight", "ArrowLeft", "Home", "End", "PageDown", "PageUp"].forEach((key) => {
      assert.equal(wasPrevented(deck.key(key, { [modifier]: true })), false, `${modifier} ${key}`);
    });
    assert.deepEqual([deck.shown(), deck.address()], [[6], "#s6"]);
  });
});

test("a hash change in the browser shows the slide it names", () => {
  const deck = openDeck(12, "");
  assert.deepEqual([deck.shown(), deck.address()], [[1], ""]);
  deck.hashchange("#s12");
  assert.deepEqual([deck.shown(), deck.address(), isDisabled(deck.next)], [[12], "#s12", true]);
  deck.hashchange("#missing");
  assert.deepEqual(deck.shown(), [1]);
  deck.hashchange("");
  assert.deepEqual(deck.shown(), [1]);
});

test("resize sets the zoom from the stage size", () => {
  const deck = openDeck(12, "#s1");
  const zoom = deck.stage.style.setProperty.mock.calls.at(-1);
  assert.equal(zoom?.arguments[0], "--zoom");
  assert.equal(zoom.arguments[1], "0.5");
});

test("a phone screen keeps the slide at its natural size", () => {
  const page = { ...fakePage(12, "#s1"), narrow: true };
  loadDeck(page);
  const zoom = page.stage.style.setProperty.mock.calls.at(-1);
  assert.equal(zoom?.arguments[0], "--zoom");
  assert.equal(zoom.arguments[1], "1");
});

test("the deck stops when a slide has no notes", () => {
  const page = fakePage(13, "#1");
  assert.throws(() => {
    loadDeck(page);
  }, /no notes for slide 13/);
});

test("the deck stops when a footer refers to an unknown source", () => {
  const page = fakePage(1, "#1");
  const notesJs = 'const sources = {};\nconst slideNotes = [{ text: "x", refs: ["missing"] }];\n';
  assert.throws(() => {
    loadDeck(page, notesJs);
  }, /unknown source: missing/);
});

test("the deck stops when the page has no valid stage", () => {
  const context = vm.createContext({
    document: { getElementById: () => ({}) },
    HTMLElement: HTMLElementStub,
  });
  assert.throws(() => {
    vm.runInContext(DECK_JS, context);
  }, /#stage is not a HTMLElement/);
});
