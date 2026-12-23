// A former address leads to the new page: to the one its saved place has, or to the main one.
(() => {
  const places = Array.from(document.querySelectorAll<HTMLAnchorElement>("li[id] > a"));
  const link =
    places.find(({ parentElement }) => `#${parentElement?.id ?? ""}` === location.hash) ??
    document.querySelector<HTMLAnchorElement>("a[data-moved]");
  // From a disk the reader keeps the page and follows the link.
  if (link && /^https?:$/.test(location.protocol)) location.replace(link.href);
})();
