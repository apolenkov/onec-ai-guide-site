// The worked example of practice.html: the manager's address and action decide the warning, the check and the result.
(() => {
  const lesson = document.querySelector(".order-demo");
  if (!lesson) return;
  const part = (selector, type) => {
    const element = lesson.querySelector(selector);
    if (!(element instanceof type)) throw new Error(`${selector} is not a ${type.name}`);
    return element;
  };
  const controls = part(".demo-controls", HTMLElement);
  const instruction = part("[data-demo-instruction]", HTMLElement);
  const outcome = part(".demo-result", HTMLElement);
  const fallback = part(".demo-fallback", HTMLElement);
  const result = part("[data-demo-result]", HTMLElement);
  const check = part("[data-demo-check]", HTMLElement);
  const warning = part("[data-demo-warning]", HTMLElement);
  const selected = (name) => part(`input[name="${name}"]:checked`, HTMLInputElement).value;
  const describeDraft = (address) => ({
    check:
      address === "empty"
        ? "Сохранить черновик с пустым адресом без предупреждения о проведении."
        : "Сохранить черновик с адресом без предупреждения.",
    result: "Сохраняет черновик без предупреждения.",
  });
  const describe = (address, action) => {
    if (action === "draft") return describeDraft(address);
    if (address === "filled") {
      return {
        check: "Провести заказ с адресом без предупреждения.",
        result: "Проводит заказ без предупреждения.",
      };
    }
    return {
      check:
        "На тестовой базе показать предупреждение и провести заказ без дополнительного ответа пользователя. Остальные проверки действуют как прежде.",
      result: "Предупреждает и проводит заказ без подтверждения.",
    };
  };
  function updateResult() {
    const address = selected("lesson-address");
    const action = selected("lesson-action");
    const needsWarning = action === "post" && address === "empty";
    outcome.setAttribute("data-state", needsWarning ? "warning" : "success");
    warning.toggleAttribute("hidden", !needsWarning);
    const text = describe(address, action);
    check.replaceChildren(text.check);
    result.replaceChildren(text.result);
  }
  lesson.addEventListener("change", (event) => {
    if (
      event.target instanceof Element &&
      (event.target.matches('input[name="lesson-address"]') ||
        event.target.matches('input[name="lesson-action"]'))
    ) {
      updateResult();
    }
  });
  fallback.toggleAttribute("hidden", true);
  controls.toggleAttribute("hidden", false);
  instruction.toggleAttribute("hidden", false);
  updateResult();
})();
