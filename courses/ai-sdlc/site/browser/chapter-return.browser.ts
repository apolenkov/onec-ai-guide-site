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

  const origin = readOrigin(new URLSearchParams(location.search));
  const map = document.querySelector<HTMLAnchorElement>("[data-course-map]");
  if (!origin || !map) return;
  map.hash = origin.mapId;

  const back = document.querySelector<HTMLAnchorElement>("[data-return-link]");
  if (origin.back && back) {
    back.href = new URL(origin.back.href, back.href).href;
    back.replaceChildren(origin.back.label);
    back.hidden = false;
  }

  document.querySelectorAll<HTMLAnchorElement>("[data-stage-link]").forEach((link) => {
    const target = new URL(link.href);
    target.searchParams.set(origin.key, origin.value);
    link.setAttribute("href", target.href);
  });
})();
