// The page of the infrastructure: where the code goes inside the company, three places for a workplace and the checks
// of a pilot.

import { escapeHtml } from "../../html-text.ts";
import { icon, type IconName } from "./icons.ts";

export interface Node {
  /** The place of the node in the picture: a class of styles/sections.css. */
  place: string;
  kind: "plain" | "onec" | "ai" | "person";
  icon: IconName;
  /** HTML. */
  title: string;
  text: string;
}

export function node({ place, kind, icon: sign, title, text }: Node): string {
  return `<div class="node ${place} node-${kind}">${icon(sign)}<h3>${title}</h3><p>${escapeHtml(text)}</p></div>`;
}

/** An arrow with what goes along it. `before` is HTML that only a phone shows. */
export function wire(place: string, label: string, before = ""): string {
  return `<span class="wire ${place}">${before}<small>${escapeHtml(label)}</small>${icon("right")}</span>`;
}

/** Who has what in one variant: a column for each place, an empty one has a broken edge. */
export function places(
  list: readonly (readonly [place: string, things: readonly string[]])[],
): string {
  const shown = list.map(([place, things]) => {
    const kind = things.length === 0 ? "" : ' class="mini-full"';
    const inside = things.map((thing) => `<b>${escapeHtml(thing)}</b>`).join("");
    return `<div${kind}><small>${escapeHtml(place)}</small>${inside}</div>`;
  });
  return `<div class="mini">${shown.join("")}</div>`;
}

/** Numbered checks nobody has made yet. */
export function pilot(heading: string, checks: readonly string[]): string {
  const shown = checks.map(
    (check, index) =>
      `<li class="todo"><b class="pilot-num">${String(index + 1)}</b><span>${escapeHtml(check)}</span></li>`,
  );
  return `<section class="result pilot"><h2>${escapeHtml(heading)}</h2><ul>${shown.join("")}</ul></section>`;
}
