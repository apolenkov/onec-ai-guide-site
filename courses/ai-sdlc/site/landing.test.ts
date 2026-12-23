// Guards of landing.ts: the library of chapters and the pages made from their parts.

import assert from "node:assert/strict";
import { test } from "node:test";

import { composeLanding, type LandingSources, libraryHtml } from "./landing.ts";

test("the contents list every group with the explanation under each page", () => {
  const html = libraryHtml();
  assert.match(html, /<section id="library-map" aria-labelledby="library-map-title">/u);
  assert.match(
    html,
    /<li><a id="chapter-docs-sdlc-research" href="docs\/sdlc-research\.html">Своя заявка по семи этапам<\/a><span>Кто решает на каждом этапе и какой документ остается<\/span><\/li>/u,
  );
});

const home = '<a href="journey.html">k</a>';

const sources: LandingSources = {
  overview: `<body><!-- overview:routes --><!-- overview:figure --><!-- overview:chapters -->${home}</body>`,
  overviewFigure: " <i>figure</i> ",
  atlas: "<!-- atlas:menu --><main><!-- atlas:chapters --></main><!-- atlas:footer -->",
  practice:
    "<!-- lesson:menu --><!-- lesson:example --><!-- lesson:choice --><!-- lesson:project --><!-- lesson:footer -->",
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
  assert.match(index, /<div class="routes">[\s\S]*<\/div><i>figure<\/i>/u);
  assert.match(index, /<section id="library-map"/u);
  assert.match(journey, /<a id="library-map" href="index.html#library-map">/u);
  assert.match(journey, /<span>Далее · Курс<\/span> Практика: заказ без адреса\u00A0→/u);
  assert.match(practice, /<p>example<\/p><p>choice<\/p><p>project<\/p>/u);
  assert.match(practice, /<a href="practice\.html" aria-current="page">/u);
  assert.match(practice, /<span>Далее · Курс<\/span> Своя заявка по семи этапам\u00A0→/u);
});

test("a missing mark or a page above its limit stops the build", () => {
  assert.throws(
    () => composeLanding({ ...sources, practice: "<!-- lesson:example -->" }),
    /Missing landing placeholder: <!-- lesson:choice -->/u,
  );
  assert.throws(
    () => composeLanding({ ...sources, overview: "<body></body>" }),
    /Missing landing placeholder: <!-- overview:figure -->/u,
  );
  assert.throws(
    () => composeLanding({ ...sources, atlas: "<main></main>" }),
    /Missing landing placeholder: <!-- atlas:chapters -->/u,
  );
  assert.throws(
    () => composeLanding({ ...sources, lessonExample: "x".repeat(120_001) }),
    /Page exceeds 120,000 bytes: practice\.html/u,
  );
  assert.doesNotThrow(() => composeLanding({ ...sources, lessonExample: "x".repeat(20_001) }));
  assert.throws(
    () => composeLanding({ ...sources, overview: `${sources.overview}${"x".repeat(20_000)}` }),
    /Page exceeds 20,000 bytes: index\.html/u,
  );
});
