// The copy buttons: they only work with a script, so a script adds them to commands, code and texts to paste.
(() => {
  /** The build marks where words may be divided; a copied text must not carry these marks. */
  const LINE_MARKS = /[\u00ad\u2060]/g;

  async function copy(text: string): Promise<string> {
    try {
      await navigator.clipboard.writeText(text);
      return "Скопировано";
    } catch {
      return "Не удалось скопировать. Выделите текст и скопируйте его вручную.";
    }
  }

  /** Commands are copied without the sign before them; code and a text to paste are copied whole. */
  function textIn(block: HTMLElement): string {
    const commands = [...block.querySelectorAll(".command")];
    const source = commands.length > 0 ? commands : [...block.querySelectorAll("code")];
    return source.map(({ textContent }) => textContent).join("\n");
  }

  function addCopyButton(block: HTMLElement): void {
    const button = document.createElement("button");
    button.setAttribute("type", "button");
    button.textContent = "Скопировать";
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    button.addEventListener("click", () => {
      status.replaceChildren("");
      void copy(textIn(block).replace(LINE_MARKS, "").trim()).then((message) => {
        status.replaceChildren(message);
      });
    });
    block.append(button, status);
  }

  document.querySelectorAll<HTMLElement>("[data-copy]").forEach(addCopyButton);
})();
