// The seven stages of the two pages that walk through them.

import type { StageViews } from "../../components/walk.ts";
import { code } from "./code.ts";
import { delivery } from "./delivery.ts";
import { design } from "./design.ts";
import { requirements } from "./requirements.ts";
import { review } from "./review.ts";
import { support } from "./support.ts";
import { tests } from "./tests.ts";

export const stageViews: StageViews = {
  requirements,
  design,
  code,
  review,
  tests,
  delivery,
  support,
};
