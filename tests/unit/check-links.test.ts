// Проверяем ссылки и якоря на искусственных примерах сайтов.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import { checkLinks } from "../../scripts/check-links.ts";
import {
  decodeEntities,
  listFiles,
  REPOSITORY_URL,
  SITE_URL,
  toPosix,
} from "../../scripts/lib/site.ts";

type SiteFiles = Readonly<Record<string, string>>;

const roots: string[] = [];
after(() => Promise.all(roots.map((root) => rm(root, { recursive: true, force: true }))));

async function siteWith(files: SiteFiles): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), "check-links-"));
  roots.push(root);
  for (const [name, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await writeFile(path.join(root, name), text);
  }
  return root;
}

const page = (body: string): string =>
  `<!doctype html><html lang="ru"><head><title>t</title></head><body>\n${body}\n</body></html>`;
const target = page(
  '<h2 id="rules">Rules</h2><a name="old-anchor"></a><meta name="viewport"><input name="address">',
);

async function errorsFor(link: string): Promise<string[]> {
  const root = await siteWith({ "docs/target.html": target, "index.html": page(link) });
  return (await checkLinks(root)).errors;
}

async function singleError(link: string): Promise<string> {
  const [error] = await errorsFor(link);
  assert.ok(error);
  return error;
}

test("a link to an existing file and id passes", async () => {
  assert.deepEqual(await errorsFor('<a href="docs/target.html#rules">ok</a>'), []);
});

test("an <a name> anchor is a valid fragment", async () => {
  assert.deepEqual(await errorsFor('<a href="docs/target.html#old-anchor">ok</a>'), []);
});

const NON_FRAGMENT_ATTRIBUTES = [
  ["<meta name>", "viewport"],
  ["<input name>", "address"],
] as const;

for (const [name, fragment] of NON_FRAGMENT_ATTRIBUTES) {
  test(`${name} is not a fragment target`, async () => {
    const error = await singleError(`<a href="docs/target.html#${fragment}">x</a>`);
    assert.match(
      error,
      new RegExp(`^index\\.html:2 .*\\n  missing fragment #${fragment} in docs/target\\.html$`),
    );
  });
}

test("a missing file is reported with its source line", async () => {
  const error = await singleError('<a href="docs/gone.html">x</a>');
  assert.match(error, /^index\.html:2 docs\/gone\.html\n {2}missing file docs\/gone\.html$/);
});

test("a link inside <noscript> is checked", async () => {
  const error = await singleError('<noscript><a href="docs/gone.html">x</a></noscript>');
  assert.match(error, /^index\.html:2 docs\/gone\.html\n {2}missing file/);
});

test("a link inside an HTML comment is ignored", async () => {
  assert.deepEqual(await errorsFor('<!-- <a href="docs/gone.html">x</a> -->'), []);
});

test("malformed percent-encoding is reported, not thrown", async () => {
  const error = await singleError('<a href="docs/%zz.html">x</a>');
  assert.match(error, /malformed percent-encoding/);
});

test("a root-relative link is reported", async () => {
  const error = await singleError('<a href="/docs/target.html">x</a>');
  assert.match(error, /root-relative/);
});

test("a link to the published site is checked against local files", async () => {
  assert.deepEqual(await errorsFor(`<a href="${SITE_URL}docs/target.html#rules">ok</a>`), []);
  const error = await singleError(`<a href="${SITE_URL}docs/gone.html">x</a>`);
  assert.match(error, /missing file docs\/gone\.html/);
});

test("a link to a file of this repository on GitHub is checked against local files", async () => {
  const root = await siteWith({
    "examples/rule/README.md": "# Rule",
    "tests/one.mjs": "",
    "index.html": page(
      `<a href="${REPOSITORY_URL}tree/main/examples/rule">ok</a> ` +
        `<a href="${REPOSITORY_URL}tree/main/tests">dir</a> ` +
        `<a href="${REPOSITORY_URL}blob/main/index.html#L2">line</a> ` +
        `<a href="${REPOSITORY_URL}blob/main/examples/gone.os">x</a>`,
    ),
  });
  const { errors } = await checkLinks(root);
  assert.deepEqual(errors, [
    `index.html:2 ${REPOSITORY_URL}blob/main/examples/gone.os\n  missing file examples/gone.os`,
  ]);
});

test("paths use / on every system", async () => {
  assert.equal(toPosix("docs\\decision.pdf", "\\"), "docs/decision.pdf");
  const root = await siteWith({ "docs/a.html": page("<p>a</p>"), "index.html": page("<p>i</p>") });
  assert.deepEqual(await listFiles([".html"], root), ["docs/a.html", "index.html"]);
});

test("external links are not checked and not counted as checked", async () => {
  const root = await siteWith({
    "index.html": page(
      '<a href="https://example.com/gone">x</a> <a href="mailto:a@example.com">m</a> ' +
        '<a href="#top">t</a><span id="top"></span>',
    ),
  });
  assert.deepEqual(await checkLinks(root), { errors: [], checked: 1, external: 2, files: 1 });
});

test("a Markdown link to a directory opens its README.md, an HTML link does not", async () => {
  const root = await siteWith({
    "examples/rule/README.md": "# Rule",
    "README.md": "[rule](examples/rule/)",
    "index.html": page('<a href="examples/rule/">x</a>'),
  });
  const { errors } = await checkLinks(root);
  assert.deepEqual(errors, ["index.html:2 examples/rule/\n  missing file examples/rule/"]);
});

test("a Markdown directory link uses README.md when index.html also exists", async () => {
  const root = await siteWith({
    "docs/README.md": "# Docs\n## Readme section",
    "docs/index.html": page('<h2 id="page-section">Page</h2>'),
    "README.md": "[docs](docs/#readme-section)",
    "index.html": page('<a href="docs/#page-section">page</a>'),
  });
  assert.deepEqual((await checkLinks(root)).errors, []);
});

test("a Markdown link to the published site opens index.html, not README.md", async () => {
  const root = await siteWith({
    "docs/README.md": "# Docs\n## Readme section",
    "docs/index.html": page('<h2 id="page-section">Page</h2>'),
    "README.md": [
      `[page](${SITE_URL}docs/#page-section)`,
      `[readme](${SITE_URL}docs/#readme-section)`,
    ].join("\n"),
  });
  const { errors } = await checkLinks(root);
  assert.deepEqual(errors, [
    `README.md:2 ${SITE_URL}docs/#readme-section\n  missing fragment #readme-section in docs/index.html`,
  ]);
});

test("a Markdown link to the published site fails for a directory with only README.md", async () => {
  const root = await siteWith({
    "onlymd/README.md": "# Only markdown",
    "README.md": `[onlymd](${SITE_URL}onlymd/)`,
  });
  const { errors } = await checkLinks(root);
  assert.deepEqual(errors, [`README.md:1 ${SITE_URL}onlymd/\n  missing file onlymd/`]);
});

test("Markdown links are checked, code examples are not", async () => {
  const readme = [
    "# Readme",
    "[ok](docs/target.html#rules)",
    "`[example](docs/gone.html)`",
    "[broken](docs/gone.html)",
    '<img src="docs/gone.png" alt="">',
  ].join("\n");
  const root = await siteWith({ "docs/target.html": target, "README.md": readme });
  const { errors } = await checkLinks(root);
  assert.equal(errors.length, 2);
  assert.match(errors[0] ?? "", /^README\.md:4 docs\/gone\.html/);
  assert.match(errors[1] ?? "", /^README\.md:5 docs\/gone\.png/);
});

const GUIDE = [
  "# Guide: AI in 1C",
  "[self](#guide-ai-in-1c)",
  "## Пример: заказ без адреса (1С)",
  "## Checks",
  "## Checks",
  "```sh",
  "# Not a heading",
  "```",
  "## Last ##",
  "## Q&amp;A [on GitHub](https://github.com)",
  "````md",
  "```js",
  "# Still inside",
  "```",
  "````",
  "## After",
  "```",
  "```js",
  "# Inside a plain fence",
  "```",
  "## See <https://example.com>",
  "## Use `a<b>` here",
  "## A&#x26;B",
  "## Sum <b>of</b> a<b here",
  "## Nested <<b>b>tag",
  "## Past the fence",
].join("\n");
const ENCODED_RUSSIAN = encodeURIComponent("пример-заказ-без-адреса-1с");
const GUIDE_FRAGMENTS = [
  "пример-заказ-без-адреса-1с",
  ENCODED_RUSSIAN,
  "checks",
  "checks-1",
  "last",
  "qa-on-github",
  "after",
  "see-httpsexamplecom",
  "use-ab-here",
  "ab",
  "sum-of-ab-here",
  "nested-tag",
  "past-the-fence",
  "?plain=1#L2",
  "?plain=1#L2-L5",
];

function fragmentLink(fragment: string): string {
  return fragment.startsWith("?") ? `guide.md${fragment}` : `guide.md#${fragment}`;
}

test("a fragment in a Markdown file is a heading as GitHub numbers it, or a line", async () => {
  const links = GUIDE_FRAGMENTS.map(fragmentLink);
  const root = await siteWith({
    "guide.md": GUIDE,
    "README.md": links.map((link) => `[x](${link})`).join("\n"),
  });
  assert.deepEqual((await checkLinks(root)).errors, []);
});

const BAD_GUIDE = [
  "# Guide",
  "## New name",
  "```",
  "## In a fence",
  "```",
  "## Checks",
  "## Checks",
  "[self](#gone)",
  "````",
  "```js",
  "# Inside",
  "```",
  "````",
  "```",
  "```js",
  "# Inside a plain fence",
  "```",
].join("\n");
const BAD_LINKS = [
  "guide.md#old-name",
  "guide.md#in-a-fence",
  "guide.md#checks-2",
  "guide.md#New-name",
  "guide.md#L2",
  "guide.md#inside",
  "guide.md#inside-a-plain-fence",
];

const BAD_FRAGMENT_ERRORS = [
  "README.md:1 guide.md#old-name\n  missing fragment #old-name in guide.md",
  "README.md:2 guide.md#in-a-fence\n  missing fragment #in-a-fence in guide.md",
  "README.md:3 guide.md#checks-2\n  missing fragment #checks-2 in guide.md",
  "README.md:4 guide.md#New-name\n  missing fragment #New-name in guide.md",
  "README.md:5 guide.md#L2\n  missing fragment #L2 in guide.md",
  "README.md:6 guide.md#inside\n  missing fragment #inside in guide.md",
  "README.md:7 guide.md#inside-a-plain-fence\n  missing fragment #inside-a-plain-fence in guide.md",
  "guide.md:8 #gone\n  missing fragment #gone in guide.md",
];

test("a renamed or invented Markdown heading is reported with its source line", async () => {
  const root = await siteWith({
    "guide.md": BAD_GUIDE,
    "README.md": BAD_LINKS.map((link) => `[x](${link})`).join("\n"),
  });
  const { errors } = await checkLinks(root);
  assert.deepEqual(errors, BAD_FRAGMENT_ERRORS);
});

test("Markdown entities decode as HTML character references without throwing", () => {
  assert.equal(decodeEntities("&#0; &#x110000; &#xD800;"), "\uFFFD \uFFFD \uFFFD");
  assert.equal(decodeEntities("&eacute; &frac12; &notit; &AMP; &amP;"), "é ½ &notit; & &amP;");
});

test("Markdown link destinations and heading anchors use decoded named references", async () => {
  const root = await siteWith({
    "guide.md": "# Caf&eacute; &frac12;",
    "café.md": "# Target",
    "README.md": "[heading](guide.md#café-½) [file](caf&eacute;.md)",
  });
  assert.deepEqual((await checkLinks(root)).errors, []);
});

test("reference links, including collapsed and shortcut forms, are checked at their use", async () => {
  const root = await siteWith({
    "README.md": [
      "[full][label]",
      "[label][]",
      "![label]",
      "[valid][good]",
      "[LABEL]: missing.md",
      "[label]: ignored.md",
      '[good]: <docs/target.html#rules> "title"',
    ].join("\n"),
    "docs/target.html": target,
  });
  assert.deepEqual((await checkLinks(root)).errors, [
    "README.md:1 missing.md\n  missing file missing.md",
    "README.md:2 missing.md\n  missing file missing.md",
    "README.md:3 missing.md\n  missing file missing.md",
  ]);
});

test("unused definitions and reference examples inside code are not links", async () => {
  const root = await siteWith({
    "README.md": [
      "`[missing]`",
      "\\[missing]",
      "~~~md",
      "[missing]",
      "[valid]: wrong.md",
      "~~~",
      "[valid]",
      "[valid]: docs/target.html#rules",
      "[missing]: gone.md",
      "[unused]: unknown.md",
    ].join("\n"),
    "docs/target.html": target,
  });
  assert.deepEqual((await checkLinks(root)).errors, []);
});

test("reference continuation and angle-bracket destinations report missing files", async () => {
  const root = await siteWith({
    "README.md": [
      "[reference][ref]",
      "",
      "[ref]:",
      "  missing.md",
      "",
      "[angle](<missing file.md>)",
      "[valid][good]",
      "[valid angle](<existing file.md>)",
      "",
      "[good]:",
      "  <existing file.md>",
    ].join("\n"),
    "existing file.md": "# Existing",
  });
  const { errors, checked } = await checkLinks(root);
  assert.equal(checked, 4);
  assert.deepEqual(errors, [
    "README.md:6 missing file.md\n  missing file missing file.md",
    "README.md:1 missing.md\n  missing file missing.md",
  ]);
});

test("a backtick in the fence info prevents it from masking real links", async () => {
  const root = await siteWith({
    "README.md": ["```inline```", "[bad](missing1.md)", "## Visible"].join("\n"),
  });
  const { errors } = await checkLinks(root);
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? "", /README\.md:2 missing1\.md/u);
});

test("list and block quote fences ignore examples but not surrounding links", async () => {
  const root = await siteWith({
    "README.md": [
      "1.  Example",
      "    ```md",
      "    [example](ignored-list.md)",
      "    ```",
      "    [real](missing-list.md)",
      "",
      "> ```md",
      "> [example](ignored-quote.md)",
      "> ```",
      "> [real](missing-quote.md)",
      "",
      "    ```not-a-fence",
      "[real](missing-outside.md)",
    ].join("\n"),
  });
  const { errors } = await checkLinks(root);
  assert.equal(errors.length, 3);
  assert.match(errors[0] ?? "", /README\.md:5 missing-list\.md/u);
  assert.match(errors[1] ?? "", /README\.md:10 missing-quote\.md/u);
  assert.match(errors[2] ?? "", /README\.md:13 missing-outside\.md/u);
});

test("an unclosed container fence cannot hide links after its container", async () => {
  const root = await siteWith({
    "README.md": [
      "> 1.  Example",
      ">     ~~~md `info`",
      ">     [example](ignored.md)",
      "[real](first.md)",
      "",
      "1.  Example",
      "    ```md",
      "    [example](ignored-again.md)",
      "## Visible",
      "[real](second.md)",
      "[heading](#visible)",
    ].join("\n"),
  });
  const { errors } = await checkLinks(root);
  assert.equal(errors.length, 2);
  assert.match(errors[0] ?? "", /README\.md:4 first\.md/u);
  assert.match(errors[1] ?? "", /README\.md:10 second\.md/u);
});

async function checkParagraphFence(line: string): Promise<void> {
  const root = await siteWith({
    "README.md": [line, "2.  Example", "    ```md", "    [real](missing.md)"].join("\n"),
  });
  const { errors } = await checkLinks(root);
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? "", /README\.md:4 missing\.md/u);
}

test("an ordered marker other than one cannot interrupt a paragraph", async () => {
  await checkParagraphFence("A paragraph");
});

test("a tab after a list marker sets the continuation indentation", async () => {
  const root = await siteWith({
    "README.md": [
      "-\tExample",
      "    ```md",
      "    [example](ignored.md)",
      "    ```",
      "    [real](missing.md)",
    ].join("\n"),
  });
  const { errors } = await checkLinks(root);
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? "", /README\.md:5 missing\.md/u);
});

test("a standalone setext marker is paragraph text, not a heading", async () => {
  await checkParagraphFence("===");
});

test("an actual setext heading allows a following ordered list beginning with two", async () => {
  const root = await siteWith({
    "README.md": [
      "A heading",
      "===",
      "2.  Example",
      "    ```md",
      "    [example](ignored.md)",
      "    ```",
      "[real](missing.md)",
    ].join("\n"),
  });
  const { errors } = await checkLinks(root);
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? "", /README\.md:7 missing\.md/u);
});

test("inline Markdown links with quoted or parenthesized titles are checked", async () => {
  const root = await siteWith({
    "README.md": [
      `[missing](gone.md 'a title')`,
      `[missing](gone.html (a title))`,
      `[valid](docs/target.html#rules 'a title')`,
      `[valid](docs/target.html#rules (a title))`,
    ].join("\n"),
    "docs/target.html": target,
  });
  const { errors, checked } = await checkLinks(root);
  assert.equal(checked, 4);
  assert.deepEqual(errors, [
    "README.md:1 gone.md\n  missing file gone.md",
    "README.md:2 gone.html\n  missing file gone.html",
  ]);
});

test("heading suffixes cannot collide with an earlier generated or explicit heading", async () => {
  const root = await siteWith({
    "guide.md":
      "# Checks\n# Checks-1\n# Checks\n# Checks-1\n# Checks\n# Sample\n# Sample\n# Sample-1",
    "README.md": [
      "[first](guide.md#checks)",
      "[explicit](guide.md#checks-1)",
      "[second](guide.md#checks-2)",
      "[repeated explicit](guide.md#checks-1-1)",
      "[third](guide.md#checks-3)",
      "[missing](guide.md#checks-4)",
      "[generated](guide.md#sample-1)",
      "[explicit after generation](guide.md#sample-1-1)",
    ].join("\n"),
  });
  assert.deepEqual((await checkLinks(root)).errors, [
    "README.md:6 guide.md#checks-4\n  missing fragment #checks-4 in guide.md",
  ]);
});

test("checks both the image and its enclosing Markdown link", async () => {
  const root = await siteWith({
    "README.md": [
      "[![badge](badge.svg)](gone.md)",
      "[![broken](gone.svg)](guide.md)",
      "[![badge](badge.svg)](guide.md)",
      "[![badge](badge.svg)][reference]",
      "",
      "[reference]: gone-reference.md",
    ].join("\n"),
    "badge.svg": "<svg></svg>",
    "guide.md": "# Guide",
  });
  const { errors, checked } = await checkLinks(root);
  assert.equal(checked, 8);
  assert.deepEqual(errors, [
    "README.md:1 gone.md\n  missing file gone.md",
    "README.md:2 gone.svg\n  missing file gone.svg",
    "README.md:4 gone-reference.md\n  missing file gone-reference.md",
  ]);
});
