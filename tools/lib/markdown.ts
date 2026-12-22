// Markdown helpers shared by the course checks and the unit tests.

/** The cells of one Markdown table line, without the outer bars and the padding. */
export function tableCells(line: string): string[] {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}
