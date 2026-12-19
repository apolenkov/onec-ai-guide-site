// Tests of order-example.browser.ts: the address and action decide the warning, the check and the result.
import assert from "node:assert/strict";
import test, { type Mock, mock } from "node:test";

import {
  ElementStub,
  type Handler,
  HTMLElementStub,
  HTMLInputElementStub,
  lastAttribute as attribute,
  lastToggle as toggle,
  type Listen,
  runBrowser,
} from "./fixtures.ts";

interface FakeElement {
  readonly fakeRole: string;
  readonly value?: string;
  setAttribute: Mock<(name: string, value: string) => void>;
  toggleAttribute: Mock<(name: string, force: boolean) => void>;
  replaceChildren: Mock<(text: string) => void>;
  focus: Mock<() => void>;
  addEventListener: Listen;
}

function fakeElement(role: string): FakeElement {
  return {
    fakeRole: role,
    setAttribute: mock.fn<(name: string, value: string) => void>(),
    toggleAttribute: mock.fn<(name: string, force: boolean) => void>(),
    replaceChildren: mock.fn<(text: string) => void>(),
    focus: mock.fn<() => void>(),
    addEventListener: mock.fn<(type: string, handler: Handler) => void>(),
  };
}
function fakeInput(
  name: string,
  selected: Mock<(name: string, value: string) => void>,
): FakeElement {
  const base = fakeElement("input");
  return {
    ...base,
    get value(): string {
      return (
        selected.mock.calls.filter((call) => call.arguments[0] === name).at(-1)?.arguments[1] ?? ""
      );
    },
  };
}

function text(element: FakeElement): string | undefined {
  return element.replaceChildren.mock.calls.at(-1)?.arguments[0];
}

interface Listener {
  addEventListener: Listen;
}

function handlerOf(element: Listener, type: string): Handler {
  const handler = element.addEventListener.mock.calls
    .filter((call) => call.arguments[0] === type)
    .at(-1)?.arguments[1];
  assert.ok(handler, `no ${type} handler`);
  return handler;
}

function plays(element: Listener, type: string, event: unknown = {}): void {
  handlerOf(element, type)(event);
}

interface Fields {
  controls: FakeElement;
  instruction: FakeElement;
  outcome: FakeElement;
  fallback: FakeElement;
  result: FakeElement;
  check: FakeElement;
  warning: FakeElement;
}

interface Page extends Fields {
  selected: Mock<(name: string, value: string) => void>;
  change: (name: "lesson-address" | "lesson-action") => void;
}

function controls(): Fields {
  return {
    controls: fakeElement("html"),
    instruction: fakeElement("html"),
    outcome: fakeElement("html"),
    fallback: fakeElement("html"),
    result: fakeElement("html"),
    check: fakeElement("html"),
    warning: fakeElement("html"),
  };
}

function nodeMap(fields: Fields): Record<string, FakeElement> {
  return {
    ".demo-controls": fields.controls,
    "[data-demo-instruction]": fields.instruction,
    ".demo-result": fields.outcome,
    ".demo-fallback": fields.fallback,
    "[data-demo-result]": fields.result,
    "[data-demo-check]": fields.check,
    "[data-demo-warning]": fields.warning,
  };
}

function lessonOf(nodes: Record<string, FakeElement>, address: FakeElement, action: FakeElement) {
  return {
    addEventListener: mock.fn<(type: string, handler: Handler) => void>(),
    querySelector: (selector: string): FakeElement | undefined => {
      if (selector === 'input[name="lesson-address"]:checked') return address;
      if (selector === 'input[name="lesson-action"]:checked') return action;
      return nodes[selector];
    },
  };
}

function changeHandler(
  lesson: Listener,
  selected: Mock<(name: string, value: string) => void>,
): Page["change"] {
  return (name): void => {
    selected(name, name === "lesson-address" ? "filled" : "draft");
    plays(lesson, "change", {
      target: {
        fakeRole: "input",
        matches: (selector: string) => selector === `input[name="${name}"]`,
      },
    });
  };
}

function runPage(lesson: Listener): void {
  runBrowser("order-example.browser.ts", {
    document: { querySelector: () => lesson },
    HTMLElement: HTMLElementStub,
    Element: ElementStub,
    HTMLInputElement: HTMLInputElementStub,
  });
}

function makePage(): Page {
  const fields = controls();
  const selected = mock.fn<(name: string, value: string) => void>();
  selected("lesson-address", "empty");
  selected("lesson-action", "post");
  const address = fakeInput("lesson-address", selected);
  const action = fakeInput("lesson-action", selected);
  const lesson = lessonOf(nodeMap(fields), address, action);
  runPage(lesson);
  return {
    ...fields,
    selected,
    change: changeHandler(lesson, selected),
  };
}

test("the empty address with posting warns and posts without an answer, a filled address posts without a warning", () => {
  const page = makePage();
  assert.deepEqual(
    [
      attribute(page.outcome, "data-state"),
      toggle(page.warning, "hidden"),
      toggle(page.fallback, "hidden"),
      toggle(page.controls, "hidden"),
      toggle(page.instruction, "hidden"),
    ],
    ["warning", false, true, false, false],
  );
  assert.equal(text(page.result), "Предупреждает и проводит заказ без подтверждения.");
  assert.match(text(page.check) ?? "", /без дополнительного ответа пользователя/u);
  page.change("lesson-address");
  assert.deepEqual(
    [attribute(page.outcome, "data-state"), toggle(page.warning, "hidden")],
    ["success", true],
  );
  assert.equal(text(page.result), "Проводит заказ без предупреждения.");
  assert.equal(text(page.check), "Провести заказ с адресом без предупреждения.");
});

test("saving a draft skips the warning for both an empty and a filled address", () => {
  const page = makePage();
  page.change("lesson-action");
  assert.equal(attribute(page.outcome, "data-state"), "success");
  assert.equal(toggle(page.warning, "hidden"), true);
  assert.equal(
    text(page.check),
    "Сохранить черновик с пустым адресом без предупреждения о проведении.",
  );
  assert.equal(text(page.result), "Сохраняет черновик без предупреждения.");
  page.selected("lesson-action", "draft");
  page.selected("lesson-address", "filled");
  page.change("lesson-address");
  assert.equal(text(page.check), "Сохранить черновик с адресом без предупреждения.");
  assert.equal(text(page.result), "Сохраняет черновик без предупреждения.");
});

test("a page without the order example is left alone", () => {
  assert.doesNotThrow(() => {
    runBrowser("order-example.browser.ts", { document: { querySelector: () => null } });
  });
});
