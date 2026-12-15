/**
 * The page script of the decks with arrows and click: deck.browser.ts is its source, deck.js is what the page loads.
 * deck.js is not kept in git; a deck build writes it next to its page.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { toBrowserJs } from "../lib/browser.ts";

export const DECK_SOURCE = join(import.meta.dirname, "deck.browser.ts");

/** Writes deck.js of `source` into `folder`, next to the page that loads it. */
export function writeDeckScript(folder: string, source: string = DECK_SOURCE): void {
  writeFileSync(join(folder, "deck.js"), toBrowserJs(readFileSync(source, "utf8")));
}
