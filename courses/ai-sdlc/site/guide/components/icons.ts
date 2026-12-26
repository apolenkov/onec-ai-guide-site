// The line icons of the guide: one weight, one grid of 24. An icon is decoration, its meaning stands in the text beside it.

const paths = {
  mail: '<path d="M3 6h18v12H3z"/><path d="m3 7 9 7 9-7"/>',
  tree: '<path d="M5 4v14h6M5 10h6"/><rect x="12" y="7" width="8" height="6"/><rect x="12" y="15" width="8" height="6"/>',
  code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  checks: '<path d="M4 6l2 2 3-3.5M4 13l2 2 3-3.5M12 7h8M12 14h8M12 20h8"/>',
  box: '<path d="M3 8l9-5 9 5v9l-9 5-9-5z"/><path d="m3 8 9 5 9-5M12 13v9"/>',
  talk: '<path d="M4 12a8 8 0 1 1 3 6.2L4 20z"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  // A figure of the chart: its lower line is closed, so a filled one has an edge all around.
  figure: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7z"/>',
  ai: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13v1.5M15 13v1.5"/>',
  right: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  left: '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
  back: '<path d="M9 15 4 10l5-5"/><path d="M4 10h10.5a5 5 0 0 1 0 10H11"/>',
  up: '<path d="M12 20V5"/><path d="m6 11 6-6 6 6"/>',
  down: '<path d="M12 4V19"/><path d="m6 13 6 6 6-6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  cross: '<path d="m6 6 12 12M18 6 6 18"/>',
  todo: '<circle cx="12" cy="12" r="7.5"/>',
  warning: '<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v5M12 17.4v.1"/>',
  terminal: '<path d="M3 5h18v14H3z"/><path d="m7 10 3 2.5L7 15M12.5 15H17"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M4 20h16"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  github:
    '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
} as const;

export type IconName = keyof typeof paths;

/** The size comes from the place: `.icon` is 1.25em unless a rule of the place says otherwise. */
export function icon(name: IconName): string {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
}

/** An icon that carries a meaning of its own: a screen reader says it. */
export function labelledIcon(name: IconName, label: string): string {
  return `<svg class="icon" viewBox="0 0 24 24" role="img" aria-label="${label}">${paths[name]}</svg>`;
}
