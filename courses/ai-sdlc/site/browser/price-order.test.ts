import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { type Handler, runBrowser } from "./fixtures.ts";

function open(wide: boolean) {
  const focus = mock.fn<(options: { preventScroll: boolean }) => void>(() => {
    document.activeElement = input;
  });
  const input = { focus };
  const document: {
    activeElement: object | null;
    querySelectorAll: (selector: string) => object[];
  } = {
    activeElement: null,
    querySelectorAll: () => [],
  };
  const calculator = {
    parentElement: null as object | null,
    contains: (element: object) => element === input,
  };
  const move = (node: object, parent: object, where: string): void => {
    assert.equal(node, calculator);
    calculator.parentElement = parent;
    if (document.activeElement === input) document.activeElement = null;
    moves.push(where);
  };
  const moves: string[] = [];
  const title = {
    after: (node: object) => {
      move(node, hero, "after heading");
    },
  };
  const hero = {
    querySelector: () => title,
    after: (node: object) => {
      move(node, start, "after hero");
    },
  };
  const start = {
    querySelector: (selector: string) => (selector.includes(".hero") ? hero : calculator),
  };
  calculator.parentElement = start;
  document.querySelectorAll = (selector) => (selector === ".price-start" ? [start] : []);
  const listeners = new Map<string, Handler>();
  const media = {
    matches: wide,
    addEventListener: (name: string, listener: Handler) => listeners.set(name, listener),
  };
  runBrowser("page-controls.browser.ts", {
    document,
    HTMLElement: Object,
    matchMedia: () => media,
  });
  return {
    moves,
    focus,
    resize: (next: boolean) => {
      media.matches = next;
      listeners.get("change")?.({});
    },
    activate: () => {
      document.activeElement = input;
    },
  };
}

test("the mobile price calculator moves before the introduction, desktop restores the same node", () => {
  const { moves, resize, activate, focus } = open(false);
  assert.deepEqual(moves, ["after heading"]);
  activate();
  resize(true);
  assert.deepEqual(moves, ["after heading", "after hero"]);
  assert.equal(focus.mock.calls[0]?.arguments[0].preventScroll, true);
  assert.equal(focus.mock.calls.length, 1);
  resize(true);
  assert.equal(moves.length, 2);
});

test("the initial desktop price keeps the reading order and phone resize preserves focus", () => {
  const { moves, resize, activate, focus } = open(true);
  assert.deepEqual(moves, []);
  activate();
  resize(false);
  assert.deepEqual(moves, ["after heading"]);
  assert.equal(focus.mock.calls[0]?.arguments[0].preventScroll, true);
  assert.equal(focus.mock.calls.length, 1);
});
