// Page script of the deck: slides, keys, notes dialog and the sources footer for print.
// notes.js is loaded first and sets `sources` and `slideNotes` as page globals.
interface SlideNote {
  text: string;
  refs: string[];
}
declare const sources: Record<string, readonly [title: string, url: string]>;
declare const slideNotes: SlideNote[];

function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type))
    throw new Error(`#${id} is not a ${type.name}`);
  return element;
}

const stage = byId("stage", HTMLElement);
const slides = Array.from(stage.querySelectorAll<HTMLElement>(".slide"));
const prev = byId("prev", HTMLButtonElement);
const next = byId("next", HTMLButtonElement);
const counter = byId("counter", HTMLOutputElement);
const notes = byId("notes", HTMLDialogElement);
const noteText = byId("noteText", HTMLElement);
let current = 0;

function noteOf(index: number): SlideNote {
  const note = slideNotes[index];
  if (!note) throw new Error(`no notes for slide ${index + 1}`);
  return note;
}

function sourceLink(key: string): HTMLAnchorElement {
  const source = sources[key];
  if (!source) throw new Error(`unknown source: ${key}`);
  const [title, url] = source;
  const link = document.createElement("a");
  link.textContent = title;
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

slides.forEach((slide, index) => {
  const running = document.createElement("header");
  running.className = "running";
  const chapter = document.createElement("span");
  chapter.textContent =
    index < 5
      ? "Как устроена 1С"
      : index < 11
        ? "ИИ в разработке 1С"
        : "1С и ИИ с нуля";
  const folio = document.createElement("span");
  folio.textContent =
    String(index + 1).padStart(2, "0") + " / " + slides.length;
  running.append(chapter, folio);
  slide.prepend(running);

  const footer = document.createElement("footer");
  footer.className = "print-sources";
  footer.append("Источники", ...noteOf(index).refs.map(sourceLink));
  slide.append(footer);
});

function syncSlide(): void {
  current = slides.findIndex((slide) => "#" + slide.id === location.hash);
  if (current < 0) current = 0;
  slides.forEach((slide, index) =>
    slide.classList.toggle("active", current === index),
  );
  prev.disabled = current === 0;
  next.disabled = current === slides.length - 1;
  counter.textContent = current + 1 + " / " + slides.length;
  if (notes.open) notes.close();
}

function go(index: number): void {
  const target = slides[index];
  if (target) location.hash = target.id;
}

function openNotes(): void {
  const note = noteOf(current);
  const title = document.createElement("h2");
  title.id = "note-title";
  title.textContent = "Заметки к слайду " + (current + 1);
  const paragraph = document.createElement("p");
  paragraph.textContent = note.text;
  const list = document.createElement("ul");
  for (const key of note.refs) {
    const item = document.createElement("li");
    item.append(sourceLink(key));
    list.append(item);
  }
  noteText.replaceChildren(title, paragraph, list);
  notes.setAttribute("aria-labelledby", title.id);
  notes.showModal();
}

function resize(): void {
  const scale = Math.min(stage.clientWidth / 1280, stage.clientHeight / 720);
  stage.style.setProperty("--zoom", String(scale));
}

byId("notesButton", HTMLButtonElement).addEventListener("click", openNotes);
byId("closeNotes", HTMLButtonElement).addEventListener("click", () =>
  notes.close(),
);
prev.addEventListener("click", () => go(current - 1));
next.addEventListener("click", () => go(current + 1));
window.addEventListener("keydown", (event) => {
  if (notes.open || event.altKey || event.ctrlKey || event.metaKey) return;
  switch (event.key) {
    case "ArrowRight":
    case "PageDown":
      go(current + 1);
      break;
    case "ArrowLeft":
    case "PageUp":
      go(current - 1);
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
new ResizeObserver(resize).observe(stage);
syncSlide();
resize();
