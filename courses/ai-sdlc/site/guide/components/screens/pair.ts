// Two pictures side by side: what a reader does and what comes of it. On a phone they stand one under another.

import { icon } from "../icons.ts";

/** `arrow` false is for two pictures of equal rank, such as a file and a cheat sheet. */
export function pair(left: string, right: string, { arrow = true } = {}): string {
  const between = arrow ? `<span class="arrow" aria-hidden="true">${icon("right")}</span>` : "";
  return `<div class="pair${arrow ? "" : " pair-equal"}"><div>${left}</div>${between}<div>${right}</div></div>`;
}
