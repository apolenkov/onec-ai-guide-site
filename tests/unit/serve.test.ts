// Tests that the local server answers like GitHub Pages: the project path, the 404 page, no release assets.
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { after, test } from "node:test";

import { ROOT, SITE_URL } from "../../scripts/lib/site.ts";
import release from "../../scripts/pdf-release.json" with { type: "json" };
import { server } from "../../scripts/serve.ts";

const SITE_PATH = new URL(SITE_URL).pathname;
server.listen(0, "127.0.0.1");
await once(server, "listening");
after(() => server.close());

function urlOf(pathname: string): string {
  const address = server.address();
  assert.ok(address !== null && typeof address === "object");
  return `http://127.0.0.1:${String(address.port)}${pathname}`;
}

async function assertNotFound(pathname: string): Promise<void> {
  const response = await fetch(urlOf(pathname));
  assert.equal(response.status, 404, pathname);
  assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
  assert.equal(await response.text(), await readFile(path.join(ROOT, "404.html"), "utf8"));
}

test("a page opens under the project path and at the root", async () => {
  const source = await readFile(path.join(ROOT, "docs", "tools.html"), "utf8");
  for (const pathname of [`${SITE_PATH}docs/tools.html`, "/docs/tools.html?stage=code"]) {
    const response = await fetch(urlOf(pathname));
    assert.equal(response.status, 200, pathname);
    assert.equal(await response.text(), source);
  }
  assert.equal((await fetch(urlOf(SITE_PATH))).status, 200);
});

test("a missing address answers with the 404 page of the site", async () => {
  await assertNotFound(`${SITE_PATH}docs/missing.html`);
  await assertNotFound("/missing");
});

test("an old PDF address is not found even when the restored file lies on the disk", async () => {
  for (const file of Object.keys(release.files)) await assertNotFound(SITE_PATH + file);
});
