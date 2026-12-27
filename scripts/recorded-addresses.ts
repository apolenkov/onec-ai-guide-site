// Старые адреса в docs/ храним отдельно.
import type { PublishedAddresses } from "./lib/addresses.ts";
import rest from "./published-addresses.json" with { type: "json" };
import chapters from "./published-chapter-addresses.json" with { type: "json" };

const RECORDED_FILES = {
  chapters: "scripts/published-chapter-addresses.json",
  rest: "scripts/published-addresses.json",
} as const;

export const recorded: PublishedAddresses = {
  ...rest,
  pages: { ...chapters.pages, ...rest.pages },
};

/** Раскладываем адреса по файлам, отделяя страницы глав. */
export function splitRecorded(addresses: PublishedAddresses): Readonly<Record<string, object>> {
  const pages = Object.entries(addresses.pages);
  const chapterPages = pages.filter(([page]) => page.startsWith("docs/"));
  const otherPages = pages.filter(([page]) => !page.startsWith("docs/"));
  return {
    [RECORDED_FILES.chapters]: { pages: Object.fromEntries(chapterPages) },
    [RECORDED_FILES.rest]: { ...addresses, pages: Object.fromEntries(otherPages) },
  };
}
