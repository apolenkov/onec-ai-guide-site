// Guards of landing.ts: the library of chapters and the pages made from their parts.

import assert from "node:assert/strict";
import { test } from "node:test";

import { composeLanding, type LandingSources, libraryHtml } from "./landing.ts";

test("the library lists the chapters of every topic", () => {
  const html = libraryHtml();
  assert.match(html, /<section id="library-map" aria-labelledby="library-map-title">/u);
  assert.match(
    html,
    /<li><a href="docs\/sdlc-research\.html">Практики по этапам разработки<\/a><\/li>/u,
  );
});

const atlas = '<div id="library-map"></div>';
const home = '<a href="journey.html">k</a>';

const sources: LandingSources = {
  overview: `<body><!-- overview:figure --><!-- overview:work -->${home}</body>`,
  overviewFigure: " <i>figure</i> ",
  overviewWork: " <i>work</i> ",
  atlas: `<main><!-- atlas:chapters -->${atlas}</main>`,
  practice: "<!-- lesson:example --><!-- lesson:choice --><!-- lesson:project -->",
  lessonExample: "<p>example</p>\n",
  lessonChoice: "<p>choice</p>\n",
  lessonProject: "<p>project</p>\n",
};

test("the landing page, the journey map and the practice page are made from their parts", () => {
  const pages = composeLanding(sources);
  assert.deepEqual(
    pages.map((page) => page.output),
    ["index.html", "journey.html", "practice.html"],
  );
  const [index, journey, practice] = pages.map((page) => page.html);
  assert.ok(index && journey && practice);
  assert.match(index, /<i>figure<\/i><i>work<\/i>/u);
  assert.match(journey, /<section id="library-map"/u);
  assert.equal(practice, "<p>example</p><p>choice</p><p>project</p>");
});

test("a missing mark or a page above 20 000 bytes stops the build", () => {
  assert.throws(
    () => composeLanding({ ...sources, practice: "<!-- lesson:example -->" }),
    /Missing landing placeholder: <!-- lesson:choice -->/u,
  );
  assert.throws(
    () => composeLanding({ ...sources, overview: "<body></body>" }),
    /Missing overview placeholder: figure/u,
  );
  assert.throws(
    () => composeLanding({ ...sources, atlas: "<main></main>" }),
    /Missing landing placeholder: <!-- atlas:chapters -->/u,
  );
  assert.throws(
    () => composeLanding({ ...sources, lessonExample: "x".repeat(20_001) }),
    /Page exceeds 20,000 bytes: practice\.html/u,
  );
});
