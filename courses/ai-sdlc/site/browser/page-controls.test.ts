// Tests of page-controls.browser.ts: the copy buttons of commands, code and texts to paste.
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { type Handler, lastAttribute, runBrowser } from "./fixtures.ts";

function fakeNode() {
  return {
    textContent: "",
    setAttribute: mock.fn<(name: string, value: string) => void>(),
    replaceChildren: mock.fn<(text: string) => void>(),
    addEventListener: mock.fn<(type: string, handler: Handler) => void>(),
  };
}

type FakeNode = ReturnType<typeof fakeNode>;

const fakeAppend = () => mock.fn<(node: FakeNode) => void>();

const named = ([textContent = ""]: string[]): { textContent: string } => ({ textContent });

interface Copy {
  button: FakeNode;
  status: FakeNode;
}

/** Runs the script on blocks with these texts by selector and gives the button and the status of each. */
function run(
  writeText: (text: string) => Promise<void>,
  texts: readonly Record<string, string[]>[],
): Copy[] {
  const titles = texts.map(({ p }) =>
    p === undefined ? null : { ...named(p), append: fakeAppend() },
  );
  const blocks = texts.map((found, index) => ({
    closest: () => ({
      querySelector: () => (found.h3 === undefined ? null : named(found.h3)),
    }),
    querySelector: () => titles[index],
    querySelectorAll: (selector: string) =>
      (found[selector] ?? []).map((textContent) => ({ textContent })),
    append: fakeAppend(),
  }));
  runBrowser("page-controls.browser.ts", {
    document: {
      querySelectorAll: (selector: string) => (selector === "[data-copy]" ? blocks : []),
      createElement: fakeNode,
    },
    navigator: { clipboard: { writeText } },
  });
  return blocks.map(({ append }, index) => {
    // The button stands in the title of a block that has one, the answer always at the end of the block.
    const added = [...(titles[index]?.append.mock.calls ?? []), ...append.mock.calls];
    const [button, status] = added.map((call) => call.arguments[0]);
    assert.ok(button && status);
    return { button, status };
  });
}

async function click({ button }: Copy): Promise<void> {
  button.addEventListener.mock.calls[0]?.arguments[1]({});
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
}

const said = ({ status }: Copy): string =>
  status.replaceChildren.mock.calls.at(-1)?.arguments[0] ?? "";

test("commands are copied line by line, code keeps its lines and loses the marks of the build", async () => {
  const writeText = mock.fn<(text: string) => Promise<void>>(() => Promise.resolve());
  const copies = run(writeText, [
    { ".command": ["cd a", "ls  b"], code: ["cd a\nls  b"] },
    { code: ["Если А Тогда\n\tБ();"] },
    { code: ["Найди объ\u00ADект и место\u2060."] },
  ]);
  for (const copy of copies) {
    assert.equal(copy.button.textContent, "Скопировать");
    assert.equal(lastAttribute(copy.status, "role"), "status");
    await click(copy);
    assert.equal(said(copy), "Скопировано");
  }
  assert.deepEqual(
    writeText.mock.calls.map((call) => call.arguments[0]),
    ["cd a\nls  b", "Если А Тогда\n\tБ();", "Найди объект и место."],
  );
});

test("a button says which step and block it copies", () => {
  const label = ({ button }: Copy): string | undefined =>
    button.setAttribute.mock.calls.find((call) => call.arguments[0] === "aria-label")?.arguments[1];
  const [full, bare] = run(
    () => Promise.resolve(),
    [{ h3: ["Запустите"], p: ["Терминал"] }, { code: ["a"] }],
  );
  assert.ok(full && bare);
  assert.equal(label(full), "Скопировать: Запустите, Терминал");
  assert.equal(label(bare), undefined);
});

test("a clipboard that refuses is told to the reader", async () => {
  for (const copy of run(() => Promise.reject(new Error("denied")), [{ code: ["a"] }])) {
    await click(copy);
    assert.match(said(copy), /вручную/u);
  }
});
