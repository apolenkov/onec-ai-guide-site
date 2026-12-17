// Adds a visible scroll hint above code blocks and tables wider than their box on narrow screens.
const HINT_CLASS = "code-scroll-hint";
const NARROW_QUERY = "(max-width: 700px)";
const HINTS = [
  ["pre, .terminal", "Код можно сдвинуть вбок"],
  [".table-wrap", "Таблицу можно сдвинуть вбок"],
] as const;

function hintBefore(block: HTMLElement): Element | null {
  const previous = block.previousElementSibling;
  if (previous === null) return null;
  return previous.classList.contains(HINT_CLASS) ? previous : null;
}

function updateHint(block: HTMLElement, text: string, show: boolean): void {
  const hint = hintBefore(block);
  if (!show) {
    if (hint !== null) hint.remove();
    return;
  }
  if (hint !== null) return;
  const added = document.createElement("p");
  added.className = HINT_CLASS;
  added.textContent = text;
  block.before(added);
}

function update(): void {
  const narrow = window.matchMedia(NARROW_QUERY).matches;
  HINTS.forEach(([selector, text]) => {
    document.querySelectorAll<HTMLElement>(selector).forEach((block) => {
      const wider = block.scrollWidth > block.clientWidth + 1;
      updateHint(block, text, narrow && wider);
    });
  });
}

window.addEventListener("resize", update);
update();
