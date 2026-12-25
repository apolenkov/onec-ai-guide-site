// Tests of the learning deck scripts notes.browser.ts, phone-notes.browser.ts and deck.browser.ts:
// the notes load first, then the page script runs in a vm on a fake page.
import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";

import {
  attribute,
  click,
  contentOf,
  DECK_JS,
  elementAt,
  END,
  fakePage,
  HTMLElementStub,
  isDisabled,
  isFakeElement,
  loadDeck,
  NOTES_JS,
  openDeck,
  openList,
  PHONE,
  PHONE_AI,
  PHONE_CHECKS,
  PHONE_NOTES_JS,
  PRIMER,
  SLIDE,
  slidePart,
  textOf,
  wasPrevented,
} from "./deck-fixtures.ts";

/** Runs a notes script the way its page loads it and returns the context deck.js will read. */
function loadNotes(notesJs: string, pathname: string): vm.Context {
  const context = vm.createContext({ location: { pathname } });
  vm.runInContext(notesJs, context);
  return context;
}

function noteCount(context: vm.Context): string {
  return String(vm.runInContext("slideNotes.length", context));
}

/** The opening words of the first note: the pages differ in them even when the counts are equal. */
function firstNote(context: vm.Context): string {
  return String(vm.runInContext("slideNotes[0].text", context));
}

function sourceCount(context: vm.Context): string {
  return String(vm.runInContext("Object.keys(sources).length", context));
}

test("notes.js keeps the twelve notes and the thirteen sources of the primer deck", () => {
  const primer = loadNotes(NOTES_JS, "primer.html");
  assert.equal(noteCount(primer), "12");
  assert.equal(sourceCount(primer), "13");
  assert.doesNotThrow(() => vm.runInContext('validateNoteRefs(["platform"])', primer));
  assert.throws(
    () => vm.runInContext('validateNoteRefs(["missing"])', primer),
    /notes\.js: unknown source missing/,
  );
});

test("phone-notes.js keeps eight notes for the first page, three for the checks and eight for the second", () => {
  const handsOn = loadNotes(PHONE_NOTES_JS, "phone.html");
  assert.equal(noteCount(handsOn), "8");
  assert.equal(sourceCount(handsOn), "24");
  assert.equal(noteCount(loadNotes(PHONE_NOTES_JS, "phone-checks.html")), "3");
  const withAi = loadNotes(PHONE_NOTES_JS, "phone-ai.html");
  assert.equal(noteCount(withAi), "8");
});

test("phone-notes.js picks each page also from a clean URL without .html", () => {
  const cases: [string, string, RegExp][] = [
    ["phone-ai", "8", /^Тот же путь/u],
    ["/courses/onec-learning/slides/phone-ai", "8", /^Тот же путь/u],
    ["/courses/onec-learning/slides/phone-ai.html", "8", /^Тот же путь/u],
    ["phone-checks", "3", /^У BSL Language Server/u],
    ["/courses/onec-learning/slides/phone-checks", "3", /^У BSL Language Server/u],
    ["/courses/onec-learning/slides/phone-checks.html", "3", /^У BSL Language Server/u],
    ["phone", "8", /^Колода проходит/u],
    ["/courses/onec-learning/slides/phone", "8", /^Колода проходит/u],
    ["/courses/onec-learning/slides/", "8", /^Колода проходит/u],
  ];
  for (const [pathname, count, opening] of cases) {
    const notes = loadNotes(PHONE_NOTES_JS, pathname);
    assert.equal(noteCount(notes), count, pathname);
    assert.match(firstNote(notes), opening, pathname);
  }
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

for (const [name, count, data] of [
  ["primer", 12, PRIMER],
  ["phone", 8, PHONE],
  ["phone-checks", 3, PHONE_CHECKS],
  ["phone-ai", 8, PHONE_AI],
] as const) {
  test(`every slide of the ${name} deck gets a print footer with links to its sources`, () => {
    const deck = openDeck(count, "#s1", data);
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
}

test("the first page of the phone deck gives every slide its chapter and folio", () => {
  const chapters: string[] = ["Телефон в заказе", ...Array<string>(7).fill("Этап 1: руками")];
  const deck = openDeck(8, "#s1", PHONE);
  deck.slides.forEach((slide, index) => {
    const [chapter, folio] = contentOf(slidePart(slide, "prepend"));
    assert.equal(textOf(chapter), chapters[index], `slide ${String(index + 1)}`);
    assert.equal(textOf(folio), `${String(index + 1).padStart(2, "0")} / 8`);
  });
});

test("the checks page of the phone deck gives its three slides one chapter and a folio", () => {
  const deck = openDeck(3, "#s1", PHONE_CHECKS);
  deck.slides.forEach((slide, index) => {
    const [chapter, folio] = contentOf(slidePart(slide, "prepend"));
    assert.equal(textOf(chapter), "Этап 1: руками", `slide ${String(index + 1)}`);
    assert.equal(textOf(folio), `${String(index + 1).padStart(2, "0")} / 3`);
  });
});

test("the second page of the phone deck gives every slide its chapter and folio", () => {
  const deck = openDeck(8, "#s1", PHONE_AI);
  deck.slides.forEach((slide, index) => {
    const [chapter, folio] = contentOf(slidePart(slide, "prepend"));
    assert.equal(textOf(chapter), "Этап 2: с ИИ", `slide ${String(index + 1)}`);
    assert.equal(textOf(folio), `${String(index + 1).padStart(2, "0")} / 8`);
  });
});

for (const [name, count, page] of [
  ["first", 8, PHONE],
  ["checks", 3, PHONE_CHECKS],
  ["second", 8, PHONE_AI],
] as const) {
  test(`the ${name} page of the phone deck pages to the last of its slides and back`, () => {
    const deck = openDeck(count, "#s1", page);
    assert.equal(textOf(deck.counter), `1 / ${String(count)}`);
    for (let number = 2; number <= count; number += 1) {
      click(deck.next);
      assert.equal(textOf(deck.counter), `${String(number)} / ${String(count)}`);
    }
    assert.equal(isDisabled(deck.next), true);
    click(deck.notesButton);
    const heading = textOf(elementAt(contentOf(deck.noteText), 0));
    assert.equal(heading, `Заметки к слайду ${String(count)}`);
    click(deck.closeNotes);
    deck.key("Home");
    assert.deepEqual(deck.shown(), [1]);
  });
}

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
  assert.match(textOf(paragraph), /^Представьте одно приложение/);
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

test("on a phone the counter and the notes follow the slide the reader has scrolled to", () => {
  const deck = openList();
  assert.equal(textOf(deck.counter), "1 / 12");
  deck.scroll(4 * SLIDE);
  assert.equal(textOf(deck.counter), "5 / 12");
  click(deck.notesButton);
  assert.equal(textOf(elementAt(contentOf(deck.noteText), 0)), "Заметки к слайду 5");
  click(deck.closeNotes);
  click(deck.next);
  assert.equal(deck.address(), "#s6");
  for (const above of [0, 2, 100]) {
    deck.scroll(END - above);
    assert.deepEqual([textOf(deck.counter), isDisabled(deck.next)], ["12 / 12", true]);
  }
});

test("a scroll inside one slide does not announce the counter again", () => {
  const deck = openList();
  const before = deck.counter.replaceChildren.mock.callCount();
  deck.scroll(100);
  deck.scroll(200);
  assert.equal(deck.counter.replaceChildren.mock.callCount(), before);
});

test("turning the phone keeps the slide the reader was on and writes it to the address", () => {
  const deck = openList();
  deck.scroll(4 * SLIDE);
  assert.equal(textOf(deck.counter), "5 / 12");
  assert.deepEqual([deck.address(), deck.assignedUrls(), deck.replacedUrls()], ["", [], []]);
  deck.turn(false);
  assert.deepEqual([deck.shown(), deck.address(), textOf(deck.counter)], [[5], "#s5", "5 / 12"]);
  assert.deepEqual(deck.replacedUrls(), ["#s5"]);
  // The wide view has nothing to scroll, so the list comes back at its top.
  deck.scroll(0);
  deck.turn(true);
  assert.deepEqual([deck.shown(), deck.address(), textOf(deck.counter)], [[5], "#s5", "5 / 12"]);
  assert.deepEqual(deck.replacedUrls(), ["#s5", "#s5"]);
  assert.deepEqual(deck.assignedUrls(), []);
});

test("on a phone the keys stay with the browser, so they scroll the page and the code", () => {
  const deck = openList("#s3");
  for (const key of ["ArrowRight", "ArrowLeft", "PageDown", "PageUp", "Home", "End"])
    assert.equal(wasPrevented(deck.key(key)), false, key);
  assert.deepEqual(deck.assignedUrls(), []);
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
