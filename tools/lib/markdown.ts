// Markdown helper for the unit test that reads the case table of the order-rule example.

/** The cells of one Markdown table line, without the outer bars and the padding. */
export function tableCells(line: string): string[] {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}
