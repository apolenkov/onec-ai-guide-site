// Keep the path back to the course map and, when it differs, to the reading context.
(() => {
  const stageTitles = new Map([
    ["requirements", "Требования"],
    ["design", "Проектирование"],
    ["code", "Код"],
    ["review", "Ревью"],
    ["tests", "Тесты"],
    ["delivery", "Поставка"],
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
  function readOrigin(context) {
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
  function resumeExercise(part) {
    const back = document.querySelectorAll("[data-exercise-back]");
    for (const link of back) {
      const chapter = new URL(link.href);
      chapter.pathname = chapter.pathname.replace(/(?:-\d{2})?\.html$/u, `-${part}.html`);
      chapter.hash = "";
      link.href = chapter.href;
      link.textContent = "Назад к заданию в главе";
    }
    const next = document.querySelector("[data-exercise-next]");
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
  const map = document.querySelector("[data-course-map]");
  if (!origin || !map) return;
  map.hash = origin.mapId;
  const back = document.querySelector("[data-return-link]");
  if (origin.back && back) {
    back.href = new URL(origin.back.href, back.href).href;
    back.replaceChildren(origin.back.label);
    back.hidden = false;
  }
  document.querySelectorAll("[data-stage-link]").forEach((link) => {
    const target = new URL(link.href);
    target.searchParams.set(origin.key, origin.value);
    link.setAttribute("href", target.href);
  });
})();
