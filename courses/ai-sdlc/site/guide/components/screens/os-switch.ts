// The choice of the system on the installation: three pages of one view and links between them, so it works without a
// script. The script of page-controls remembers the choice and moves with the arrows.

import { type Os, type System, systems } from "../../start-page-systems.ts";

/** The Mac stands at the address without a system, so its link says that the reader chose it. */
const addressOf = ({ os, output }: System): string => (os === "mac" ? `${output}?os=mac` : output);

export function osSwitch(current: Os): string {
  const links = systems.map((system) => {
    const mark = system.os === current ? ' aria-current="page"' : "";
    return `<a href="${addressOf(system)}" data-os="${system.os}"${mark}>${system.name}</a>`;
  });
  return `<nav class="os-switch" aria-label="Ваша система">${links.join("")}</nav>`;
}
