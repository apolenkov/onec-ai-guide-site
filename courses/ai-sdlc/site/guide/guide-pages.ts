// Every page of the guide: the standard, the process with the AI, its seven stages, the installation, the pages of a team and of
// the infrastructure, and the sources.
// No files, no network.

import { type GuidePage, type Page, pageHtml } from "./components/layout.ts";
import { adp } from "./pages/adp.ts";
import { ai } from "./pages/ai.ts";
import { home } from "./pages/home.ts";
import { infra } from "./pages/infra.ts";
import { price } from "./pages/price.ts";
import { code } from "./pages/process/code.ts";
import { delivery } from "./pages/process/delivery.ts";
import { design } from "./pages/process/design.ts";
import { requirements } from "./pages/process/requirements.ts";
import { review } from "./pages/process/review.ts";
import { support } from "./pages/process/support.ts";
import { tests } from "./pages/process/tests.ts";
import { sources } from "./pages/sources.ts";
import { startPages } from "./pages/start.ts";
import { team } from "./pages/team.ts";
import { stagePage } from "./stage-page.ts";

const stagePages = [requirements, design, code, review, tests, delivery, support];

export const guide: readonly GuidePage[] = [
  home,
  ai,
  ...stagePages.map(stagePage),
  ...startPages,
  team,
  infra,
  adp,
  price,
  sources,
];

export function guidePages(): Page[] {
  return guide.map((page) => ({ output: page.output, html: pageHtml(page) }));
}
