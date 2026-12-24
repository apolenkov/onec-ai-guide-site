// Every page of the guide: the standard, the process with the AI, the installation, the pages of the infrastructure,
// and the sources.
// No files, no network.

import { type GuidePage, type Page, pageHtml } from "./components/layout.ts";
import { adp } from "./pages/adp.ts";
import { ai } from "./pages/ai.ts";
import { home } from "./pages/home.ts";
import { infra } from "./pages/infra.ts";
import { price } from "./pages/price.ts";
import { sources } from "./pages/sources.ts";
import { startPages } from "./pages/start.ts";

export const guide: readonly GuidePage[] = [home, ai, ...startPages, infra, adp, price, sources];

export function guidePages(): Page[] {
  return guide.map((page) => ({ output: page.output, html: pageHtml(page) }));
}
