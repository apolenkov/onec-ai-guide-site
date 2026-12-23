// A former address of a chapter part leads into the chapter and keeps the section and the reading context.
(() => {
  const link = document.querySelector<HTMLAnchorElement>("a[data-moved]");
  if (!link) return;
  const target = new URL(link.href);
  target.search = location.search;
  if (location.hash) target.hash = location.hash;
  link.href = target.href;
  // From a disk the reader keeps the page and follows the link.
  if (location.protocol === "http:" || location.protocol === "https:")
    location.replace(target.href);
})();
