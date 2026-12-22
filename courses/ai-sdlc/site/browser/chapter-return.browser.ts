// Keep the path back to the course map and, when it differs, to the reading context.
(() => {
  const stageTitles = new Map([
    ["requirements", "Требования"],
    ["design", "Проектирование"],
    ["code", "Код"],
    ["review", "Ревью"],
    ["tests", "Тесты"],
    ["delivery", "Выпуск"],
    ["support", "Сопровождение"],
  ]);
  const mapSections = new Map([
    ["overview", "sources"],
    ["summary", "summary"],
    ["tools", "tools"],
    ["team", "team"],
  ]);
  const practiceSteps = new Map([
    ["experience", "Пример заказа"],
    ["choice", "Выбор инструмента"],
    ["workflow", "Структура проекта"],
  ]);

  interface Return {
    href: string;
    label: string;
  }

  interface Origin {
    mapId: string;
    key: "stage" | "from";
    value: string;
    back?: Return;
  }

  function readOrigin(context: URLSearchParams): Origin | undefined {
    const stage = context.get("stage") ?? "";
    const stageTitle = stageTitles.get(stage);
    if (stageTitle) {
      return {
        mapId: `stage-${stage}`,
        key: "stage",
        value: stage,
        back: { href: `journey.html#${stage}`, label: `К этапу «${stageTitle}»` },
      };
    }
    const from = context.get("from") ?? "";
    const practiceStep = practiceSteps.get(from);
    if (practiceStep) {
      return {
        mapId: `practice-${from}`,
        key: "from",
        value: from,
        back: { href: `practice.html#${from}`, label: `К практике «${practiceStep}»` },
      };
    }
    const mapId = mapSections.get(from);
    return mapId ? { mapId, key: "from", value: from } : undefined;
  }

  /** Adds the link back at the end of the top bar; addresses count from the page with the contents. */
  function addReturn(map: HTMLAnchorElement, { href, label }: Return): void {
    const link = document.createElement("a");
    link.className = "course-back";
    link.dataset.returnLink = "";
    link.href = new URL(href, map.href).href;
    link.textContent = label;
    map.parentElement?.append(link);
  }

  function resumeExercise(part: string): void {
    const back = document.querySelectorAll<HTMLAnchorElement>("[data-exercise-back]");
    for (const link of back) {
      const chapter = new URL(link.href);
      chapter.pathname = chapter.pathname.replace(/(?:-\d{2})?\.html$/u, `-${part}.html`);
      chapter.hash = "";
      link.href = chapter.href;
      const chapterTitle = link.dataset.exerciseBack ?? "";
      link.textContent = `Назад к заданию в главе «${chapterTitle}», часть ${String(Number(part))}`;
    }
    const next = document.querySelector<HTMLAnchorElement>("[data-exercise-next]");
    if (next && back.length > 0 && next.getAttribute("href")?.endsWith("-example.html")) {
      const example = new URL(next.href);
      example.searchParams.set("part", part);
      next.href = example.href;
    }
  }

  const query = new URLSearchParams(location.search);
  const part = query.get("part");
  if (part && /^\d{2}$/u.test(part)) resumeExercise(part);
  const origin = readOrigin(query);
  const map = document.querySelector<HTMLAnchorElement>("[data-course-map]");
  if (!origin || !map) return;
  map.hash = origin.mapId;

  // A template returns to its exercise, a chapter to the stage or the step it was opened from.
  if (origin.back && !document.querySelector("[data-exercise-back]")) addReturn(map, origin.back);

  // Every link of the site to a chapter or a template carries the context on.
  const site = new URL(map.href);
  const chapterLink = /\/(?:docs|templates)\/.+\.html$/u;
  document.querySelectorAll<HTMLAnchorElement>('a[href]:not([href^="#"])').forEach((link) => {
    const target = new URL(link.href);
    const outside = target.protocol !== site.protocol || target.host !== site.host;
    if (outside || !chapterLink.test(target.pathname)) return;
    target.searchParams.set(origin.key, origin.value);
    link.setAttribute("href", target.href);
  });
})();
