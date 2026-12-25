// Tests of page-controls.browser.ts: the copy buttons of commands, code and texts to paste.
import assert from "node:assert/strict";
import test, { type Mock, mock } from "node:test";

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

test("commands are copied line by line, code keeps its lines, of a change the new line", async () => {
  const writeText = mock.fn<(text: string) => Promise<void>>(() => Promise.resolve());
  const copies = run(writeText, [
    { ".command": ["cd a", "ls  b"], code: ["cd a\nls  b"] },
    { code: ["Если А Тогда\n\tБ();"] },
    { ins: ["Б(а, в);"], code: ["Б(а);\nБ(а, в);"] },
  ]);
  for (const copy of copies) {
    assert.equal(copy.button.textContent, "Скопировать");
    assert.equal(lastAttribute(copy.status, "role"), "status");
    await click(copy);
    assert.equal(said(copy), "Скопировано");
  }
  assert.deepEqual(
    writeText.mock.calls.map((call) => call.arguments[0]),
    ["cd a\nls  b", "Если А Тогда\n\tБ();", "Б(а, в);"],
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

const SYSTEMS = ["windows", "mac", "debian"] as const;

interface Visit {
  /** The system of the page that is opened. */
  own: (typeof SYSTEMS)[number];
  search?: string;
  hash?: string;
  stored?: string;
  /** The reader came here by an arrow of the switch. */
  byArrows?: boolean;
  /** The store is closed, as in a private window. */
  closed?: boolean;
}

interface Link {
  hash: string;
  pathname: string;
}

/** A pressed place of the page, with the link around it if there is one. Every object stands for an element here. */
const pressed = (link: Link | null): object => ({ closest: () => link });

/** Runs the script on the switch of one page of the installation. */
function visit({ own, search = "", hash = "", stored, byArrows = false, closed = false }: Visit) {
  const kept = new Map(stored === undefined ? [] : [["os", stored]]);
  const visitKept = new Map<string, string>(byArrows ? [["os-arrows", "on"]] : []);
  const storeOf = (values: Map<string, string>) => ({
    getItem: (key: string): string | null => {
      if (closed) throw new Error("closed");
      return values.get(key) ?? null;
    },
    setItem: (key: string, value: string): void => {
      if (closed) throw new Error("closed");
      values.set(key, value);
    },
  });
  let last = "";
  const links = SYSTEMS.map((os) => ({
    getAttribute: () => os,
    href: `https://example.org/${os}`,
    hasAttribute: () => os === own,
    focus: mock.fn(() => {
      last = os;
    }),
    click: mock.fn(),
  }));
  const listeners = new Map<string, Handler>();
  const switcher = {
    querySelectorAll: () => links,
    addEventListener: (type: string, handler: Handler) => listeners.set(type, handler),
  };
  const summary = {
    focus: mock.fn(() => {
      last = "step";
    }),
  };
  const block = { open: false, querySelector: () => summary };
  const place = { closest: () => block, scrollIntoView: mock.fn() };
  const replace = mock.fn<(address: string) => void>();
  runBrowser("page-controls.browser.ts", {
    document: {
      querySelectorAll: (selector: string) => (selector === ".os-switch" ? [switcher] : []),
      getElementById: (id: string) => (id === "step-3" ? place : null),
      addEventListener: (type: string, handler: Handler) => listeners.set(type, handler),
    },
    Element: Object,
    location: { search, hash, replace, pathname: "/start.html" },
    localStorage: storeOf(kept),
    sessionStorage: storeOf(visitKept),
    URLSearchParams,
    addEventListener: () => undefined,
  });
  const gone = replace.mock.calls.map((call) => call.arguments[0]);
  return { focused: () => last, gone, kept, visitKept, links, listeners, block, place, summary };
}

test("the address or the remembered choice leads to the page of the system", () => {
  const asked = visit({ own: "mac", search: "?os=windows", hash: "#step-3" });
  assert.deepEqual(asked.gone, ["https://example.org/windows#step-3"]);
  assert.equal(asked.kept.get("os"), "windows");
  assert.deepEqual(visit({ own: "mac", stored: "debian" }).gone, ["https://example.org/debian"]);
  const chosen = visit({ own: "mac", search: "?os=mac", stored: "debian" });
  assert.deepEqual([chosen.gone, chosen.kept.get("os")], [[], "mac"]);
  const other = visit({ own: "windows", stored: "debian" });
  assert.deepEqual([other.gone, other.kept.get("os")], [[], "windows"]);
});

test("the arrows of the keyboard move to the system beside", () => {
  const { links, listeners, visitKept } = visit({ own: "mac" });
  const preventDefault = mock.fn();
  listeners.get("keydown")?.({ key: "ArrowRight", preventDefault });
  listeners.get("keydown")?.({ key: "ArrowLeft", preventDefault });
  listeners.get("keydown")?.({ key: "a", preventDefault });
  assert.deepEqual(
    links.map(({ click }) => click.mock.callCount()),
    [1, 0, 1],
  );
  assert.equal(preventDefault.mock.callCount(), 2);
  assert.equal(visitKept.get("os-arrows"), "on");
});

test("a link to the place of the address opens its step again, one to another page does not", () => {
  const { block, listeners } = visit({ own: "mac", hash: "#step-3" });
  const press = (link: Link | null): boolean => {
    // Another step was opened by hand, so this one is closed.
    block.open = false;
    listeners.get("click")?.({ target: pressed(link) });
    return block.open;
  };
  const same = { hash: "#step-3", pathname: "/start.html" };
  assert.equal(press(same), true);
  assert.equal(press(same), true);
  assert.equal(press({ ...same, pathname: "/start-debian.html" }), false);
  assert.equal(press({ ...same, hash: "#step-2" }), false);
  assert.equal(press(null), false);
});

test("the step of the address opens and takes the focus, also when the store is closed", () => {
  const { block, gone, summary } = visit({ own: "mac", hash: "#step-3", closed: true });
  assert.equal(block.open, true);
  assert.equal(summary.focus.mock.callCount(), 1);
  assert.deepEqual(gone, []);
});

test("after an arrow the switch takes the focus last, not the step of the address", () => {
  const { focused, summary, visitKept } = visit({ own: "mac", hash: "#step-3", byArrows: true });
  assert.equal(summary.focus.mock.callCount(), 1);
  assert.equal(focused(), "mac");
  assert.equal(visitKept.get("os-arrows"), "");
});

test("a step that is open already takes the focus without a jump of the page", () => {
  const { block, listeners, place, summary } = visit({ own: "mac", hash: "#step-3" });
  assert.equal(place.scrollIntoView.mock.callCount(), 1);
  listeners.get("click")?.({ target: pressed({ hash: "#step-3", pathname: "/start.html" }) });
  assert.equal(block.open, true);
  assert.equal(summary.focus.mock.callCount(), 2);
  assert.equal(place.scrollIntoView.mock.callCount(), 1);
});

test("the map marks the open step and nothing while every step is closed", () => {
  let open: string | null = null;
  const marks = new Map<string, string>();
  const links = ["#step-1", "#step-2"].map((href) => ({
    getAttribute: () => href,
    setAttribute: (_name: string, value: string) => marks.set(href, value),
    removeAttribute: () => marks.delete(href),
  }));
  const toggles: Handler[] = [];
  const part = { addEventListener: (_type: string, handler: Handler) => toggles.push(handler) };
  runBrowser("page-controls.browser.ts", {
    document: {
      querySelectorAll: (selector: string) => {
        if (selector === "details.part") return [part];
        return selector === ".stages a" ? links : [];
      },
      querySelector: () => (open === null ? null : { id: open }),
    },
  });
  open = "step-2";
  toggles[0]?.({});
  assert.deepEqual([...marks], [["#step-2", "step"]]);
  open = null;
  toggles[0]?.({});
  assert.deepEqual([...marks], []);
});

/** Blocks for the fake `document.querySelectorAll`: selector to blocks, the rest of the selectors see nothing. */
const bySelector =
  (blocks: Record<string, unknown[]>) =>
  (selector: string): unknown[] =>
    blocks[selector] ?? [];

/** A block on the screen of the fake page: it stands on its line, holds listeners, the page scrolls to scrollTo. */
function onScreen(top: () => number): {
  listeners: Map<string, Handler>;
  scrollTo: Mock<(x: number, y: number) => void>;
  block: object;
} {
  const listeners = new Map<string, Handler>();
  return {
    listeners,
    scrollTo: mock.fn<(x: number, y: number) => void>(),
    block: {
      getBoundingClientRect: () => ({ top: top() }),
      addEventListener: (type: string, handler: Handler) => listeners.set(type, handler),
    },
  };
}

/** Runs the script on a page with one switch of the systems; the switch stands at `top` of the screen. */
function placeVisit({
  saved,
  scroll = 0,
  top = 78.1875,
}: {
  saved?: string;
  scroll?: number;
  top?: number;
}) {
  const kept = new Map(saved === undefined ? [] : [["place", saved]]);
  const { listeners, scrollTo, block } = onScreen(() => top);
  runBrowser("page-controls.browser.ts", {
    document: { querySelectorAll: bySelector({ ".os-switch, .switch": [block] }) },
    Element: Object,
    location: { pathname: "/start.html", search: "", hash: "" },
    sessionStorage: {
      getItem: (key: string): string | null => kept.get(key) ?? null,
      setItem: (key: string, value: string): void => {
        kept.set(key, value);
      },
    },
    scrollY: scroll,
    scrollTo,
  });
  return { kept, listeners, scrollTo };
}

test("a switch to another page keeps the place of the screen for the next page", () => {
  const { kept, listeners } = placeVisit({});
  const press = (link: { pathname: string; search: string } | null, button = 0): void => {
    listeners.get("click")?.({ button, target: { closest: () => link } });
  };
  const away = { pathname: "/start-windows.html", search: "" };
  press(away);
  assert.equal(kept.get("place"), "78.1875");
  // The chosen name loads its page again: the place is kept as well.
  kept.delete("place");
  press({ pathname: "/start.html", search: "" });
  assert.equal(kept.get("place"), "78.1875");
  // A mouse button beside the left one, no link: none of them keeps a place.
  kept.delete("place");
  press(away, 1);
  press(null);
  assert.equal(kept.get("place"), undefined);
});

test("the next page puts the switch back on the saved line of the screen", () => {
  const { kept, scrollTo } = placeVisit({ saved: "40.1875" });
  assert.deepEqual(
    scrollTo.mock.calls.map((call) => [...call.arguments]),
    [[0, 38]],
  );
  assert.equal(kept.get("place"), "");
  // A page without a saved place does not touch the scroll.
  assert.deepEqual(
    placeVisit({}).scrollTo.mock.calls.map((call) => [...call.arguments]),
    [],
  );
});

test("a step closed above gives its scroll back so that the clicked name stands still", () => {
  // The other step is closing: the clicked name jumps before the scroll pays it back.
  let top = 300;
  const { listeners, scrollTo, block } = onScreen(() => top);
  runBrowser("page-controls.browser.ts", {
    document: { querySelectorAll: bySelector({ "details.part[name] > summary": [block] }) },
    HTMLElement: Object,
    requestAnimationFrame: (run: () => void) => {
      top = -842.921875;
      run();
    },
    scrollY: 1637,
    scrollTo,
  });
  listeners.get("click")?.({ currentTarget: block });
  assert.deepEqual(
    scrollTo.mock.calls.map((call) => [...call.arguments]),
    [[0, 494.078125]],
  );
});
