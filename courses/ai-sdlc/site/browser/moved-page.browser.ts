// A former address leads to the new page: to the one its saved place has, or to the main one.
(() => {
  let saved = "";
  try {
    // A browser keeps a Russian name encoded in the address.
    saved = decodeURIComponent(location.hash.slice(1));
  } catch {
    // An address with a broken encoding names no place, so the main link stays.
  }
  const places = Array.from(document.querySelectorAll<HTMLAnchorElement>("li[id] > a"));
  const link =
    places.find(({ parentElement }) => parentElement?.id === saved) ??
    document.querySelector<HTMLAnchorElement>("a[data-moved]");
  // From a disk the reader keeps the page and follows the link.
  if (link && /^https?:$/.test(location.protocol)) location.replace(link.href);
})();
