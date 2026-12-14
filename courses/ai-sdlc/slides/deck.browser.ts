// Classic script of every deck page: paging, links, page numbers.
(() => {
  const stage = document.getElementById("stage");
  if (!stage) throw new Error("deck: на странице нет #stage");
  const slides = [...stage.querySelectorAll<HTMLElement>(".slide")];
  const base: Record<string, string> = {
    g: "https://apolenkov.github.io/onec-ai-guide/",
    m: "https://filerepository.1c.ru/download-file/12_20_1%D0%A1%20%D0%9D%D0%B0%D0%BF%D0%B0%D1%80%D0%BD%D0%B8%D0%BA%20-%20%D0%BE%D0%BF%D1%8B%D1%82%20%D0%B1%D0%BE%D0%BB%D1%8C%D1%88%D0%BE%D0%B3%D0%BE%20%D0%BF%D0%B8%D0%BB%D0%BE%D1%82%D0%B0%20%D0%B2%20Magnit%20Tech.pdf?fileUuid=7a7b2236-b07f-4e19-99c4-bb9bf2d2fae4",
  };
  document.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
    const m = (a.getAttribute("href") ?? "").match(/^([gm]):(.*)$/);
    if (m) a.href = (base[m[1] ?? ""] ?? "") + (m[2] ?? "");
    a.target = "_blank";
    a.rel = "noopener";
  });
  slides.forEach((s, j) => {
    const f = s.querySelector("footer");
    const pg = f && f.appendChild(document.createElement("span"));
    if (pg) pg.className = "pg";
    if (pg) pg.textContent = j + 1 + " из " + slides.length;
  });
  let i = 0;
  const fit = (): void => {
    const k = Math.min(innerWidth / 1600, innerHeight / 900);
    stage.style.transform = "translate(-50%, -50%) scale(" + k + ")";
  };
  const show = (n: number): void => {
    i = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach((s, j) => {
      s.classList.toggle("on", j === i);
      s.inert = j !== i;
    });
    history.replaceState(null, "", "#" + (i + 1));
  };
  const insideLink = (target: EventTarget | null): boolean =>
    target instanceof Element && target.closest("a") !== null;
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Enter" && insideLink(e.target)) return;
    if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) {
      e.preventDefault();
      show(i + 1);
    } else if (
      ["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)
    ) {
      e.preventDefault();
      show(i - 1);
    } else if (e.key === "Home") show(0);
    else if (e.key === "End") show(slides.length - 1);
    else if (e.code === "KeyF")
      void (document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen());
  });
  stage.addEventListener("click", (e) => {
    if (!insideLink(e.target)) show(e.shiftKey ? i - 1 : i + 1);
  });
  addEventListener("hashchange", () =>
    show((parseInt(location.hash.slice(1), 10) || 1) - 1),
  );
  addEventListener("resize", fit);
  fit();
  show((parseInt(location.hash.slice(1), 10) || 1) - 1);
})();
