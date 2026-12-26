import { type Os, type System, systems } from "../../start-page-systems.ts";

/** У страницы Mac в адресе нет названия системы. */
const addressOf = ({ os, output }: System): string => (os === "mac" ? `${output}?os=mac` : output);

export function osSwitch(current: Os): string {
  const links = systems.map((system) => {
    const mark = system.os === current ? ' aria-current="page"' : "";
    return `<a href="${addressOf(system)}" data-os="${system.os}"${mark}>${system.name}</a>`;
  });
  return `<nav class="os-switch" aria-label="Ваша система">${links.join("")}</nav>`;
}
