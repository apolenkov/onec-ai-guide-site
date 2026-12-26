/** На телефоне увеличиваем базовый шрифт до 160 %, размеры сайта заданы в rem. */
export const LARGE_TEXT = "html { font-size: 160% }";

export const VIEWPORTS = [
  { width: 1440, height: 900, large: false },
  { width: 360, height: 780, large: true },
] as const;
