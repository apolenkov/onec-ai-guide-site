// A fake page for the tests of the deck: elements that remember what the script did, a screen and a way to scroll it.
import { join } from "node:path";
import { type Mock, mock } from "node:test";
import vm from "node:vm";

import { readBrowserJs } from "../../../tools/lib/browser.ts";

const SLIDES = import.meta.dirname;
export const NOTES_JS = readBrowserJs(join(SLIDES, "notes.browser.ts"));
export const DECK_JS = readBrowserJs(join(SLIDES, "deck.browser.ts"));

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
  /** Where the element stands on the screen. */
  box: { top: number; bottom: number };
  getBoundingClientRect: () => { top: number; bottom: number };
  readonly open: boolean;
}

function fakeRoleOf(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || !("fakeRole" in value)) return undefined;
  return typeof value.fakeRole === "string" ? value.fakeRole : undefined;
}

export function isFakeElement(value: unknown): value is FakeElement {
  return fakeRoleOf(value) !== undefined;
}

function hasRole(value: unknown, role?: string): boolean {
  const actual = fakeRoleOf(value);
  return actual !== undefined && (role === undefined || actual === role);
}

export const HTMLElementStub = {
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

function fakeBox(): Pick<FakeElement, "box" | "getBoundingClientRect"> {
  const box = { top: 0, bottom: 0 };
  return { box, getBoundingClientRect: () => box };
}

function contentMocks(): Pick<FakeElement, "append" | "prepend" | "replaceChildren"> {
  return {
    append: mock.fn<(...nodes: unknown[]) => void>(),
    prepend: mock.fn<(...nodes: unknown[]) => void>(),
    replaceChildren: mock.fn<(...nodes: unknown[]) => void>(),
  };
}

function fakeElement(tag: string, options: ElementOptions = {}): FakeElement {
  const showModal = mock.fn<() => void>();
  const close = mock.fn<() => void>();
  const setAttribute = mock.fn<(name: string, value: string) => void>();
  const slides = options.slides ?? [];
  return {
    tag,
    ...fakeBox(),
    get id(): string {
      const id = setAttribute.mock.calls.filter((call) => call.arguments[0] === "id").at(-1);
      return id?.arguments[1] ?? options.id ?? "";
    },
    fakeRole: options.role ?? "html",
    clientWidth: options.width ?? 0,
    clientHeight: options.height ?? 0,
    ...contentMocks(),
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

export function contentOf(element: FakeElement): unknown[] {
  const replaced = element.replaceChildren.mock.calls.at(-1)?.arguments;
  if (replaced) return [...replaced];
  return element.append.mock.calls.flatMap((call) => call.arguments);
}

export function textOf(node: unknown): string {
  if (typeof node === "string") return node;
  if (!isFakeElement(node)) return "";
  return contentOf(node).map(textOf).join("");
}

export function elementAt(nodes: readonly unknown[], index: number): FakeElement {
  const node = nodes[index];
  if (!isFakeElement(node)) throw new Error(`no element at ${String(index)}`);
  return node;
}

function partOf(element: FakeElement, method: "append" | "prepend"): unknown[] {
  return element[method].mock.calls.flatMap((call) => call.arguments);
}

export function slidePart(slide: FakeElement, method: "append" | "prepend"): FakeElement {
  return elementAt(partOf(slide, method), 0);
}

export function attribute(element: FakeElement, name: string): string | undefined {
  return element.setAttribute.mock.calls.filter((call) => call.arguments[0] === name).at(-1)
    ?.arguments[1];
}

function isActive(slide: FakeElement): boolean {
  const toggle = slide.classList.toggle.mock.calls
    .filter((call) => call.arguments[0] === "active")
    .at(-1);
  return toggle?.arguments[1] ?? false;
}

export function isDisabled(button: FakeElement): boolean {
  const toggle = button.toggleAttribute.mock.calls
    .filter((call) => call.arguments[0] === "disabled")
    .at(-1);
  return toggle?.arguments[1] ?? false;
}

export function click(element: FakeElement): void {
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

export function wasPrevented(event: PlayedEvent): boolean {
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

export function fakePage(count: number, hash: string): FakePage {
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

const SLIDES_IN_DECK = 12;
export const SLIDE = 1000;
/** The height of the screen above the buttons. */
const SCREEN = 800;
const LAST = SLIDES_IN_DECK - 1;
/** The last slide is shorter than the screen, so its top never comes near the top of it. */
const LAST_SLIDE = 500;
/** How far the page scrolls. */
export const END = LAST * SLIDE + LAST_SLIDE - SCREEN;

function pageContext(page: FakePage): Record<string, unknown> {
  const { elements, listen, assigned, hash } = page;
  return {
    document: {
      getElementById: (id: string): FakeElement | undefined => elements[id],
      createElement: (tag: string): FakeElement => fakeElement(tag),
    },
    window: {
      addEventListener: listen,
      matchMedia: () => ({ matches: page.narrow ?? false }),
    },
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

export function loadDeck(page: FakePage, notesJs: string = NOTES_JS): void {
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

export function openDeck(count: number, hash: string): Deck {
  const page = fakePage(count, hash);
  loadDeck(page);
  return deckView(page);
}

/** A phone with the slides one under another, and a way to scroll it. */
export function openList(hash = ""): Deck & { scroll: (to: number) => void } {
  const page: FakePage = { ...fakePage(SLIDES_IN_DECK, hash), narrow: true };
  const place = (to: number): void => {
    for (const [index, slide] of page.slides.entries()) {
      slide.box.top = index * SLIDE - to;
      slide.box.bottom = slide.box.top + (index === LAST ? LAST_SLIDE : SLIDE);
    }
  };
  page.prev.box.top = SCREEN;
  place(0);
  loadDeck(page);
  const scroll = (to: number): void => {
    place(to);
    playEvent(page.listen, "scroll");
  };
  return { ...deckView(page), scroll };
}
