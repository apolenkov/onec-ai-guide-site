// The first step of practice.html: the reader picks an address and an action, answers what 1C does and only then
// sees the expected behavior. The second task is to find the wrong line in an answer of the assistant.
(() => {
  const lesson = document.querySelector(".order-demo");
  if (!lesson) return;

  const part = <T extends HTMLElement>(selector: string, type: new () => T): T => {
    const element = lesson.querySelector(selector);
    if (!(element instanceof type)) throw new Error(`${selector} is not a ${type.name}`);
    return element;
  };

  const ANSWER = "lesson-answer";
  const controls = part(".demo-controls", HTMLElement);
  const instruction = part("[data-demo-instruction]", HTMLElement);
  const outcome = part(".demo-result", HTMLElement);
  const fallback = part(".demo-fallback", HTMLElement);
  const result = part("[data-demo-result]", HTMLElement);
  const check = part("[data-demo-check]", HTMLElement);
  const warning = part("[data-demo-warning]", HTMLElement);
  const question = part("[data-demo-prompt]", HTMLElement);
  const verdict = part("[data-demo-verdict]", HTMLElement);
  const why = part("[data-demo-why]", HTMLElement);
  const errorVerdict = part("[data-error-verdict]", HTMLElement);

  const selected = (name: string): string =>
    part(`input[name="${name}"]:checked`, HTMLInputElement).value;

  /** The chosen radio of a question that may still have no answer. */
  const chosen = (name: string): HTMLInputElement | null => {
    const input = lesson.querySelector(`input[name="${name}"]:checked`);
    return input instanceof HTMLInputElement ? input : null;
  };

  /** The right answer, why it is right, the check to ask the AI for and what the manager sees. */
  interface Description {
    answer: "silent" | "warning";
    why: string;
    check: string;
    result: string;
  }

  const describeDraft = (address: string): Description => ({
    answer: "silent",
    why: "Правило предупреждает только при проведении, а черновик не проводят.",
    check:
      address === "empty"
        ? "Сохранить черновик с пустым адресом без предупреждения о проведении."
        : "Сохранить черновик с адресом без предупреждения.",
    result: "Сохраняет черновик без предупреждения.",
  });

  const describe = (address: string, action: string): Description => {
    if (action === "draft") return describeDraft(address);
    if (address === "filled") {
      return {
        answer: "silent",
        why: "Адрес заполнен, предупреждать не о чем.",
        check: "Провести заказ с адресом без предупреждения.",
        result: "Проводит заказ без предупреждения.",
      };
    }
    return {
      answer: "warning",
      why: "Заказчик выбрал сообщение без остановки: менеджеру не нужно отвечать.",
      check:
        "На тестовой базе показать предупреждение и провести заказ без дополнительного ответа пользователя. Остальные проверки действуют как прежде.",
      result: "Предупреждает и проводит заказ без подтверждения.",
    };
  };

  function showResult(answer: string): void {
    const address = selected("lesson-address");
    const action = selected("lesson-action");
    const text = describe(address, action);
    const needsWarning = text.answer === "warning";
    outcome.setAttribute("data-state", needsWarning ? "warning" : "success");
    warning.toggleAttribute("hidden", !needsWarning);
    verdict.replaceChildren(answer === text.answer ? "Верно." : "Не так. Правильный ответ:");
    result.replaceChildren(text.result);
    why.replaceChildren(text.why);
    check.replaceChildren(text.check);
  }

  /** The expected behavior stays hidden until the reader has answered. */
  function showAnswer(): void {
    const answer = chosen(ANSWER);
    outcome.toggleAttribute("hidden", answer === null);
    question.toggleAttribute("hidden", answer !== null);
    if (answer) showResult(answer.value);
  }

  /** A new address or action is a new question: the earlier answer is taken back. */
  function askAgain(): void {
    const answer = chosen(ANSWER);
    if (answer) answer.checked = false;
    showAnswer();
  }

  function judgeLine(): void {
    errorVerdict.replaceChildren(
      chosen("lesson-error")?.value === "wrong"
        ? "Верно: эта строка требует подтверждения, а заказ должен проводиться без ответа менеджера."
        : "Не эта строка: она не спрашивает подтверждения. Попробуйте еще раз.",
    );
  }

  const reactions: readonly (readonly [name: string, react: () => void])[] = [
    ["lesson-address", askAgain],
    ["lesson-action", askAgain],
    [ANSWER, showAnswer],
    ["lesson-error", judgeLine],
  ];

  lesson.addEventListener("change", (event) => {
    const { target } = event;
    if (!(target instanceof Element)) return;
    reactions.find(([name]) => target.matches(`input[name="${name}"]`))?.[1]();
  });

  fallback.toggleAttribute("hidden", true);
  controls.toggleAttribute("hidden", false);
  instruction.toggleAttribute("hidden", false);
  showAnswer();
})();
