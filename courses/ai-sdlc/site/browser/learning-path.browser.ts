// The step guide of practice.html: one step is shown at a time, the address and the links say which.
const STEP_SELECTOR = "[data-step]";

(() => {
  const steps = Array.from(document.querySelectorAll<HTMLElement>(STEP_SELECTOR));
  const navigation = document.querySelector<HTMLElement>(".guide-steps");
  const [firstStep] = steps;
  if (!firstStep || !navigation) return;

  const links = Array.from(navigation.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
  const mapLink = document.querySelector<HTMLAnchorElement>("[data-course-map]");
  const stepLabel = document.querySelector<HTMLElement>("[data-practice-step]");
  const downloads = document.getElementById("downloads");

  const visibleStep = (): HTMLElement => steps.find((step) => !step.hidden) ?? firstStep;

  const hashTarget = (hash: string): HTMLElement | null => {
    try {
      return document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch {
      return null;
    }
  };

  const inDownloads = (target: HTMLElement | null): boolean =>
    target !== null && !!downloads?.contains(target);

  // The step of the target; a target in the downloads or the step list keeps the step that is shown.
  const stepOf = (target: HTMLElement | null): HTMLElement => {
    const keepCurrentStep = inDownloads(target) || target === navigation;
    return (
      target?.closest<HTMLElement>(STEP_SELECTOR) ?? (keepCurrentStep ? visibleStep() : firstStep)
    );
  };

  const markLinks = (selected: HTMLElement): void => {
    links.forEach((link) => {
      if (link.hash === "#" + selected.id) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
  };

  const ancestorsOf = (element: HTMLElement | null): HTMLElement[] =>
    element ? [element, ...ancestorsOf(element.parentElement)] : [];

  const openAncestors = (target: HTMLElement | null): void => {
    ancestorsOf(target)
      .filter((ancestor) => ancestor instanceof HTMLDetailsElement)
      .forEach((details) => {
        details.toggleAttribute("open", true);
      });
  };

  const showStep = (target: HTMLElement | null): void => {
    const selected = stepOf(target);
    steps.forEach((step) => {
      step.toggleAttribute("hidden", step !== selected);
    });
    if (mapLink) mapLink.hash = `practice-${selected.id}`;
    if (stepLabel) {
      stepLabel.replaceChildren(
        `Шаг ${String(steps.indexOf(selected) + 1)} из ${String(steps.length)}`,
      );
    }
    markLinks(selected);
    const files = document.getElementById("files");
    if (inDownloads(target) && files instanceof HTMLDetailsElement)
      files.toggleAttribute("open", true);
    openAncestors(target);
  };

  const goToHeading = (): void => {
    const heading = visibleStep().querySelector<HTMLElement>("h2");
    if (!heading) return;
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: "start", behavior: "instant" });
  };

  const followLocation = (): void => {
    const target = hashTarget(location.hash);
    showStep(target);
    if (!target) return;
    if (target.closest(STEP_SELECTOR) && target.matches(`${STEP_SELECTOR}, h2`)) {
      goToHeading();
    } else {
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }
  };

  const isPlainClick = (event: MouseEvent): boolean =>
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey;

  document.addEventListener("click", (event) => {
    if (!isPlainClick(event) || !(event.target instanceof Element)) return;
    const anchor = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (anchor) showStep(hashTarget(anchor.hash));
  });
  // The buttons of the steps lead on; the next link of the footer would pass over the later steps.
  document
    .querySelector<HTMLElement>(".course-footer a:not([rel])")
    ?.toggleAttribute("hidden", true);
  window.addEventListener("hashchange", followLocation);
  window.addEventListener("pageshow", () => {
    showStep(hashTarget(location.hash));
  });
  followLocation();
})();
