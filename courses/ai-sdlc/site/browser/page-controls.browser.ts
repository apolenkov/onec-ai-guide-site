// Controls that only work with a script, so a script adds or shows them: the copy button of a ready prompt and
// the buttons that open or close a whole group of blocks.
(() => {
  /** The build marks where words may be divided; a copied prompt must not carry these marks. */
  const LINE_MARKS = /[\u00ad\u2060]/g;
  const SPACES = /\s+/g;

  async function copy(text: string): Promise<string> {
    try {
      await navigator.clipboard.writeText(text);
      return "Скопировано";
    } catch {
      return "Не удалось скопировать. Выделите текст и скопируйте его вручную.";
    }
  }

  function addCopyButton(prompt: HTMLElement): void {
    const source = prompt.querySelector("blockquote");
    if (!source) return;
    const button = document.createElement("button");
    button.setAttribute("type", "button");
    button.textContent = "Скопировать";
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    button.addEventListener("click", () => {
      const text = source.textContent.replace(LINE_MARKS, "").replace(SPACES, " ").trim();
      status.replaceChildren("");
      void copy(text).then((message) => {
        status.replaceChildren(message);
      });
    });
    prompt.append(button, status);
  }

  function showExpandButtons(group: HTMLElement): void {
    const { expandAll = "" } = group.dataset;
    group.addEventListener("click", (event) => {
      if (!(event.target instanceof HTMLButtonElement)) return;
      const { expand } = event.target.dataset;
      document.querySelectorAll(expandAll).forEach((block) => {
        block.toggleAttribute("open", expand === "open");
      });
    });
    group.toggleAttribute("hidden", false);
  }

  document.querySelectorAll<HTMLElement>(".prompt").forEach(addCopyButton);
  document.querySelectorAll<HTMLElement>("[data-expand-all]").forEach(showExpandButtons);
})();
