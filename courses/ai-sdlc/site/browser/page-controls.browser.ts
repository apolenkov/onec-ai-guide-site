// Кнопки копирования добавляем только при работающем скрипте.
(() => {
  const SYSTEM = "os";
  const ARROWS = "os-arrows";
  const CURRENT = "aria-current";
  const PLACE = "place";

  /** В приватном окне хранилище может быть недоступно. */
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
      // Выбор действует до перезагрузки страницы.
    }
  }

  /** Если ссылка ведёт внутрь шага, открываем его и переводим фокус на заголовок. Браузер мог уже раскрыть шаг. */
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

  /** При повторном переходе на тот же якорь событие смены адреса не сработает. */
  function openAgain({ target }: Event): void {
    const link = target instanceof Element ? target.closest("a") : null;
    if (link?.pathname === location.pathname && link.hash === location.hash && link.hash !== "")
      openPlace();
  }

  /** Если все шаги закрыты, на карте ничего не выделяем. */
  function markOpen(): void {
    const open = document.querySelector("details.part[open] > div")?.id;
    for (const link of document.querySelectorAll(".stages a")) {
      if (link.getAttribute("href") === `#${open ?? ""}`) link.setAttribute(CURRENT, "step");
      else link.removeAttribute(CURRENT);
    }
  }

  /** Сохранённый выбор учитываем только на странице без системы в адресе (по умолчанию Mac). */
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
    // После перехода стрелкой фокус остаётся на переключателе.
    if (byArrows) {
      keep(() => sessionStorage, ARROWS, "");
      links[here]?.focus();
    }
  }

  /** При смене страницы сохраняем положение переключателя на экране. */
  function keepPlace(switcher: HTMLElement): void {
    const saved = read(() => sessionStorage, PLACE);
    if (saved !== null && saved !== "") {
      keep(() => sessionStorage, PLACE, "");
      scrollTo(0, Math.round(scrollY + switcher.getBoundingClientRect().top - Number(saved)));
    }
    switcher.addEventListener("click", (event) => {
      // При открытии новой вкладки сохраняем положение текущей.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      // Даже выбранный пункт перезагружает страницу.
      if (!link) return;
      keep(() => sessionStorage, PLACE, String(switcher.getBoundingClientRect().top));
    });
  }

  /** Компенсируем сдвиг заголовка, когда над ним сворачивается другой шаг. */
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

  /** Команды копируем без приглашения, из правки берём только новую строку. */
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
    // Программа экранного доступа может перечислить кнопки отдельно, поэтому называем шаг и блок.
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

  /** Как при сборке, закрашиваем минимум и светлым цветом показываем диапазон до максимума. */
  function draw(scale: Element, hours: readonly number[], perHour: number): void {
    const [sure = 0, most = 0] = hours.map((value) => Math.max(1, Math.round(value * perHour)));
    const cells = [...scale.children];
    cells.forEach((cell, index) => {
      cell.classList.toggle("full", index < sure);
      cell.classList.toggle("maybe", index >= sure && index < most);
      cell.classList.toggle("more", index === cells.length - 1 && most > cells.length);
    });
  }

  interface Team {
    size: number;
    price: number;
  }

  /** Сколько часов в неделю нужно сэкономить, чтобы окупить вариант. */
  function hoursFor(answer: HTMLElement, { size, price }: Team, weeks: number): number {
    const { money, moneyEach, hours, hoursEach } = answer.dataset;
    const work = Number(hours) + Number(hoursEach) * size;
    const sum = Number(money) + Number(moneyEach) * size + work * price;
    return sum / (size * weeks * price);
  }

  /** Варианты для команды фиксированного размера не пересчитываем. */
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

  function countRows(section: HTMLElement, now: Element, team: Team): void {
    for (const row of section.querySelectorAll(".payback li")) countRow(row, team, section.dataset);
    now.querySelector("[data-team]")?.replaceChildren(String(team.size));
    now.querySelector("[data-price]")?.replaceChildren(team.price.toLocaleString("ru-RU"));
  }

  /** При ошибке показываем подсказку и сохраняем предыдущий расчёт. */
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
    // Проверяем завершённое число, чтобы не мешать вводу.
    section.addEventListener("change", () => {
      hint(!isRight());
    });
    team.removeAttribute("hidden");
    count();
  }

  function movePriceSection(anchor: HTMLElement, calculator: HTMLElement): void {
    const active = document.activeElement;
    const keepFocus = active instanceof HTMLElement && calculator.contains(active);
    anchor.after(calculator);
    if (keepFocus && document.activeElement !== active) active.focus({ preventScroll: true });
  }

  /** На телефоне калькулятор виден перед вводным текстом: Tab должен идти так же. */
  function setUpPriceOrder(start: HTMLElement): void {
    const hero = start.querySelector<HTMLElement>(":scope > .hero");
    const calculator = start.querySelector<HTMLElement>(":scope > section.part");
    const title = hero?.querySelector("h1");
    if (!hero || !calculator || !title) return;
    const wide = matchMedia("(width >= 48rem)");
    const arrange = (): void => {
      const parent = wide.matches ? start : hero;
      if (calculator.parentElement === parent) return;
      movePriceSection(wide.matches ? hero : title, calculator);
    };
    wide.addEventListener("change", arrange);
    arrange();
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
  document.querySelectorAll<HTMLElement>(".price-start").forEach(setUpPriceOrder);
  document.querySelectorAll<HTMLElement>(".counter").forEach(setUpCounter);
})();
