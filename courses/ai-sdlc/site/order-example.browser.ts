(() => {
  const lesson = document.querySelector(".order-demo");
  if (!lesson) return;

  const part = <T extends HTMLElement>(
    selector: string,
    type: new () => T,
  ): T => {
    const element = lesson.querySelector(selector);
    if (!(element instanceof type))
      throw new Error(`${selector} is not a ${type.name}`);
    return element;
  };

  const controls = part(".demo-controls", HTMLElement);
  const instruction = part("[data-demo-instruction]", HTMLElement);
  const outcome = part(".demo-result", HTMLElement);
  const fallback = part(".demo-fallback", HTMLElement);
  const result = part("[data-demo-result]", HTMLElement);
  const check = part("[data-demo-check]", HTMLElement);
  const buttons = part("[data-demo-buttons]", HTMLElement);
  const confirm = part("[data-demo-confirm]", HTMLButtonElement);
  const cancel = part("[data-demo-cancel]", HTMLButtonElement);
  const retry = part("[data-demo-retry]", HTMLButtonElement);

  const selected = (name: string): string =>
    part(`input[name="${name}"]:checked`, HTMLInputElement).value;

  function updateResult(response?: "confirm" | "cancel"): void {
    const address = selected("lesson-address");
    const action = selected("lesson-action");
    const needsConfirmation =
      action === "post" && address === "empty" && !response;
    outcome.dataset.state = needsConfirmation ? "warning" : "success";
    buttons.hidden = !needsConfirmation;
    retry.hidden = !response;

    if (action === "draft") {
      check.textContent =
        address === "empty"
          ? "Сохранить черновик с пустым адресом без предупреждения о проведении."
          : "Сохранить черновик с адресом без предупреждения.";
      result.textContent =
        address === "empty"
          ? "Черновик сохранен. Предупреждение о проведении не появляется."
          : "Черновик сохранен. Предупреждение не требуется.";
      return;
    }

    if (address === "filled") {
      check.textContent = "Провести заказ с адресом без предупреждения.";
      result.textContent =
        "Адрес заполнен. Заказ проводится без предупреждения.";
      return;
    }

    if (response === "cancel") {
      check.textContent =
        "Проверить, что после отмены новый заказ остался непроведенным и новых движений нет.";
      result.textContent = "Менеджер отменил проведение. Заказ не проведен.";
      return;
    }

    if (response === "confirm") {
      check.textContent =
        "После подтверждения провести заказ по прежним правилам.";
      result.textContent =
        "Менеджер подтвердил действие. Заказ проведен без адреса.";
      return;
    }

    check.textContent =
      "Взять два новых заказа. Провести первый после подтверждения и оставить второй непроведенным после отмены.";
    result.textContent =
      "Адрес не заполнен. Перед проведением появится предупреждение.";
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

  confirm.addEventListener("click", () => {
    updateResult("confirm");
    result.focus();
  });

  cancel.addEventListener("click", () => {
    updateResult("cancel");
    result.focus();
  });

  retry.addEventListener("click", () => {
    updateResult();
    confirm.focus();
  });

  fallback.hidden = true;
  controls.hidden = false;
  instruction.hidden = false;
  updateResult();
})();
