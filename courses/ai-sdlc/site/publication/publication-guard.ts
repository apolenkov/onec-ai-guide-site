// Списки разрешённых файлов берём из build-config.ts. Проверяем также типы файлов, ссылки, локальные пути и внутренние номера.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { linksIn } from "../../../../scripts/check-links.ts";
import { REPOSITORY_URL, SITE_URL, toPosix } from "../../../../scripts/lib/site.ts";
import { linkedFolders, publishedExtensions, publishedFiles } from "../build-config.ts";
import { headProblems } from "./page-facts.ts";

const LINKED = new Set([".html", ".css"]);
const CSS_LINK = /(?:url\(\s*|@import\s+(?!url\())["']?([^"')\s;]+)/gu;
const BASE = "https://site.invalid/";
const INDEX_FILE = "index.html";
const REPOSITORY = new URL(REPOSITORY_URL).pathname;
const SITE_PATH = new URL(SITE_URL).pathname;
const FILE_VIEW = /^(?:blob|tree|raw|blame|edit)\/[^/]+(?:\/|$)/u;

const FORBIDDEN: readonly (readonly [string, RegExp])[] = [
  [
    "a path of a local machine",
    /(?<![\p{L}\p{N}._-])\/(?:Users|home|Volumes|private\/var)\/[\p{L}\p{N}._-]+|[a-z]:\\Users\\|file:\/\/\/|~\/(?:work|\.local\/state)\//iu,
  ],
  // Части старых глав имеют двузначный номер, например decision-02.html.
  ["an internal number", /(?<![\p{L}\p{N}_/-])(?:(?:task|draft|doc)-\d+|decision-\d{3,})/iu],
];

/** Запрещённые фрагменты ищем и на страницах, и в копируемых файлах. */
export function forbiddenIn(file: string, text: string): string[] {
  return FORBIDDEN.flatMap(([label, pattern]) => {
    const found = pattern.exec(text)?.[0];
    return found === undefined ? [] : [`${file}: ${label}: "${found}"`];
  });
}

const isPublished = (file: string): boolean => publishedFiles.has(file);

/** Ограничиваем ссылки на файлы и папки GitHub. */
function isShownInRepository(file: string): boolean {
  return isPublished(file) || linkedFolders.some((folder) => `${file}/`.startsWith(folder));
}

/** Для адреса вне репозитория возвращаем null. */
function repositoryFile(url: URL): string | null {
  const raw = url.hostname === "raw.githubusercontent.com";
  if (!(raw || url.hostname === "github.com") || !url.pathname.startsWith(REPOSITORY)) return null;
  const rest = url.pathname.slice(REPOSITORY.length);
  const view = raw ? /^[^/]+\//u : FILE_VIEW;
  return view.test(rest) ? rest.replace(view, "") : null;
}

/** Для внешней ссылки возвращаем null. */
function siteFile(url: URL): string | null {
  const own = url.href.startsWith(SITE_URL);
  if (!own && url.origin !== new URL(BASE).origin) return null;
  const file = url.pathname.slice(own ? SITE_PATH.length : 1);
  return file === "" || file.endsWith("/") ? `${file}${INDEX_FILE}` : file;
}

function opensPublished(from: string, link: string): boolean {
  const url = new URL(link, new URL(from, BASE));
  const shown = repositoryFile(url);
  if (shown !== null) return isShownInRepository(decodeURIComponent(shown));
  const file = siteFile(url);
  return file === null || isPublished(decodeURIComponent(file));
}

function linksOf(file: string, text: string): string[] {
  if (file.endsWith(".css")) return Array.from(text.matchAll(CSS_LINK), (match) => match[1] ?? "");
  return linksIn(file, text).map(({ raw }) => raw);
}

export function textProblems(file: string, text: string): string[] {
  const links = LINKED.has(path.extname(file)) ? linksOf(file, text) : [];
  const outside = links
    .filter((link) => !opensPublished(file, link))
    .map((link) => `${file}: links a file outside the publication list: "${link}"`);
  return [...forbiddenIn(file, text), ...outside];
}

/** У полной страницы проверяем ещё и заголовок. */
export function pageProblems(file: string, text: string): string[] {
  const isPage = file.endsWith(".html") && isPublished(file);
  return [...textProblems(file, text), ...(isPage ? headProblems(file, text) : [])];
}

function fileProblems(file: string): string[] {
  if (!publishedExtensions.includes(path.extname(file))) {
    return [`${file}: unknown kind of file, see publishedExtensions in build-config.ts`];
  }
  return isPublished(file) ? [] : [`${file}: not in the publication list of build-config.ts`];
}

async function contentProblems(directory: string, file: string): Promise<string[]> {
  return pageProblems(file, await readFile(path.join(directory, file), "utf8"));
}

export async function publicationProblems(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => toPosix(path.relative(directory, path.join(entry.parentPath, entry.name))))
    .sort();
  const content = await Promise.all(files.map((file) => contentProblems(directory, file)));
  return [...files.flatMap(fileProblems), ...content.flat()];
}
