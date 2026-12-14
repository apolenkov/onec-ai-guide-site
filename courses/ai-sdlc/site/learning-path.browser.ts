(() => {
  const steps = Array.from(
    document.querySelectorAll<HTMLElement>("[data-step]"),
  );
  const navigation = document.querySelector<HTMLElement>(".guide-steps");
  const [firstStep] = steps;
  if (!firstStep || !navigation) return;

  const links = Array.from(
    navigation.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'),
  );
  const downloads = document.getElementById("downloads");
  let visibleStep = firstStep;

  const hashTarget = (hash: string): HTMLElement | null => {
    try {
      return document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch {
      return null;
    }
  };

  const showStep = (target: HTMLElement | null): void => {
    const inDownloads = target !== null && !!downloads?.contains(target);
    const keepCurrentStep = inDownloads || target === navigation;
    const selected =
      target?.closest<HTMLElement>("[data-step]") ??
      (keepCurrentStep ? visibleStep : firstStep);
    for (const step of steps) step.hidden = step !== selected;
    for (const link of links) {
      if (link.hash === "#" + selected.id)
        link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    }
    visibleStep = selected;
    const files = document.getElementById("files");
    if (inDownloads && files instanceof HTMLDetailsElement) files.open = true;
    for (let parent = target; parent; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
  };

  const followLocation = (): void => {
    const target = hashTarget(location.hash);
    showStep(target);
    if (!target) return;
    if (
      target.closest("[data-step]") &&
      target.matches("[data-step], h2, .legacy-anchor")
    ) {
      const heading = visibleStep.querySelector<HTMLElement>("h2");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      navigation.scrollIntoView({ block: "start", behavior: "instant" });
    } else {
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }
  };

  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    if (!(event.target instanceof Element)) return;
    const anchor = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (anchor) showStep(hashTarget(anchor.hash));
  });
  window.addEventListener("hashchange", followLocation);
  window.addEventListener("pageshow", () =>
    showStep(hashTarget(location.hash)),
  );
  followLocation();
})();
