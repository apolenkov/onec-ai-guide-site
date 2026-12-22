// Fits wide blocks to a narrow screen: names the cells of a table, so that its rows can stand one under another,
// and adds a visible scroll hint above the code blocks and tables that are still wider than their box.
const HINT_CLASS = "code-scroll-hint";
const NARROW_QUERY = "(width < 760px)";
const ROWS_CLASS = "table-rows";
const HINTS = [
  ["pre, .terminal", "Код можно сдвинуть вбок"],
  [".table-wrap", "Таблицу можно сдвинуть вбок"],
] as const;

/** A table that fits a phone as it is keeps its columns: it is marked as compact. */
function nameCells(table: HTMLTableElement): void {
  const head = table.tHead?.rows[0];
  if (!head) return;
  const names = Array.from(head.cells, (cell) => cell.textContent.trim());
  Array.from(table.tBodies)
    .flatMap((body) => Array.from(body.rows))
    .forEach((row) => {
      Array.from(row.cells)
        .slice(1)
        .forEach((cell, index) => {
          cell.setAttribute("data-label", names[index + 1] ?? "");
        });
    });
  table.parentElement?.classList.add(ROWS_CLASS);
}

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

document
  .querySelectorAll<HTMLTableElement>(".table-wrap:not(.compact-table) > table")
  .forEach(nameCells);
window.addEventListener("resize", update);
update();
