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

  interface Origin {
    mapId: string;
    key: "stage" | "from";
    value: string;
    back?: { href: string; label: string };
  }

  function readOrigin(context: URLSearchParams): Origin | undefined {
    const stage = context.get("stage") ?? "";
    const stageTitle = stageTitles.get(stage);
    if (stageTitle) {
      return {
        mapId: `stage-${stage}`,
        key: "stage",
        value: stage,
        back: { href: `#${stage}`, label: `К этапу «${stageTitle}»` },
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

  const back = document.querySelector<HTMLAnchorElement>("[data-return-link]");
  if (origin.back && back) {
    back.href = new URL(origin.back.href, back.href).href;
    back.replaceChildren(origin.back.label);
    back.hidden = false;
  }

  // The links between chapters, and the links of the menu and the contents that lead to a chapter or a template.
  const chapterLink = /\/(?:docs|templates)\/.+\.html$/u;
  const panelLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('.course-panel a:not([href^="#"])'),
  ).filter((link) => chapterLink.test(new URL(link.href).pathname));
  const stageLinks = document.querySelectorAll<HTMLAnchorElement>("[data-stage-link]");
  [...stageLinks, ...panelLinks].forEach((link) => {
    const target = new URL(link.href);
    target.searchParams.set(origin.key, origin.value);
    link.setAttribute("href", target.href);
  });
})();
