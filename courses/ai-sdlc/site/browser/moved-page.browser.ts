// По старому адресу выбираем новую страницу по якорю.
(() => {
  let saved = "";
  try {
    // В адресе браузер кодирует кириллицу.
    saved = decodeURIComponent(location.hash.slice(1));
  } catch {
    // При ошибке декодирования остаётся основная ссылка.
  }
  const places = Array.from(document.querySelectorAll<HTMLAnchorElement>("li[id] > a"));
  const link =
    places.find(({ parentElement }) => parentElement?.id === saved) ??
    document.querySelector<HTMLAnchorElement>("a[data-moved]");
  // При открытии с диска переход по ссылке оставляем читателю.
  if (link && /^https?:$/.test(location.protocol)) location.replace(link.href);
})();
