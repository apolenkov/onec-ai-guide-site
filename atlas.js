// The journey map of atlas.html: one stage is open at a time, the address says which, and the return follows it.
(() => {
  const stages = Array.from(document.querySelectorAll("details.stage"));
  if (!stages.length) return;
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
      if (stage === selected) stage.setAttribute("aria-current", "step");
      else stage.removeAttribute("aria-current");
    });
    if (mapLink) mapLink.hash = selected ? `stage-${selected.id}` : "map";
    showPosition(selected);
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
    const summary = event.target.closest("details.stage > summary");
    const selected = summary ? summary.parentElement : linkedStage(event.target);
    if (!(selected instanceof HTMLDetailsElement)) return;
    event.preventDefault();
    toggleStage(selected, summary !== null && selected.open);
  }
  document.addEventListener("click", followClick);
  window.addEventListener("hashchange", followAddress);
  followAddress();
})();
