// Tests of page-controls.browser.ts: the copy button of a prompt and the buttons of a group of blocks.
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import {
  type Handler,
  HTMLButtonElementStub,
  lastAttribute,
  lastToggle,
  runBrowser,
} from "./fixtures.ts";

function fakeNode() {
  return {
    textContent: "",
    setAttribute: mock.fn<(name: string, value: string) => void>(),
    toggleAttribute: mock.fn<(name: string, force: boolean) => void>(),
    replaceChildren: mock.fn<(text: string) => void>(),
    addEventListener: mock.fn<(type: string, handler: Handler) => void>(),
  };
}

type FakeNode = ReturnType<typeof fakeNode>;

function click(node: FakeNode, event: unknown = {}): void {
  node.addEventListener.mock.calls[0]?.arguments[1](event);
}

function run(writeText: (text: string) => Promise<void>) {
  const source = { textContent: "  Найди объ\u00ADект\n  и место\u2060.  " };
  const prompt = {
    querySelector: () => source,
    append: mock.fn<(button: FakeNode, status: FakeNode) => void>(),
  };
  const group = { ...fakeNode(), dataset: { expandAll: ".choice-card" } };
  const blocks = [fakeNode(), fakeNode()];
  const found: Record<string, unknown[]> = {
    ".prompt": [prompt],
    "[data-expand-all]": [group],
    ".choice-card": blocks,
  };
  runBrowser("page-controls.browser.ts", {
    document: {
      querySelectorAll: (selector: string) => found[selector] ?? [],
      createElement: fakeNode,
    },
    navigator: { clipboard: { writeText } },
    HTMLButtonElement: HTMLButtonElementStub,
  });
  const [button, status] = prompt.append.mock.calls[0]?.arguments ?? [];
  assert.ok(button && status);
  return { button, status, group, blocks };
}

const settled = (): Promise<void> =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });

test("the copy button copies the prompt without the marks of the build and says so", async () => {
  const writeText = mock.fn<(text: string) => Promise<void>>(() => Promise.resolve());
  const { button, status } = run(writeText);
  assert.equal(button.textContent, "Скопировать");
  assert.equal(lastAttribute(status, "role"), "status");
  click(button);
  await settled();
  assert.equal(writeText.mock.calls[0]?.arguments[0], "Найди объект и место.");
  assert.equal(status.replaceChildren.mock.calls.at(-1)?.arguments[0], "Скопировано");
});

test("a clipboard that refuses is told to the reader", async () => {
  const { button, status } = run(() => Promise.reject(new Error("denied")));
  click(button);
  await settled();
  assert.match(status.replaceChildren.mock.calls.at(-1)?.arguments[0] ?? "", /вручную/u);
});

test("the buttons of a group appear with the script and open or close all its blocks", () => {
  const { group, blocks } = run(() => Promise.resolve());
  assert.equal(lastToggle(group, "hidden"), false);
  for (const expand of ["open", "close"]) {
    click(group, { target: { fakeRole: "button", dataset: { expand } } });
    for (const block of blocks) assert.equal(lastToggle(block, "open"), expand === "open");
  }
});
