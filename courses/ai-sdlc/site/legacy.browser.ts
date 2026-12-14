// Old root fragments have static named links as a fallback.
function followBookmark(): void {
  const target = document.getElementById(location.hash.slice(1));
  const bookmark = target?.dataset.bookmark;
  if (bookmark) location.replace(bookmark);
}

window.addEventListener("hashchange", followBookmark);
followBookmark();
