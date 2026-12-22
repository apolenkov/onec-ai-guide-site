// Real Poppler distinguishes invisible text from an empty content stream.
const OFFSET_WIDTH = 10;
export function twoPages(second: string, first = "First"): string {
  const stream = (body: string) =>
    `<< /Length ${String(body.length)} >>\nstream\n${body}\nendstream`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] /MediaBox [0 0 612 792] /Resources << /Font << /F 5 0 R >> >> >>",
    "<< /Type /Page /Parent 2 0 R /Contents 6 0 R >>",
    "<< /Type /Page /Parent 2 0 R /Contents 7 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    stream("BT /F 24 Tf 72 720 Td (" + first + ") Tj ET"),
    stream(second),
  ];
  const chunks = objects.map((body, i) => `${String(i + 1)} 0 obj\n${body}\nendobj\n`);
  const header = "%PDF-1.4\n";
  const offsets = chunks.map(
    (_, i) =>
      String(header.length + chunks.slice(0, i).join("").length).padStart(OFFSET_WIDTH, "0") +
      " 00000 n \n",
  );
  const pdf = header + chunks.join("");
  return (
    pdf +
    "xref\n0 8\n0000000000 65535 f \n" +
    offsets.join("") +
    `trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n${String(pdf.length)}\n%%EOF\n`
  );
}
