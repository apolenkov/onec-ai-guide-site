// Tests of order-example.browser.ts: the reader answers first, then the address and action decide what is shown.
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
  question: FakeElement;
  verdict: FakeElement;
  why: FakeElement;
  errorVerdict: FakeElement;
}

interface Page extends Fields {
  selected: Mock<(name: string, value: string) => void>;
  change: (name: "lesson-address" | "lesson-action") => void;
  answer: (value: string) => void;
  pickLine: (value: string) => void;
  answered: () => boolean;
}

interface Choice {
  readonly fakeRole: "input";
  value: string;
  checked: boolean;
}

interface Choices {
  "lesson-answer": Choice;
  "lesson-error": Choice;
}

function choices(): Choices {
  return {
    "lesson-answer": { fakeRole: "input", value: "", checked: false },
    "lesson-error": { fakeRole: "input", value: "", checked: false },
  };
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
    question: fakeElement("html"),
    verdict: fakeElement("html"),
    why: fakeElement("html"),
    errorVerdict: fakeElement("html"),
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
    "[data-demo-prompt]": fields.question,
    "[data-demo-verdict]": fields.verdict,
    "[data-demo-why]": fields.why,
    "[data-error-verdict]": fields.errorVerdict,
  };
}

function checkedOf(radios: Choices, selector: string): Choice | null | undefined {
  const name = (["lesson-answer", "lesson-error"] as const).find(
    (question) => selector === `input[name="${question}"]:checked`,
  );
  if (!name) return undefined;
  return radios[name].checked ? radios[name] : null;
}

interface Radios {
  nodes: Record<string, FakeElement>;
  address: FakeElement;
  action: FakeElement;
  radios: Choices;
}

function lessonOf({ nodes, address, action, radios }: Radios) {
  return {
    addEventListener: mock.fn<(type: string, handler: Handler) => void>(),
    querySelector: (selector: string): FakeElement | Choice | null | undefined => {
      if (selector === 'input[name="lesson-address"]:checked') return address;
      if (selector === 'input[name="lesson-action"]:checked') return action;
      return checkedOf(radios, selector) === undefined
        ? nodes[selector]
        : checkedOf(radios, selector);
    },
  };
}

function fire(lesson: Listener, name: string): void {
  plays(lesson, "change", {
    target: {
      fakeRole: "input",
      matches: (selector: string) => selector === `input[name="${name}"]`,
    },
  });
}

function changeHandler(
  lesson: Listener,
  selected: Mock<(name: string, value: string) => void>,
): Page["change"] {
  return (name): void => {
    selected(name, name === "lesson-address" ? "filled" : "draft");
    fire(lesson, name);
  };
}

function choose(lesson: Listener, radios: Choices, name: keyof Choices): (value: string) => void {
  return (value): void => {
    const radio = radios[name];
    radio.value = value;
    radio.checked = true;
    fire(lesson, name);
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
  const radios = choices();
  const lesson = lessonOf({
    nodes: nodeMap(fields),
    address: fakeInput("lesson-address", selected),
    action: fakeInput("lesson-action", selected),
    radios,
  });
  runPage(lesson);
  return {
    ...fields,
    selected,
    change: changeHandler(lesson, selected),
    answer: choose(lesson, radios, "lesson-answer"),
    pickLine: choose(lesson, radios, "lesson-error"),
    answered: () => radios["lesson-answer"].checked,
  };
}

test("nothing is shown before the reader has answered", () => {
  const page = makePage();
  assert.deepEqual(
    [
      toggle(page.outcome, "hidden"),
      toggle(page.question, "hidden"),
      text(page.result),
      toggle(page.fallback, "hidden"),
      toggle(page.controls, "hidden"),
      toggle(page.instruction, "hidden"),
    ],
    [true, false, undefined, true, false, false],
  );
});

test("the answer opens the expected behaviour and says why, a wrong answer is named", () => {
  const page = makePage();
  page.answer("warning");
  assert.deepEqual(
    [toggle(page.outcome, "hidden"), toggle(page.question, "hidden"), text(page.verdict)],
    [false, true, "Верно."],
  );
  assert.equal(attribute(page.outcome, "data-state"), "warning");
  assert.equal(toggle(page.warning, "hidden"), false);
  assert.equal(text(page.result), "Предупреждает и проводит заказ без подтверждения.");
  assert.match(text(page.why) ?? "", /без остановки/u);
  assert.match(text(page.check) ?? "", /без дополнительного ответа пользователя/u);
  page.answer("confirm");
  assert.equal(text(page.verdict), "Не так. Правильный ответ:");
});

test("another address or action takes the answer back and asks again", () => {
  const page = makePage();
  page.answer("warning");
  page.change("lesson-address");
  assert.deepEqual([page.answered(), toggle(page.outcome, "hidden")], [false, true]);
  page.answer("silent");
  assert.equal(text(page.verdict), "Верно.");
  assert.equal(text(page.result), "Проводит заказ без предупреждения.");
  assert.equal(text(page.check), "Провести заказ с адресом без предупреждения.");
  assert.equal(attribute(page.outcome, "data-state"), "success");
  assert.equal(toggle(page.warning, "hidden"), true);
});

test("saving a draft skips the warning for both an empty and a filled address", () => {
  const page = makePage();
  page.change("lesson-action");
  page.answer("silent");
  assert.equal(
    text(page.check),
    "Сохранить черновик с пустым адресом без предупреждения о проведении.",
  );
  assert.equal(text(page.result), "Сохраняет черновик без предупреждения.");
  page.selected("lesson-action", "draft");
  page.change("lesson-address");
  page.answer("silent");
  assert.equal(text(page.check), "Сохранить черновик с адресом без предупреждения.");
});

test("only the line that asks for a confirmation is the error of the assistant", () => {
  const page = makePage();
  page.pickLine("ok-2");
  assert.match(text(page.errorVerdict) ?? "", /^Не эта строка/u);
  page.pickLine("wrong");
  assert.match(text(page.errorVerdict) ?? "", /^Верно/u);
});

test("a page without the order example is left alone", () => {
  assert.doesNotThrow(() => {
    runBrowser("order-example.browser.ts", { document: { querySelector: () => null } });
  });
});
