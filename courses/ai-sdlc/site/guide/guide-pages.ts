// Every page of the guide: the standard, the process with the AI, the questions, the installation,
// the pages of the infrastructure, and the sources.
// No files, no network.

import { type GuidePage, type Page, pageHtml } from "./components/layout.ts";
import { ai } from "./pages/ai.ts";
import { faq } from "./pages/faq.ts";
import { home } from "./pages/home.ts";
import { infra } from "./pages/infra.ts";
import { price } from "./pages/price.ts";
import { sources } from "./pages/sources.ts";
import { startPages } from "./pages/start.ts";

export const guide: readonly GuidePage[] = [home, ai, faq, ...startPages, infra, price, sources];

export function guidePages(): Page[] {
  return guide.map((page) => ({ output: page.output, html: pageHtml(page) }));
}
