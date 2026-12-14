// The way back from a chapter: to the stage of the journey map or to the overview page it was opened from.
const stageTitles = new Map([
  ["requirements", "Требования"],
  ["design", "Проектирование"],
  ["code", "Код"],
  ["review", "Ревью"],
  ["tests", "Тесты"],
  ["delivery", "Поставка"],
  ["support", "Сопровождение"],
]);

const context = new URLSearchParams(location.search);
const stage = context.get("stage");
const stageTitle = stage === null ? undefined : stageTitles.get(stage);
const from = context.get("from");
const returnLinks = document.querySelectorAll<HTMLAnchorElement>("[data-return-link]");
const stageLinks = document.querySelectorAll<HTMLAnchorElement>("[data-stage-link]");

if (stage !== null && stageTitle !== undefined) {
  returnLinks.forEach((link) => {
    link.hash = stage;
    link.textContent = `← К этапу "${stageTitle}"`;
  });
  stageLinks.forEach((link) => {
    const target = new URL(link.href);
    target.searchParams.set("stage", stage);
    link.href = target.href;
  });
} else if (from === "overview" || from === "team") {
  const team = from === "team";
  returnLinks.forEach((link) => {
    link.href = new URL(team ? "index.html#team" : "index.html#sources", link.href).href;
    link.textContent = team ? "← К работе команды на главной" : "← К источникам на главной";
  });
  stageLinks.forEach((link) => {
    const target = new URL(link.href);
    target.searchParams.set("from", from);
    link.href = target.href;
  });
}
