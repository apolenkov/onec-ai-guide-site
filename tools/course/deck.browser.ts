// Browser code of the decks: arrows, click, F for full screen, the slide number in the address.
// The page loads deck.js; the build writes it from this file (tools/course/deck.ts).
// allow-cyrillic: quotes the Russian footer text the code builds. The footer of a slide shows "N из M" when #stage has the data-page-numbers attribute.
// A link inside a slide keeps its own click and Enter; slides other than the current one are inert.
// The current slide is the one marked "on": show marks it and writes its number in the address; the keys and the click read the mark.
(() => {
  const SLIDE_WIDTH = 1600;
  const SLIDE_HEIGHT = 900;
  type KeyAction = (e: KeyboardEvent) => void;
  const stage = document.getElementById("stage");
  if (!stage) throw new Error("deck.js: the page has no #stage");
  const slides = [...stage.querySelectorAll<HTMLElement>(".slide")];
  if (stage.hasAttribute("data-page-numbers")) {
    slides.forEach((s, j) => {
      const f = s.querySelector("footer");
      if (!f) return;
      const pg = f.appendChild(document.createElement("span"));
      pg.classList.add("pg");
      pg.replaceChildren(`${String(j + 1)} из ${String(slides.length)}`);
    });
  }
  const fit = (): void => {
    const k = Math.min(innerWidth / SLIDE_WIDTH, innerHeight / SLIDE_HEIGHT);
    stage.style.setProperty("transform", `translate(-50%, -50%) scale(${String(k)})`);
  };
  const addressed = (): number => (parseInt(location.hash.slice(1), 10) || 1) - 1;
  const current = (): number =>
    Math.max(
      0,
      slides.findIndex((s) => s.classList.contains("on")),
    );
  const show = (n: number): void => {
    const target = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach((s, j) => {
      s.classList.toggle("on", j === target);
      s.toggleAttribute("inert", j !== target);
    });
    history.replaceState(null, "", `#${String(target + 1)}`);
  };
  const showHash = (): void => {
    show(addressed());
  };
  const insideLink = (target: EventTarget | null): boolean =>
    target instanceof Element && target.closest("a") !== null;
  const pageForward: KeyAction = (e) => {
    e.preventDefault();
    show(current() + 1);
  };
  const pageBack: KeyAction = (e) => {
    e.preventDefault();
    show(current() - 1);
  };
  const toggleFullscreen = (): void => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  };
  const showFirst = (): void => {
    show(0);
  };
  const showLast = (): void => {
    show(slides.length - 1);
  };
  const forwardKeys = ["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"];
  const backKeys = ["ArrowLeft", "ArrowUp", "PageUp", "Backspace"];
  const keyActions = new Map<string, KeyAction>([
    ...forwardKeys.map((key): [string, KeyAction] => [key, pageForward]),
    ...backKeys.map((key): [string, KeyAction] => [key, pageBack]),
    ["Home", showFirst],
    ["End", showLast],
  ]);
  const keyAction = (e: KeyboardEvent): KeyAction | undefined =>
    keyActions.get(e.key) ?? (e.code === "KeyF" ? toggleFullscreen : undefined);
  const isSkippedKey = (e: KeyboardEvent): boolean =>
    e.metaKey || e.ctrlKey || e.altKey || (e.key === "Enter" && insideLink(e.target));
  addEventListener("keydown", (e) => {
    if (!isSkippedKey(e)) keyAction(e)?.(e);
  });
  stage.addEventListener("click", (e) => {
    if (!insideLink(e.target)) show(current() + (e.shiftKey ? -1 : 1));
  });
  addEventListener("hashchange", showHash);
  addEventListener("resize", fit);
  fit();
  showHash();
})();
