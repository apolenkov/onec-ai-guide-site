// The worked example of practice.html: the manager's address and action decide the warning, the check and the result.
(() => {
  const lesson = document.querySelector(".order-demo");
  if (!lesson) return;

  const part = <T extends HTMLElement>(selector: string, type: new () => T): T => {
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
  const buttons = part("[data-demo-buttons]", HTMLElement);
  const confirm = part("[data-demo-confirm]", HTMLButtonElement);
  const cancel = part("[data-demo-cancel]", HTMLButtonElement);
  const retry = part("[data-demo-retry]", HTMLButtonElement);

  const selected = (name: string): string =>
    part(`input[name="${name}"]:checked`, HTMLInputElement).value;

  /** The check to ask the AI for and the result the manager sees. */
  interface Description {
    check: string;
    result: string;
  }

  const describeDraft = (address: string): Description => ({
    check:
      address === "empty"
        ? "Сохранить черновик с пустым адресом без предупреждения о проведении."
        : "Сохранить черновик с адресом без предупреждения.",
    result:
      address === "empty"
        ? "Черновик сохранен. Предупреждение о проведении не появляется."
        : "Черновик сохранен. Предупреждение не требуется.",
  });

  const describeResponse = (response: "confirm" | "cancel" | undefined): Description => {
    if (response === "cancel") {
      return {
        check:
          "Проверить, что после отмены новый заказ остался непроведенным и новых движений нет.",
        result: "Менеджер отменил проведение. Заказ не проведен.",
      };
    }
    if (response === "confirm") {
      return {
        check: "После подтверждения провести заказ по прежним правилам.",
        result: "Менеджер подтвердил действие. Заказ проведен без адреса.",
      };
    }
    return {
      check:
        "Взять два новых заказа. Провести первый после подтверждения и оставить второй непроведенным после отмены.",
      result: "Адрес не заполнен. Перед проведением появится предупреждение.",
    };
  };

  const describe = (
    address: string,
    action: string,
    response: "confirm" | "cancel" | undefined,
  ): Description => {
    if (action === "draft") return describeDraft(address);
    if (address === "filled") {
      return {
        check: "Провести заказ с адресом без предупреждения.",
        result: "Адрес заполнен. Заказ проводится без предупреждения.",
      };
    }
    return describeResponse(response);
  };

  function updateResult(response?: "confirm" | "cancel"): void {
    const address = selected("lesson-address");
    const action = selected("lesson-action");
    const needsConfirmation = action === "post" && address === "empty" && !response;
    outcome.setAttribute("data-state", needsConfirmation ? "warning" : "success");
    buttons.toggleAttribute("hidden", !needsConfirmation);
    retry.toggleAttribute("hidden", !response);

    const text = describe(address, action, response);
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

  fallback.toggleAttribute("hidden", true);
  controls.toggleAttribute("hidden", false);
  instruction.toggleAttribute("hidden", false);
  updateResult();
})();
