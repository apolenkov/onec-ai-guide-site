// Tests that the local server answers like GitHub Pages: the project path, the 404 page, no release assets.
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import { ROOT, SITE_URL } from "../../scripts/lib/site.ts";
import release from "../../scripts/pdf-release.json" with { type: "json" };
import { createSiteServer, server } from "../../scripts/serve.ts";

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
  const source = await readFile(path.join(ROOT, "process", "code.html"), "utf8");
  for (const pathname of [`${SITE_PATH}process/code.html`, "/process/code.html?from=a"]) {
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

test("an old PDF address answers with the 404 page, which leads to the release", async () => {
  for (const file of Object.keys(release.files)) await assertNotFound(SITE_PATH + file);
});

test("the preview never serves git metadata, dependencies or source files", async () => {
  for (const file of ["/.git/config", "/.git%2fconfig", "/package.json", "/scripts/serve.ts"]) {
    await assertNotFound(file);
  }
});

// A published name cannot be used as an alias for a private file outside the preview root.
test("a symlink at a published path and at the error page is refused", async (context) => {
  const folder = await mkdtemp(path.join(tmpdir(), "preview-containment-"));
  context.after(async () => rm(folder, { recursive: true, force: true }));
  const root = path.join(folder, "site");
  await mkdir(root);
  const privateFile = path.join(folder, "private.txt");
  await writeFile(privateFile, "synthetic private content");
  await symlink(privateFile, path.join(root, "index.html"));
  await symlink(privateFile, path.join(root, "404.html"));
  const preview = createSiteServer(root);
  preview.listen(0, "127.0.0.1");
  context.after(() => preview.close());
  await once(preview, "listening");
  const address = preview.address();
  assert.ok(address !== null && typeof address === "object");
  const response = await fetch(`http://127.0.0.1:${String(address.port)}/`);
  assert.equal(response.status, 404);
  assert.equal(await response.text(), "");
});
