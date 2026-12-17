// Adds a visible scroll hint above code blocks that are wider than their box on narrow screens.
const HINT_CLASS = "code-scroll-hint";
const HINT_TEXT = "Код можно сдвинуть вбок";
const NARROW_QUERY = "(max-width: 700px)";
const BLOCKS_SELECTOR = "pre, .terminal";

function hintBefore(block: HTMLElement): Element | null {
  const previous = block.previousElementSibling;
  if (previous === null) return null;
  return previous.classList.contains(HINT_CLASS) ? previous : null;
}

function updateHint(block: HTMLElement, show: boolean): void {
  const hint = hintBefore(block);
  if (!show) {
    if (hint !== null) hint.remove();
    return;
  }
  if (hint !== null) return;
  const added = document.createElement("p");
  added.className = HINT_CLASS;
  added.textContent = HINT_TEXT;
  block.before(added);
}

function update(): void {
  const narrow = window.matchMedia(NARROW_QUERY).matches;
  document.querySelectorAll<HTMLElement>(BLOCKS_SELECTOR).forEach((block) => {
    const wider = block.scrollWidth > block.clientWidth + 1;
    updateHint(block, narrow && wider);
  });
}

window.addEventListener("resize", update);
update();
