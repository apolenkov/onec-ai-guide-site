// Configures Stylelint for authored CSS: all standard rules except the empty-line rules and cascade order.
import type { Config } from "stylelint";

const config: Config = {
  extends: ["stylelint-config-standard"],
  rules: {
    // Turning any of these five back on adds a blank line at every counted place below, and built
    // pages are published straight from this repository, so it rewrites published files.
    // The counted places come from a probe with all five on, 25.12.2026.
    "at-rule-empty-line-before": null, // 7 places.
    "comment-empty-line-before": null, // 18 places.
    "custom-property-empty-line-before": null, // 4 places.
    "declaration-empty-line-before": null, // 8 places.
    "rule-empty-line-before": null, // 652 places.
    // Reordering selectors by specificity is a taste rewrite; the cascade order is intentional.
    "no-descending-specificity": null, // 101 places, fixing them would move rules between blocks.
    // A font variable holds names of fonts, and a name such as Inter keeps its capital letter.
    "value-keyword-case": ["lower", { ignoreProperties: ["/^--course-font-/"] }],
  },
};

export default config;
