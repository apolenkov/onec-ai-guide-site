const stage = document.getElementById("stage");
const slides = Array.from(stage.querySelectorAll(".slide"));
const prev = document.getElementById("prev");
const next = document.getElementById("next");
const counter = document.getElementById("counter");
const notes = document.getElementById("notes");
const noteText = document.getElementById("noteText");
let current = 0;

function sourceLink(key) {
  const [title, url] = sources[key];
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
  footer.append("Источники", ...slideNotes[index].refs.map(sourceLink));
  slide.append(footer);
});

function syncSlide() {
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

function go(index) {
  if (slides[index]) location.hash = slides[index].id;
}

function openNotes() {
  const title = document.createElement("h2");
  title.id = "note-title";
  title.textContent = "Заметки к слайду " + (current + 1);
  const paragraph = document.createElement("p");
  paragraph.textContent = slideNotes[current].text;
  const list = document.createElement("ul");
  for (const key of slideNotes[current].refs) {
    const item = document.createElement("li");
    item.append(sourceLink(key));
    list.append(item);
  }
  noteText.replaceChildren(title, paragraph, list);
  notes.setAttribute("aria-labelledby", title.id);
  notes.showModal();
}

function resize() {
  const scale = Math.min(stage.clientWidth / 1280, stage.clientHeight / 720);
  stage.style.setProperty("--zoom", String(scale));
}

document.getElementById("notesButton").addEventListener("click", openNotes);
document
  .getElementById("closeNotes")
  .addEventListener("click", () => notes.close());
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
