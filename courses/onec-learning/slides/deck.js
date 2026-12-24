const SECOND_CHAPTER_START = 5;
const THIRD_CHAPTER_START = 11;
const SLIDE_WIDTH = 1280;
const SLIDE_HEIGHT = 720;
const NARROW_SCREEN = "(max-width: 700px)";
/** On a narrow screen the slide that crosses this line, in pixels under the buttons, is the one being read. */
const READING_LINE = 120;
function byId(id, type) {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`#${id} is not a ${type.name}`);
  return element;
}
const stage = byId("stage", HTMLElement);
const slides = Array.from(stage.querySelectorAll(".slide"));
const prev = byId("prev", HTMLButtonElement);
const next = byId("next", HTMLButtonElement);
const counter = byId("counter", HTMLOutputElement);
const notes = byId("notes", HTMLDialogElement);
const noteText = byId("noteText", HTMLElement);
if (location.search === "?from=audit") byId("auditReturn", HTMLElement).hidden = false;
function noteOf(index) {
  const note = slideNotes[index];
  if (!note) throw new Error(`no notes for slide ${String(index + 1)}`);
  return note;
}
function sourceLink(key) {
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
function chapterTitle(index) {
  if (index < SECOND_CHAPTER_START) return "Как устроена 1С";
  if (index < THIRD_CHAPTER_START) return "ИИ в разработке 1С";
  return "1С и ИИ с нуля";
}
function slideHeader(index) {
  const running = document.createElement("header");
  running.setAttribute("class", "running");
  const chapter = document.createElement("span");
  chapter.append(chapterTitle(index));
  const folio = document.createElement("span");
  folio.append(String(index + 1).padStart(2, "0") + " / " + String(slides.length));
  running.append(chapter, folio);
  return running;
}
function slideFooter(index) {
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
function isList() {
  return window.matchMedia(NARROW_SCREEN).matches;
}
/** The slide the reader has scrolled to; a short last slide never reaches the line, so the end of the page counts. */
function scrolledIndex() {
  const page = document.documentElement;
  if (window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 1)
    return slides.length - 1;
  return slides.findIndex((slide) => slide.getBoundingClientRect().bottom > READING_LINE);
}
function currentIndex() {
  const index = isList()
    ? scrolledIndex()
    : slides.findIndex((slide) => "#" + slide.id === location.hash);
  return index < 0 ? 0 : index;
}
const shown = { index: -1 };
/** Does nothing for the same slide: a scroll fires often, and the counter is read aloud on each change. */
function showCurrent() {
  const current = currentIndex();
  if (current === shown.index) return;
  shown.index = current;
  slides.forEach((slide, index) => slide.classList.toggle("active", current === index));
  prev.toggleAttribute("disabled", current === 0);
  next.toggleAttribute("disabled", current === slides.length - 1);
  counter.replaceChildren(String(current + 1) + " / " + String(slides.length));
}
function syncSlide() {
  showCurrent();
  if (notes.open) notes.close();
}
function go(index) {
  const target = slides[index];
  if (target) location.assign("#" + target.id);
}
function noteItem(key) {
  const item = document.createElement("li");
  item.append(sourceLink(key));
  return item;
}
function openNotes() {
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
function resize() {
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
new ResizeObserver(resize).observe(stage);
syncSlide();
resize();
