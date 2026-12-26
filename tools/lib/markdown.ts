// Разбор таблицы сценариев в тесте примера заказа.

/** Ячейки строки Markdown без внешних разделителей. */
export function tableCells(line: string): string[] {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}
