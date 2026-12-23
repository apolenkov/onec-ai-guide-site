// The journey map of atlas.html: one stage is open at a time, the address says which, and the return follows it.
(() => {
  const stages = Array.from(document.querySelectorAll("details.stage"));
  if (!stages.length) return;
  const CURRENT = "aria-current";
  const byId = new Map(stages.map((stage) => [stage.id, stage]));
  const mapLink = document.querySelector("[data-course-map]");
  const stageStep = document.querySelector("[data-stage-step]");
  const position = document.getElementById("reading-position");
  const locator = position?.closest(".reader-locator");
  function stageStepText(selected) {
    return `Этап ${String(stages.indexOf(selected) + 1)} из ${String(stages.length)}`;
  }
  function updateStageStep(selected) {
    stageStep?.replaceChildren(selected ? stageStepText(selected) : "Все этапы");
  }
  function showPosition(selected) {
    updateStageStep(selected);
    if (!position || !locator) return;
    locator.toggleAttribute("hidden", !selected);
    if (!selected) return;
    const phase = selected.dataset.phase;
    const step = stageStepText(selected);
    position.replaceChildren(phase ? `${step} · ${phase}` : step);
  }
  function showStage(selected) {
    stages.forEach((stage) => {
      stage.toggleAttribute("open", stage === selected);
      if (stage === selected) stage.setAttribute(CURRENT, "step");
      else stage.removeAttribute(CURRENT);
    });
    if (mapLink) mapLink.hash = selected ? `stage-${selected.id}` : "map";
    showPosition(selected);
  }
  function showAll(open) {
    stages.forEach((stage) => {
      stage.toggleAttribute("open", open);
      stage.removeAttribute(CURRENT);
    });
    if (mapLink) mapLink.hash = "map";
    showPosition(null);
  }
  /** The buttons over the list open or close all seven stages at once. */
  function showAllButtons() {
    const group = document.querySelector("[data-stage-all]");
    group?.addEventListener("click", (event) => {
      if (!(event.target instanceof HTMLElement)) return;
      const { expand } = event.target.dataset;
      if (expand) showAll(expand === "open");
    });
    group?.toggleAttribute("hidden", false);
  }
  function focusStage(stage) {
    stage.querySelector("summary")?.focus({ preventScroll: true });
    stage.scrollIntoView({ block: "start" });
  }
  function followAddress() {
    const id = location.hash.slice(1);
    const stage = byId.get(id);
    if (stage) {
      showStage(stage);
      stage.scrollIntoView({ block: "start" });
    } else {
      showStage(id === "stages" ? null : stages[0]);
    }
  }
  function isPlainClick(event) {
    return (
      !event.defaultPrevented &&
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    );
  }
  /** The stage a click is about and whether the click closes it; other clicks stay with the browser. */
  function clickedStage(target) {
    const summary = target.closest("details.stage > summary");
    // With several stages open a summary closes or opens only its own stage, as the browser does.
    if (summary && stages.filter((stage) => stage.open).length > 1) return undefined;
    const stage = summary ? summary.parentElement : linkedStage(target);
    if (!(stage instanceof HTMLDetailsElement)) return undefined;
    return [stage, summary !== null && stage.open];
  }
  function toggleStage(selected, closing) {
    const nextHash = closing ? "#stages" : "#" + selected.id;
    if (location.hash !== nextHash) history.pushState(null, "", nextHash);
    showStage(closing ? null : selected);
    if (!closing) focusStage(selected);
  }
  function linkedStage(target) {
    const link = target.closest("a[href^='#']");
    return link ? byId.get(link.hash.slice(1)) : undefined;
  }
  function followClick(event) {
    if (!isPlainClick(event) || !(event.target instanceof Element)) return;
    const clicked = clickedStage(event.target);
    if (!clicked) return;
    event.preventDefault();
    toggleStage(...clicked);
  }
  document.addEventListener("click", followClick);
  window.addEventListener("hashchange", followAddress);
  followAddress();
  showAllButtons();
})();
