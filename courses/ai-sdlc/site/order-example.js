(() => {
  const lesson = document.querySelector(".order-demo");
  if (!lesson) return;

  const controls = lesson.querySelector(".demo-controls");
  const instruction = lesson.querySelector("[data-demo-instruction]");
  const outcome = lesson.querySelector(".demo-result");
  const fallback = lesson.querySelector(".demo-fallback");
  const result = lesson.querySelector("[data-demo-result]");
  const check = lesson.querySelector("[data-demo-check]");
  const buttons = lesson.querySelector("[data-demo-buttons]");
  const confirm = lesson.querySelector("[data-demo-confirm]");
  const cancel = lesson.querySelector("[data-demo-cancel]");
  const retry = lesson.querySelector("[data-demo-retry]");

  const selected = (name) =>
    lesson.querySelector(`input[name="${name}"]:checked`).value;

  function updateResult(response) {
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
      event.target.matches('input[name="lesson-address"]') ||
      event.target.matches('input[name="lesson-action"]')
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
