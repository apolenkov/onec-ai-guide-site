// Page script of the deck: slides, keys, notes dialog and the sources footer for print.
// A notes script is loaded first and declares `sources` and `slideNotes` in the shared global scope:
// notes.js for the primer deck, phone-notes.js for the two pages of the phone deck.
// The page writes its chapters into the data-chapters attribute of the stage, such as "1|One;5|Two";
// the primer writes none and takes the chapters of its file from PRIMER_CHAPTERS below.
interface SlideNote {
  text: string;
  refs: string[];
}
interface Chapter {
  from: number;
  title: string;
}
declare const sources: Record<string, readonly [title: string, url: string]>;
declare const slideNotes: SlideNote[];

const SLIDE_WIDTH = 1280;
const SLIDE_HEIGHT = 720;
const NARROW_SCREEN = "(max-width: 700px)";
function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`#${id} is not a ${type.name}`);
  return element;
}

const stage = byId("stage", HTMLElement);
const slides = Array.from(stage.querySelectorAll<HTMLElement>(".slide"));
const prev = byId("prev", HTMLButtonElement);
const next = byId("next", HTMLButtonElement);
const counter = byId("counter", HTMLOutputElement);
const notes = byId("notes", HTMLDialogElement);
const noteText = byId("noteText", HTMLElement);

const auditReturn = document.getElementById("auditReturn");
if (auditReturn && location.search === "?from=audit") auditReturn.hidden = false;

function noteOf(index: number): SlideNote {
  const note = slideNotes[index];
  if (!note) throw new Error(`no notes for slide ${String(index + 1)}`);
  return note;
}

function sourceLink(key: string): HTMLAnchorElement {
  const source = sources[key];
  if (!source) throw new Error(`unknown source: ${key}`);
  const [title, url] = source;
  const link = document.createElement("a");
  link.append(title);
  link.setAttribute("href", url);
  link.setAttribute("target", "_blank");
  link.setAttribute("rel", "noopener noreferrer");
  return link;
}

/** The chapters of this page, such as `1|First chapter;5|Second chapter`. */
function chaptersOf(value: string | undefined): Chapter[] {
  return (value ?? "")
    .split(";")
    .filter((part) => part !== "")
    .map((part) => {
      const [from = "", title = ""] = part.split("|");
      return { from: Number(from), title };
    });
}

/** The chapters of the primer deck: its page keeps no data-chapters, the titles live here. */
const PRIMER_CHAPTERS = "1|Как устроена 1С;6|ИИ в разработке 1С;12|1С и ИИ с нуля";

const chapters = chaptersOf(stage.dataset.chapters ?? PRIMER_CHAPTERS);

function chapterTitle(index: number): string {
  return chapters.reduce(
    (title, chapter) => (chapter.from <= index + 1 ? chapter.title : title),
    "",
  );
}

function slideHeader(index: number): HTMLElement {
  const running = document.createElement("header");
  running.setAttribute("class", "running");
  const chapter = document.createElement("span");
  chapter.append(chapterTitle(index));
  const folio = document.createElement("span");
  folio.append(String(index + 1).padStart(2, "0") + " / " + String(slides.length));
  running.append(chapter, folio);
  return running;
}

function slideFooter(index: number): HTMLElement {
  const footer = document.createElement("footer");
  footer.setAttribute("class", "print-sources");
  footer.append("Источники", ...noteOf(index).refs.map(sourceLink));
  return footer;
}

slides.forEach((slide, index) => {
  slide.prepend(slideHeader(index));
  slide.append(slideFooter(index));
});

/** On a narrow screen the slides stand one under another and the page scrolls. */
function isList(): boolean {
  return window.matchMedia(NARROW_SCREEN).matches;
}

function addressIndex(): number {
  return slides.findIndex((slide) => "#" + slide.id === location.hash);
}

/** How much of the slide is on the screen above the buttons, from 0 to 1. */
function shareOnScreen(slide: HTMLElement): number {
  const { top, bottom } = slide.getBoundingClientRect();
  const seen = Math.min(bottom, prev.getBoundingClientRect().top) - Math.max(top, 0);
  return Math.max(seen, 0) / (bottom - top);
}

/** The slide the reader sees most of. Of several seen whole it is the one in the address, else the first. */
function scrolledIndex(): number {
  const shares = slides.map(shareOnScreen);
  const most = Math.max(...shares);
  const named = addressIndex();
  return shares[named] === most ? named : shares.indexOf(most);
}

function currentIndex(): number {
  return Math.max(isList() ? scrolledIndex() : addressIndex(), 0);
}

const shown = { index: -1 };

/** Does nothing for the same slide: a scroll fires often, and the counter is read aloud on each change. */
function showCurrent(): void {
  const current = currentIndex();
  if (current === shown.index) return;
  shown.index = current;
  slides.forEach((slide, index) => slide.classList.toggle("active", current === index));
  prev.toggleAttribute("disabled", current === 0);
  next.toggleAttribute("disabled", current === slides.length - 1);
  counter.replaceChildren(String(current + 1) + " / " + String(slides.length));
}

function syncSlide(): void {
  showCurrent();
  if (notes.open) notes.close();
}

function go(index: number): void {
  const target = slides[index];
  if (target) location.assign("#" + target.id);
}

function noteItem(key: string): HTMLLIElement {
  const item = document.createElement("li");
  item.append(sourceLink(key));
  return item;
}

function openNotes(): void {
  const current = currentIndex();
  const note = noteOf(current);
  const title = document.createElement("h2");
  title.setAttribute("id", "note-title");
  title.append("Заметки к слайду " + String(current + 1));
  const paragraph = document.createElement("p");
  paragraph.append(note.text);
  const list = document.createElement("ul");
  note.refs.forEach((key) => {
    list.append(noteItem(key));
  });
  noteText.replaceChildren(title, paragraph, list);
  notes.setAttribute("aria-labelledby", title.id);
  notes.showModal();
}

function resize(): void {
  const scale = isList()
    ? 1
    : Math.min(stage.clientWidth / SLIDE_WIDTH, stage.clientHeight / SLIDE_HEIGHT);
  stage.style.setProperty("--zoom", String(scale));
  showCurrent();
}

byId("notesButton", HTMLButtonElement).addEventListener("click", openNotes);
byId("closeNotes", HTMLButtonElement).addEventListener("click", () => {
  notes.close();
});
prev.addEventListener("click", () => {
  go(currentIndex() - 1);
});
next.addEventListener("click", () => {
  go(currentIndex() + 1);
});
window.addEventListener("keydown", (event) => {
  // The keys of a list scroll the page and the long lines of code in it.
  if (isList() || notes.open || event.altKey || event.ctrlKey || event.metaKey) return;
  switch (event.key) {
    case "ArrowRight":
    case "PageDown":
      go(currentIndex() + 1);
      break;
    case "ArrowLeft":
    case "PageUp":
      go(currentIndex() - 1);
      break;
    case "Home":
      go(0);
      break;
    case "End":
      go(slides.length - 1);
      break;
    default:
      return;
  }
  event.preventDefault();
});
window.addEventListener("hashchange", syncSlide);
window.addEventListener("scroll", () => {
  if (isList()) showCurrent();
});
/** The screen turns: the wide view takes the slide from the address, the list from the scroll.
 * Put the slide the reader last saw into the address and scroll the list to it. */
function keepShownSlide(): void {
  const slide = slides[shown.index];
  if (slide === undefined) return;
  history.replaceState(null, "", "#" + slide.id);
  if (isList()) slide.scrollIntoView();
  showCurrent();
}
window.matchMedia(NARROW_SCREEN).addEventListener("change", keepShownSlide);
new ResizeObserver(resize).observe(stage);
syncSlide();
resize();
