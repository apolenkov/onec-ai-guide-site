// The journey map of atlas.html: one stage is open at a time, the address says which, and links to chapters carry the stage.
(() => {
  const stages = Array.from(document.querySelectorAll<HTMLDetailsElement>("details.stage"));
  if (!stages.length) return;

  const byId = new Map(stages.map((stage) => [stage.id, stage]));
  const navLinks = document.querySelectorAll<HTMLAnchorElement>(".stage-nav a[href^='#']");
  const position = document.getElementById("reading-position");
  const locator = position?.closest<HTMLElement>(".reader-locator");

  function markLinks(selected: HTMLDetailsElement | null | undefined): void {
    navLinks.forEach((link) => {
      if (link.hash.slice(1) === selected?.id) {
        link.setAttribute("aria-current", "step");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function showPosition(selected: HTMLDetailsElement | null | undefined): void {
    if (!position || !locator) return;
    locator.toggleAttribute("hidden", !selected);
    if (!selected) return;
    const activeLink = document.querySelector(".stage-nav [aria-current='step']");
    const phase = activeLink?.closest(".phase-group")?.querySelector("h3")?.textContent;
    const step = `Этап ${String(stages.indexOf(selected) + 1)} из ${String(stages.length)}`;
    position.replaceChildren(phase ? `${step} · ${phase}` : step);
  }

  function showStage(selected: HTMLDetailsElement | null | undefined): void {
    stages.forEach((stage) => {
      stage.toggleAttribute("open", stage === selected);
    });
    markLinks(selected);
    showPosition(selected);
  }

  function focusStage(stage: HTMLDetailsElement): void {
    stage.querySelector("summary")?.focus({ preventScroll: true });
    stage.scrollIntoView({ block: "start" });
  }

  function followAddress(): void {
    const id = location.hash.slice(1);
    const stage = byId.get(id);
    if (stage) {
      showStage(stage);
      stage.scrollIntoView({ block: "start" });
    } else {
      showStage(id === "stages" ? null : stages[0]);
    }
  }

  // A link to a chapter or a template remembers the stage it was followed from.
  function carryStage(stage: HTMLDetailsElement): void {
    stage.querySelectorAll<HTMLAnchorElement>(".stage-references a[href]").forEach((link) => {
      if (!/^(docs|templates)\//.test(link.getAttribute("href") ?? "")) return;
      const url = new URL(link.href);
      url.searchParams.set("stage", stage.id);
      link.setAttribute("href", url.href);
    });
  }

  function isPlainClick(event: MouseEvent): boolean {
    return (
      !event.defaultPrevented &&
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    );
  }

  function toggleStage(selected: HTMLDetailsElement, closing: boolean): void {
    const nextHash = closing ? "#stages" : "#" + selected.id;
    if (location.hash !== nextHash) history.pushState(null, "", nextHash);
    showStage(closing ? null : selected);
    if (!closing) focusStage(selected);
  }

  function linkedStage(target: Element): HTMLDetailsElement | undefined {
    const link = target.closest<HTMLAnchorElement>("a[href^='#']");
    return link ? byId.get(link.hash.slice(1)) : undefined;
  }

  function followClick(event: MouseEvent): void {
    if (!isPlainClick(event) || !(event.target instanceof Element)) return;
    const summary = event.target.closest("details.stage > summary");
    const selected = summary ? summary.parentElement : linkedStage(event.target);
    if (!(selected instanceof HTMLDetailsElement)) return;

    event.preventDefault();
    toggleStage(selected, summary !== null && selected.open);
  }

  stages.forEach(carryStage);
  document.addEventListener("click", followClick);
  window.addEventListener("hashchange", followAddress);
  followAddress();
})();
