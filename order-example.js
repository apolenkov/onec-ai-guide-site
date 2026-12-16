(() => {
  const lesson = document.querySelector(".order-demo");
  if (!lesson) return;

  const controls = lesson.querySelector(".demo-controls");
  const instruction = lesson.querySelector("[data-demo-instruction]");
  const outcome = lesson.querySelector(".demo-result");
  const fallback = lesson.querySelector(".demo-fallback");
  const result = lesson.querySelector("[data-demo-result]");
  const check = lesson.querySelector("[data-demo-check]");
  const warning = lesson.querySelector("[data-demo-warning]");

  const selected = (name) => lesson.querySelector(`input[name="${name}"]:checked`).value;

  function updateResult() {
    const address = selected("lesson-address");
    const action = selected("lesson-action");
    const needsWarning = action === "post" && address === "empty";
    outcome.dataset.state = needsWarning ? "warning" : "success";
    warning.hidden = !needsWarning;

    if (action === "draft") {
      check.textContent =
        address === "empty"
          ? "Сохранить черновик с пустым адресом без предупреждения о проведении."
          : "Сохранить черновик с адресом без предупреждения.";
      result.textContent = "Сохраняет черновик без предупреждения.";
      return;
    }

    if (address === "filled") {
      check.textContent = "Провести заказ с адресом без предупреждения.";
      result.textContent = "Проводит заказ без предупреждения.";
      return;
    }

    check.textContent =
      "На тестовой базе показать предупреждение и провести заказ без дополнительного ответа пользователя. Остальные проверки действуют как прежде.";
    result.textContent = "Предупреждает и проводит заказ без подтверждения.";
  }

  lesson.addEventListener("change", (event) => {
    if (
      event.target.matches('input[name="lesson-address"]') ||
      event.target.matches('input[name="lesson-action"]')
    ) {
      updateResult();
    }
  });

  fallback.hidden = true;
  controls.hidden = false;
  instruction.hidden = false;
  updateResult();
})();
