// The two screens of the browser scenarios: a computer and a small phone with large text.

/** The text of a phone set to 160 %: every size of the site is in rem. */
export const LARGE_TEXT = "html { font-size: 160% }";

export const VIEWPORTS = [
  { width: 1440, height: 900, large: false },
  { width: 360, height: 780, large: true },
] as const;
