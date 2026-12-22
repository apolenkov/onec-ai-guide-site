// Writes a one-page PDF with the given lines, so a test can have an edition without its heading.

// The cross-reference table of a PDF holds offsets of this width.
const OFFSET_DIGITS = 10;

interface SmallPdf {
  readonly title: string;
  readonly lines: readonly string[];
}

/** The bytes of a PDF; the lines and the title are Latin text without parentheses. */
export function smallPdf({ title, lines }: SmallPdf): string {
  const text = lines.map((line) => `(${line}) Tj T*`).join(" ");
  const content = `BT /F1 12 Tf 14 TL 50 700 Td ${text} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${String(content.length)} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Title (${title}) >>`,
  ].map((body, index) => `${String(index + 1)} 0 obj\n${body}\nendobj\n`);
  const header = "%PDF-1.4\n";
  const offsets = objects.map((_, index) => (header + objects.slice(0, index).join("")).length);
  const rows = offsets
    .map((offset) => `${String(offset).padStart(OFFSET_DIGITS, "0")} 00000 n \n`)
    .join("");
  const size = String(objects.length + 1);
  const start = String((header + objects.join("")).length);
  return `${header}${objects.join("")}xref\n0 ${size}\n0000000000 65535 f \n${rows}trailer\n<< /Size ${size} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${start}\n%%EOF\n`;
}
