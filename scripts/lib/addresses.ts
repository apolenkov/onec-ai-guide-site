// The addresses readers may have saved: pages with their ids, links that carry a reading context, and PDFs.
// The recorded list is scripts/published-addresses.json; an address may join it but never leaves it.
import { readFile } from "node:fs/promises";
import path from "node:path";

import { attribute, elements, parseDocument } from "./html.ts";
import { listFiles, SITE_URL } from "./site.ts";

export interface PublishedAddresses {
  /** The path of a page and every id on it. */
  readonly pages: Readonly<Record<string, readonly string[]>>;
  /** Links between pages with ?stage, ?from or ?part, from the site root. */
  readonly contextLinks: readonly string[];
  /** PDFs that used to lie on the site and are release assets now. */
  readonly pdfs: readonly string[];
}

const CONTEXT_KEYS = ["stage", "from", "part"];

function withContext(page: string, href: string): string[] {
  const url = new URL(href, new URL(page, SITE_URL));
  const isContextLink =
    url.href.startsWith(SITE_URL) && CONTEXT_KEYS.some((key) => url.searchParams.has(key));
  return isContextLink ? [decodeURI(url.href.slice(SITE_URL.length))] : [];
}

/** The addresses of the pages under root as they are now. */
export async function currentAddresses(
  root: string,
  pdfs: readonly string[],
): Promise<PublishedAddresses> {
  const pages: Record<string, readonly string[]> = {};
  const contextLinks: string[] = [];
  for (const page of await listFiles([".html"], root)) {
    const all = [...elements(parseDocument(await readFile(path.join(root, page), "utf8")))];
    pages[page] = all.flatMap((element) => attribute(element, "id") ?? []);
    const hrefs = all.flatMap((element) => attribute(element, "href") ?? []);
    contextLinks.push(...hrefs.flatMap((href) => withContext(page, href)));
  }
  return { pages, contextLinks: [...new Set(contextLinks)].sort(), pdfs };
}

function hasPlace(address: string, current: PublishedAddresses): boolean {
  const url = new URL(address, SITE_URL);
  const ids = current.pages[url.href.slice(SITE_URL.length).replace(/[?#].*$/u, "")];
  const id = decodeURIComponent(url.hash.slice(1));
  return ids !== undefined && (id === "" || ids.includes(id));
}

/** Recorded addresses that no longer lead anywhere. */
export function lostAddresses(recorded: PublishedAddresses, current: PublishedAddresses): string[] {
  const places = Object.entries(recorded.pages).flatMap(([page, ids]) => [
    page,
    ...ids.map((id) => `${page}#${id}`),
  ]);
  return [
    ...[...places, ...recorded.contextLinks].filter((address) => !hasPlace(address, current)),
    ...recorded.pdfs.filter((pdf) => !current.pdfs.includes(pdf)),
  ];
}

function union(old: readonly string[], added: readonly string[]): string[] {
  return [...new Set([...old, ...added])];
}

/** The recorded addresses, then the new ones: nothing recorded is dropped. */
export function mergedAddresses(
  recorded: PublishedAddresses,
  current: PublishedAddresses,
): PublishedAddresses {
  const added = Object.entries(current.pages).map(([page, ids]): [string, string[]] => [
    page,
    union(recorded.pages[page] ?? [], ids),
  ]);
  return {
    pages: { ...recorded.pages, ...Object.fromEntries(added) },
    contextLinks: union(recorded.contextLinks, current.contextLinks),
    pdfs: union(recorded.pdfs, current.pdfs),
  };
}
