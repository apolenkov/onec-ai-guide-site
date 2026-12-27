// На компьютере лишние пункты уходят в «Ещё». На телефоне список раскрывается через details даже без скрипта.
(() => {
  const header = document.querySelector<HTMLElement>(".top");
  const menuFold = document.querySelector<HTMLDetailsElement>(".fold-menu");
  const moreFold = document.querySelector<HTMLDetailsElement>(".fold-more");
  const menuList = document.querySelector<HTMLElement>(".menu-list");
  const menuExtra = document.querySelector<HTMLElement>(".menu-extra");
  if (!header || !menuFold || !moreFold || !menuList || !menuExtra) return;
  // Пока скрипт измеряет строку, запасное правило CSS мешает расчёту.
  document.documentElement.dataset.menu = "js";
  const bar: HTMLElement = header;
  const line: HTMLElement = menuList;
  const extra: HTMLElement = menuExtra;
  const folds: Record<"menu" | "more", HTMLDetailsElement> = { menu: menuFold, more: moreFold };
  // Переносим сами ссылки в исходном порядке. Копии из разметки нужны только без скрипта.
  const items = [...line.children].filter((item) => item.tagName === "LI");
  extra.replaceChildren();
  const wide = matchMedia("(width >= 48rem)");

  const shown = (element: Element | null): boolean =>
    element !== null && element.getClientRects().length > 0;

  /** Возвращаем фокус кнопке, если щелчок не перевёл его на другой элемент. */
  function backTo(fold: HTMLDetailsElement): void {
    const active = document.activeElement;
    const free = active === null || active === document.body || fold.contains(active);
    if (free) fold.querySelector("summary")?.focus({ preventScroll: true });
  }

  function besideOpen(fold: HTMLDetailsElement, target: EventTarget | null): boolean {
    const summary = fold.querySelector("summary");
    // На компьютере кнопка скрыта, поэтому щелчок снаружи не должен закрывать строку меню.
    return fold.open && shown(summary) && !(target instanceof Node && fold.contains(target));
  }

  function setUp(fold: HTMLDetailsElement): void {
    // При отключённом скрипте разметка не должна сообщать неверное состояние.
    fold.querySelector("summary")?.setAttribute("aria-expanded", String(fold.open));
    fold.addEventListener("toggle", () => {
      const summary = fold.querySelector("summary");
      if (summary === null) return;
      summary.setAttribute("aria-expanded", String(fold.open));
      if (fold.open && shown(summary)) fold.querySelector("a")?.focus();
    });
  }

  /** Возвращаем только вынесенные пункты. Если переместить пункт в самой строке, он потеряет фокус клавиатуры. */
  function spread(): void {
    bar.removeAttribute("data-more");
    for (const item of items) if (item.parentElement !== line) line.append(item);
    folds.more.open = false;
  }

  function forPhone(): void {
    // Оставляем открытое меню до перехода в другой режим.
    if (folds.menu.open && !wide.matches && wasWide === true) folds.menu.open = false;
    wasWide = false;
  }

  /** На компьютере строка видна независимо от состояния details. */
  function forDesktop(): void {
    wasWide = true;
    folds.menu.open = true;
    if (line.scrollWidth <= line.clientWidth) bar.removeAttribute("data-more");
    else tuck();
  }

  /** В «Ещё» переносим только то, что не поместилось при замере. */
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
      // При переходе клавишей Tab оставляем фокус на новом элементе. Щелчок снаружи обрабатываем отдельно.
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

  // Следим за шириной панели. Сама строка не расширится, пока часть ссылок скрыта.
  const observer = new ResizeObserver(fit);
  observer.observe(line);
  observer.observe(bar);
  wide.addEventListener("change", fit);
  void document.fonts.ready.then(fit);
  fit();
})();
