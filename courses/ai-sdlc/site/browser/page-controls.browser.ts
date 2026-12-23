// The copy buttons: they only work with a script, so a script adds them to commands, code and texts to paste.
// The installation also remembers the chosen system, moves between systems with the arrows and opens the step
// of the address. The page of prices counts the payback for the team of the reader.
(() => {
  const SYSTEM = "os";
  const ARROWS = "os-arrows";
  const CURRENT = "aria-current";

  /** A store may be closed to a page, such as in a private window: the page then only forgets. */
  function read(store: () => Storage, key: string): string | null {
    try {
      return store().getItem(key);
    } catch {
      return null;
    }
  }

  function keep(store: () => Storage, key: string, value: string): void {
    try {
      store().setItem(key, value);
    } catch {
      // The choice holds for this page only.
    }
  }

  /** A closed step opens when the address names a place inside it, and the name of that step takes the focus: a link
   * to a place inside a step would otherwise leave the focus nowhere. The browser may have opened the step itself. */
  function openPlace(): void {
    const place = document.getElementById(location.hash.slice(1));
    const block = place?.closest("details");
    if (!place || !block) return;
    if (!block.open) {
      block.open = true;
      place.scrollIntoView();
    }
    block.querySelector("summary")?.focus({ preventScroll: true });
  }

  /** A link to the place already in the address changes nothing, so it opens the step by itself. A link to another
   * page may end the same way: that one is left to the browser. */
  function openAgain({ target }: Event): void {
    const link = target instanceof Element ? target.closest("a") : null;
    if (link?.pathname === location.pathname && link.hash === location.hash && link.hash !== "")
      openPlace();
  }

  /** The map marks the step that is open; none while every step is closed. */
  function markOpen(): void {
    const open = document.querySelector("details.part[open] > div")?.id;
    for (const link of document.querySelectorAll(".stages a")) {
      if (link.getAttribute("href") === `#${open ?? ""}`) link.setAttribute(CURRENT, "step");
      else link.removeAttribute(CURRENT);
    }
  }

  /** The Mac stands at the address without a system: only there a remembered system leads away. */
  function setUpSystem(switcher: HTMLElement): void {
    const links = [...switcher.querySelectorAll("a")];
    const here = links.findIndex((link) => link.hasAttribute(CURRENT));
    const own = links[here]?.getAttribute("data-os") ?? "";
    const named = new URLSearchParams(location.search).get(SYSTEM);
    const asked = named ?? (own === "mac" ? read(() => localStorage, SYSTEM) : own);
    const wanted = links.find((link) => link.getAttribute("data-os") === asked);
    if (wanted && asked !== own) {
      keep(() => localStorage, SYSTEM, asked ?? own);
      location.replace(wanted.href + location.hash);
      return;
    }
    if (named !== null || own !== "mac") keep(() => localStorage, SYSTEM, own);
    const byArrows = read(() => sessionStorage, ARROWS) === "on";
    switcher.addEventListener("keydown", (event) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (way === undefined) return;
      event.preventDefault();
      keep(() => sessionStorage, ARROWS, "on");
      links[(here + way + links.length) % links.length]?.click();
    });
    addEventListener("hashchange", openPlace);
    document.addEventListener("click", openAgain);
    openPlace();
    // After an arrow the focus stays on the switch, not on the step of the address.
    if (byArrows) {
      keep(() => sessionStorage, ARROWS, "");
      links[here]?.focus();
    }
  }

  async function copy(text: string): Promise<string> {
    try {
      await navigator.clipboard.writeText(text);
      return "Скопировано";
    } catch {
      return "Не удалось скопировать. Выделите текст и скопируйте его вручную.";
    }
  }

  /** Commands are copied without the sign before them, of a change only the new line; code and a text to paste are
   * copied whole. */
  function textIn(block: HTMLElement): string {
    for (const kind of [".command", "ins"]) {
      const found = [...block.querySelectorAll(kind)];
      if (found.length > 0) return found.map(({ textContent }) => textContent).join("\n");
    }
    const code = [...block.querySelectorAll("code")];
    return code.map(({ textContent }) => textContent).join("\n");
  }

  function addCopyButton(block: HTMLElement): void {
    const button = document.createElement("button");
    button.setAttribute("type", "button");
    button.textContent = "Скопировать";
    // A screen reader lists the buttons together, so each one names its step and its block.
    const title = block.querySelector("p");
    const name = [block.closest("li")?.querySelector("h3")?.textContent, title?.textContent].filter(
      Boolean,
    );
    if (name.length > 0) button.setAttribute("aria-label", `Скопировать: ${name.join(", ")}`);
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    button.addEventListener("click", () => {
      status.replaceChildren("");
      void copy(textIn(block).trim()).then((message) => {
        status.replaceChildren(message);
      });
    });
    (title ?? block).append(button);
    block.append(status);
  }

  /** Shows or hides lines of the answer. */
  function show(section: HTMLElement, lines: string, shown: boolean): void {
    section.querySelectorAll(`output > ${lines}`).forEach((line) => {
      line.toggleAttribute("hidden", !shown);
    });
  }

  /** The hours a week that return the price for the team in the fields; a wrong number shows what to put in instead. */
  function setUpCounter(section: HTMLElement): void {
    const [people, hour] = section.querySelectorAll("input");
    if (!people || !hour) return;
    const weeks = Number(section.dataset.weeks);
    const isRight = (): boolean => people.checkValidity() && hour.checkValidity();
    const count = (): void => {
      show(section, "span:not(.ask)", isRight());
      if (!isRight()) return;
      show(section, ".ask", false);
      const [team, price] = [people.valueAsNumber, hour.valueAsNumber];
      for (const answer of section.querySelectorAll<HTMLElement>("[data-money]")) {
        const { money, moneyEach, hours, hoursEach } = answer.dataset;
        const work = Number(hours) + Number(hoursEach) * team;
        const sum = Number(money) + Number(moneyEach) * team + work * price;
        answer.textContent = (sum / (team * weeks * price)).toLocaleString("ru-RU", {
          maximumFractionDigits: 1,
        });
      }
    };
    section.addEventListener("input", count);
    // Only a finished number is called wrong, not each key on the way to it.
    section.addEventListener("change", () => {
      show(section, ".ask", !isRight());
    });
    section.removeAttribute("hidden");
    count();
  }

  document.querySelectorAll<HTMLElement>("[data-copy]").forEach(addCopyButton);
  document.querySelectorAll<HTMLElement>("details.part").forEach((part) => {
    part.addEventListener("toggle", markOpen);
  });
  document.querySelectorAll<HTMLElement>(".os-switch").forEach(setUpSystem);
  document.querySelectorAll<HTMLElement>(".counter").forEach(setUpCounter);
})();
