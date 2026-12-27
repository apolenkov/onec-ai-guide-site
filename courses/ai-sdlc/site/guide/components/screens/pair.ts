import { icon } from "../icons.ts";

/** Для равноправных иллюстраций задаём arrow равным false. */
export function pair(left: string, right: string, { arrow = true } = {}): string {
  const between = arrow ? `<span class="arrow" aria-hidden="true">${icon("right")}</span>` : "";
  return `<div class="pair${arrow ? "" : " pair-equal"}"><div>${left}</div>${between}<div>${right}</div></div>`;
}
