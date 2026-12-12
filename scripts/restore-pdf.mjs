import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ROOT, REPOSITORY_URL } from "./lib/site.mjs";
import release from "./pdf-release.json" with { type: "json" };

const base = REPOSITORY_URL + "releases/download/" + release.tag + "/";
for (const [file, expected] of Object.entries(release.files)) {
  if (!/^(docs|downloads|training)\/[a-z-]+\.pdf$/.test(file)) throw new Error(`Unexpected PDF path: ${file}`);
  const target = path.join(ROOT, file);
  const url = base + path.basename(file);
  const local = await readFile(target).catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  let bytes = local;
  if (!bytes) {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (createHash("sha256").update(bytes).digest("hex") !== expected) {
    throw new Error(`${file}: SHA-256 differs from the PDF release manifest`);
  }
  if (!local) {
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes, { flag: "wx" });
  }
  for (const page of ["README.md", "404.html", "journey.html", "practice.html", ...(file.startsWith("training/") ? ["training/briefing.html"] : [])]) {
    if (!(await readFile(path.join(ROOT, page), "utf8")).includes(url)) throw new Error(`${page}: missing ${url}`);
  }
}
