import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addBookmarks,
  bookmarkIds,
  composeLanding,
  libraryHtml,
  type LandingSources,
} from "./landing.ts";

test("ids of a page come in the order they appear", () => {
  assert.deepEqual(
    bookmarkIds('<h2 id="a">x</h2><p class="x" id="b"></p><a href="#c">'),
    ["a", "b"],
  );
});

test("the library lists the chapters of every topic", () => {
  const html = libraryHtml();
  assert.match(
    html,
    /<section id="library-map" aria-labelledby="library-map-title">/u,
  );
  assert.match(
    html,
    /<li><a href="docs\/sdlc-research\.html">Практики по этапам разработки<\/a><\/li>/u,
  );
});

const atlas =
  '<div id="stages-title"></div><div id="library-map"></div><div id="library-title"></div>';
const practice = '<h2 id="process-title"></h2>';
const home =
  '<a class="x" href="journey.html#stages">k</a><a href="journey.html#library">l</a><a href="practice.html#workflow">w</a><a href="practice.html#experience">e</a><a href="docs/pilot.html">p</a>';

test("an old id gets a named link after the link its fragment falls back to", () => {
  const html = addBookmarks(home, atlas, practice);
  assert.match(
    html,
    /<a class="x" href="journey\.html#stages"><span id="stages-title" data-bookmark="journey\.html#stages-title" aria-hidden="true"><\/span>k<\/a>/u,
  );
  assert.match(
    html,
    /<span id="process-title" data-bookmark="practice\.html#process-title"/u,
  );
  assert.match(
    html,
    /<span id="library-title" data-bookmark="journey\.html#library-title"/u,
  );
});

test("the library sections of the map get no old ids; ids the page has already are not repeated", () => {
  const html = addBookmarks(
    `${home}<i id="stages-title"></i>`,
    atlas,
    practice,
  );
  assert.doesNotMatch(html, /id="library-map"/u);
  assert.equal(html.match(/id="stages-title"/gu)?.length, 1);
});

test("a fallback link that the page lacks stops the build", () => {
  assert.throws(
    () => addBookmarks('<a href="journey.html#stages">k</a>', atlas, practice),
    /No named link for old bookmarks to journey\.html#library/u,
  );
});

const sources: LandingSources = {
  overview: `<body><!-- overview:figure --><!-- overview:work -->${home}</body>`,
  overviewFigure: " <i>figure</i> ",
  overviewWork: " <i>work</i> ",
  atlas: `<main><!-- atlas:chapters -->${atlas}</main>`,
  practice:
    "<!-- lesson:example --><!-- lesson:choice --><!-- lesson:project -->",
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
  assert.match(index, /<script src="legacy\.js" defer><\/script><\/body>$/u);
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
    () => composeLanding({ ...sources, lessonExample: "x".repeat(20_001) }),
    /Page exceeds 20,000 bytes: practice\.html/u,
  );
});
