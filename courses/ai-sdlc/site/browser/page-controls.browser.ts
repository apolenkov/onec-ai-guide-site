// The copy buttons: they only work with a script, so a script adds them to commands, code and texts to paste.
// The installation also remembers the chosen system, moves between systems with the arrows and opens the step
// of the address. A switch leaves the reader on the same place of the screen. The page of prices counts the
// payback for the team of the reader.
(() => {
  const SYSTEM = "os";
  const ARROWS = "os-arrows";
  const CURRENT = "aria-current";
  const PLACE = "place";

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

  /** The switch of the systems and the switch of the two pages of the scheme lead to another page.
   * The reader who switches keeps the place of the screen where he saw the switch, and everything
   * above it too: the switch of the new page is put back on the saved line of the screen. */
  function keepPlace(switcher: HTMLElement): void {
    const saved = read(() => sessionStorage, PLACE);
    if (saved !== null && saved !== "") {
      keep(() => sessionStorage, PLACE, "");
      scrollTo(0, Math.round(scrollY + switcher.getBoundingClientRect().top - Number(saved)));
    }
    switcher.addEventListener("click", (event) => {
      // Only a plain click leads away: another tab of the browser must not lose its place.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      // The chosen name loads the page again too, so it keeps the place like the other names.
      if (!link) return;
      keep(() => sessionStorage, PLACE, String(switcher.getBoundingClientRect().top));
    });
  }

  /** The click on the name of a step closes the other steps: what stood above the name must stay
   * on the screen, so the scroll of the page pays back the difference that the closing makes. */
  function holdStep({ currentTarget }: Event): void {
    if (!(currentTarget instanceof HTMLElement)) return;
    const before = currentTarget.getBoundingClientRect().top;
    requestAnimationFrame(() => {
      const delta = currentTarget.getBoundingClientRect().top - before;
      if (delta !== 0) scrollTo(0, scrollY + delta);
    });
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

  /** Draws hours on a scale as the build does: full cells for the least, light ones up to the most, and an arrow
   * when the most goes past the end. */
  function draw(scale: Element, hours: readonly number[], perHour: number): void {
    const [sure = 0, most = 0] = hours.map((value) => Math.max(1, Math.round(value * perHour)));
    const cells = [...scale.children];
    cells.forEach((cell, index) => {
      cell.classList.toggle("full", index < sure);
      cell.classList.toggle("maybe", index >= sure && index < most);
      cell.classList.toggle("more", index === cells.length - 1 && most > cells.length);
    });
  }

  /** The team of the reader: how many people and the price of their hour. */
  interface Team {
    size: number;
    price: number;
  }

  /** The hours a week that return the price of one answer to the team. */
  function hoursFor(answer: HTMLElement, { size, price }: Team, weeks: number): number {
    const { money, moneyEach, hours, hoursEach } = answer.dataset;
    const work = Number(hours) + Number(hoursEach) * size;
    const sum = Number(money) + Number(moneyEach) * size + work * price;
    return sum / (size * weeks * price);
  }

  /** Counts and draws one row again; a row counted for one team only has nothing to count. */
  function countRow(row: Element, team: Team, { weeks, perHour }: DOMStringMap): void {
    const answers = [...row.querySelectorAll<HTMLElement>("[data-money]")];
    const scale = row.querySelector(".scale");
    if (answers.length === 0 || !scale) return;
    const values = answers.map((answer) => hoursFor(answer, team, Number(weeks)));
    answers.forEach((answer, index) => {
      const hours = (values[index] ?? 0).toLocaleString("ru-RU", { maximumFractionDigits: 1 });
      answer.replaceChildren(hours);
    });
    draw(scale, values, Number(perHour));
  }

  /** Counts the rows for the team and says whose team they show. */
  function countRows(section: HTMLElement, now: Element, team: Team): void {
    for (const row of section.querySelectorAll(".payback li")) countRow(row, team, section.dataset);
    now.querySelector("[data-team]")?.replaceChildren(String(team.size));
    now.querySelector("[data-price]")?.replaceChildren(team.price.toLocaleString("ru-RU"));
  }

  /** The fields of a reader's team; a wrong number leaves the rows as they are and shows what to put in instead. */
  function setUpCounter(section: HTMLElement): void {
    const [people, hour] = section.querySelectorAll("input");
    const team = section.querySelector(".team");
    const [ask, now] = [section.querySelector(".ask"), section.querySelector(".now")];
    if (!people || !hour || !team || !ask || !now) return;
    const isRight = (): boolean => people.checkValidity() && hour.checkValidity();
    const hint = (shown: boolean): void => {
      ask.toggleAttribute("hidden", !shown);
      now.toggleAttribute("hidden", shown);
    };
    const count = (): void => {
      if (!isRight()) return;
      hint(false);
      countRows(section, now, { size: people.valueAsNumber, price: hour.valueAsNumber });
    };
    section.addEventListener("input", count);
    // Only a finished number is called wrong, not each key on the way to it.
    section.addEventListener("change", () => {
      hint(!isRight());
    });
    team.removeAttribute("hidden");
    count();
  }

  document.querySelectorAll<HTMLElement>("[data-copy]").forEach(addCopyButton);
  document.querySelectorAll<HTMLElement>("details.part").forEach((part) => {
    part.addEventListener("toggle", markOpen);
  });
  document.querySelectorAll<HTMLElement>("details.part[name] > summary").forEach((name) => {
    name.addEventListener("click", holdStep);
  });
  document.querySelectorAll<HTMLElement>(".os-switch, .switch").forEach(keepPlace);
  document.querySelectorAll<HTMLElement>(".os-switch").forEach(setUpSystem);
  document.querySelectorAll<HTMLElement>(".counter").forEach(setUpCounter);
})();
