// The bar of the menu. On a computer what does not fit in the line of names moves under the more
// button and comes back as the width of the window or the size of the text changes. A phone opens
// the list as a details element by itself; this script adds what the standard asks of it: the mark
// of an open list, the focus when it opens and when it closes, Esc, the click beside the list and
// the focus that walks past its last name.
(() => {
  const header = document.querySelector<HTMLElement>(".top");
  const menuFold = document.querySelector<HTMLDetailsElement>(".fold-menu");
  const moreFold = document.querySelector<HTMLDetailsElement>(".fold-more");
  const menuList = document.querySelector<HTMLElement>(".menu-list");
  const menuExtra = document.querySelector<HTMLElement>(".menu-extra");
  if (!header || !menuFold || !moreFold || !menuList || !menuExtra) return;
  // The styles keep a spare way to shorten the line for a browser without scripts; with this script
  // the line is measured, and the spare way must stand aside.
  document.documentElement.dataset.menu = "js";
  // The bar and its parts, known to be here: the functions below work with these.
  const bar: HTMLElement = header;
  const line: HTMLElement = menuList;
  const extra: HTMLElement = menuExtra;
  const folds: Record<"menu" | "more", HTMLDetailsElement> = { menu: menuFold, more: moreFold };
  // The six names in their order; the list under the more button held copies in the markup, but
  // this script moves the names themselves and needs no copies.
  const items = [...line.children].filter((item) => item.tagName === "LI");
  extra.replaceChildren();
  const wide = matchMedia("(width >= 48rem)");

  /** Whether the element takes a place on the screen: a button at rest is not asked about. */
  const shown = (element: Element | null): boolean =>
    element !== null && element.getClientRects().length > 0;

  /** The button of a closed list takes the focus back, unless the click gave it to another control. */
  function backTo(fold: HTMLDetailsElement): void {
    const active = document.activeElement;
    const free = active === null || active === document.body || fold.contains(active);
    if (free) fold.querySelector("summary")?.focus({ preventScroll: true });
  }

  /** Whether a click fell beside an open list whose button lives on the screen. */
  function besideOpen(fold: HTMLDetailsElement, target: EventTarget | null): boolean {
    const summary = fold.querySelector("summary");
    // A list whose button rests (the line on a computer) is not closed by a click beside it.
    return fold.open && shown(summary) && !(target instanceof Node && fold.contains(target));
  }

  /** A list that opens takes the focus into itself, and both states mark themselves. */
  function setUp(fold: HTMLDetailsElement): void {
    // The markup says nothing about the state: only this script, which knows it, puts the mark.
    fold.querySelector("summary")?.setAttribute("aria-expanded", String(fold.open));
    fold.addEventListener("toggle", () => {
      const summary = fold.querySelector("summary");
      if (summary === null) return;
      summary.setAttribute("aria-expanded", String(fold.open));
      if (fold.open && shown(summary)) fold.querySelector("a")?.focus();
    });
  }

  /** All names stand in the line again, and both lists are closed: the width is asked anew.
     The more button steps aside before the measure, and a name that already stands in the line is
     not touched: moving a node throws the keyboard focus out of the menu. */
  function spread(): void {
    bar.removeAttribute("data-more");
    for (const item of items) if (item.parentElement !== line) line.append(item);
    folds.more.open = false;
  }

  /** A phone: the list lives under its own button; a closed line has no more button here. */
  function forPhone(): void {
    // A list that a reader has just opened stays open; only a window that grew from the other
    // width closes what belongs to the other width.
    if (folds.menu.open && !wide.matches && wasWide === true) folds.menu.open = false;
    wasWide = false;
  }

  /** A computer: the bar shows the line whether the details is open or not, so it stays open. */
  function forDesktop(): void {
    wasWide = true;
    folds.menu.open = true;
    if (line.scrollWidth <= line.clientWidth) bar.removeAttribute("data-more");
    else tuck();
  }

  /** Names that do not fit the line stand under the more button; the line is measured, not guessed. */
  function tuck(): void {
    bar.setAttribute("data-more", "");
    let moved = 0;
    for (let at = items.length - 1; at >= 0 && line.scrollWidth > line.clientWidth; at -= 1) {
      const item = items[at];
      if (item === undefined) break;
      extra.prepend(item);
      moved += 1;
    }
    if (moved === 0) bar.removeAttribute("data-more");
  }

  let wasWide: boolean | null = null;

  /** The whole fit of the line: one of the two widths governs it. */
  function fit(): void {
    spread();
    if (wide.matches) forDesktop();
    else forPhone();
  }

  setUp(folds.menu);
  setUp(folds.more);

  addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    for (const fold of Object.values(folds)) {
      const summary = fold.querySelector("summary");
      if (fold.open && summary !== null && shown(summary)) {
        event.preventDefault();
        fold.open = false;
        summary.focus();
      }
    }
  });

  addEventListener("click", ({ target }) => {
    for (const kind of ["menu", "more"] as const) {
      if (besideOpen(folds[kind], target)) {
        backTo(folds[kind]);
        folds[kind].open = false;
      }
    }
  });

  addEventListener("focusout", (event) => {
    for (const fold of Object.values(folds)) {
      const summary = fold.querySelector("summary");
      // A focus that walks out of an open list closes it: the reader has left the last name
      // behind. The focus keeps its new place on the page, the button does not take it back.
      // A click beside the list brings no new target here: it stays to the click above, which
      // closes the list and returns the focus to the button.
      if (
        fold.open &&
        shown(summary) &&
        event.target instanceof Node &&
        fold.contains(event.target) &&
        event.relatedTarget instanceof Node &&
        !fold.contains(event.relatedTarget)
      )
        fold.open = false;
    }
  });

  // The line alone does not grow when the window widens again: it fits its names to the room it
  // was given. The bar follows the window, so names under the more button are asked to come back.
  const observer = new ResizeObserver(fit);
  observer.observe(line);
  observer.observe(bar);
  wide.addEventListener("change", fit);
  void document.fonts.ready.then(fit);
  fit();
})();
