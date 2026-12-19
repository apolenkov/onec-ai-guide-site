// Links of the decks: "g:docs/pilot.html" is a page of the guide, "m:" the report of the Magnit Tech pilot.
// Every link of the page opens in a new tab.
(() => {
  const base: Record<string, string> = {
    g: "https://apolenkov.github.io/onec-ai-guide-site/",
    m: "https://filerepository.1c.ru/download-file/12_20_1%D0%A1%20%D0%9D%D0%B0%D0%BF%D0%B0%D1%80%D0%BD%D0%B8%D0%BA%20-%20%D0%BE%D0%BF%D1%8B%D1%82%20%D0%B1%D0%BE%D0%BB%D1%8C%D1%88%D0%BE%D0%B3%D0%BE%20%D0%BF%D0%B8%D0%BB%D0%BE%D1%82%D0%B0%20%D0%B2%20Magnit%20Tech.pdf?fileUuid=7a7b2236-b07f-4e19-99c4-bb9bf2d2fae4",
  };
  document.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
    const m = /^([gm]):(.*)$/.exec(a.getAttribute("href") ?? "");
    if (m) a.setAttribute("href", (base[m[1] ?? ""] ?? "") + (m[2] ?? ""));
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener");
  });
})();
