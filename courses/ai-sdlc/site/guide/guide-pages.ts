// Every page of the guide: the process, its seven stages, the installation and the sources.
// No files, no network.

import type { Page } from "../chapters/chapter-pages.ts";
import { type GuidePage, pageHtml } from "./components/layout.ts";
import { home } from "./pages/home.ts";
import { code } from "./pages/process/code.ts";
import { delivery } from "./pages/process/delivery.ts";
import { design } from "./pages/process/design.ts";
import { requirements } from "./pages/process/requirements.ts";
import { review } from "./pages/process/review.ts";
import { support } from "./pages/process/support.ts";
import { tests } from "./pages/process/tests.ts";
import { sources } from "./pages/sources.ts";
import { start } from "./pages/start.ts";
import { stagePage } from "./stage-page.ts";

const stagePages = [requirements, design, code, review, tests, delivery, support];

const pages: readonly GuidePage[] = [home, ...stagePages.map(stagePage), start, sources];

export function guidePages(): Page[] {
  return pages.map((page) => ({ output: page.output, html: pageHtml(page) }));
}
