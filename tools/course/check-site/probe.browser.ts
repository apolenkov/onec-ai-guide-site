// Browser-side probe: collects DOM facts of a loaded page for the local course-site check.
(() => {
  interface Resource {
    url: string;
    kind: string;
  }
  interface LinkInfo {
    href: string;
    raw: string;
    target: string;
    download: boolean;
    index: number;
  }
  interface StyleState {
    href: string;
    hasSheet: boolean;
  }

  const SINGLE_RESOURCES: readonly [string, string, string][] = [
    ["img[src]", "src", "image"],
    ["script[src]", "src", "script"],
    ["video[src]", "src", "media"],
    ["video[poster]", "poster", "image"],
    ["audio[src]", "src", "media"],
    ["source[src]", "src", "media"],
    ["track[src]", "src", "track"],
    ["iframe[src]", "src", "frame"],
    ["embed[src]", "src", "media"],
    ["object[data]", "data", "object"],
  ];

  const resolveUrl = (raw: string): string => {
    try {
      return new URL(raw, document.baseURI).href;
    } catch {
      return raw;
    }
  };

  function linkKind(rel: string): string {
    if (rel.includes("stylesheet")) return "style";
    if (rel.includes("icon")) return "image";
    if (rel.includes("preload")) return "preload";
    return "";
  }

  function singleResources(): Resource[] {
    const result: Resource[] = [];
    SINGLE_RESOURCES.forEach(([selector, attribute, kind]) => {
      document.querySelectorAll(selector).forEach((element) => {
        const raw = element.getAttribute(attribute);
        if (raw) result.push({ url: resolveUrl(raw), kind });
      });
    });
    return result;
  }

  function srcsetResources(): Resource[] {
    const result: Resource[] = [];
    document.querySelectorAll("img[srcset], source[srcset]").forEach((element) => {
      const value = element.getAttribute("srcset") ?? "";
      value.split(",").forEach((candidate) => {
        const raw = (candidate.trim().split(/\s+/u)[0] ?? "").trim();
        if (raw) result.push({ url: resolveUrl(raw), kind: "image" });
      });
    });
    return result;
  }

  function linkResources(): Resource[] {
    const result: Resource[] = [];
    document.querySelectorAll("link[href]").forEach((element) => {
      const kind = linkKind((element.getAttribute("rel") ?? "").toLowerCase());
      const raw = element.getAttribute("href");
      if (kind !== "" && raw) result.push({ url: resolveUrl(raw), kind });
    });
    return result;
  }

  function inlineStyleResources(): Resource[] {
    const result: Resource[] = [];
    document.querySelectorAll("[style]").forEach((element) => {
      const style = element.getAttribute("style") ?? "";
      for (const match of style.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gu)) {
        const raw = match[1] ?? "";
        if (raw && !raw.startsWith("data:") && !raw.startsWith("#"))
          result.push({ url: resolveUrl(raw), kind: "style" });
      }
    });
    return result;
  }

  function stylesheetStates(): StyleState[] {
    const result: StyleState[] = [];
    document.querySelectorAll('link[rel~="stylesheet"][href]').forEach((element) => {
      const raw = element.getAttribute("href");
      if (!raw) return;
      result.push({
        href: resolveUrl(raw),
        hasSheet: (element as HTMLLinkElement).sheet !== null,
      });
    });
    return result;
  }

  function linkInfos(): LinkInfo[] {
    const elements = Array.from(document.querySelectorAll("a[href], area[href]"));
    return elements.map((element, index) => {
      const anchor = element as HTMLAnchorElement | HTMLAreaElement;
      return {
        href: anchor.href,
        raw: element.getAttribute("href") ?? "",
        target: element.getAttribute("target") ?? "",
        download: element.hasAttribute("download"),
        index,
      };
    });
  }

  function anchorIds(): string[] {
    const elements = Array.from(document.querySelectorAll("[id], a[name]"));
    return Array.from(
      new Set(
        elements
          .map((element) => element.id || (element.getAttribute("name") ?? ""))
          .filter((value) => value !== ""),
      ),
    );
  }

  function brokenImages(): string[] {
    return Array.from(document.images)
      .filter((image) => image.complete && image.naturalWidth === 0)
      .map((image) => image.currentSrc || image.src);
  }

  function styleBlocks(): string[] {
    return Array.from(document.querySelectorAll("style")).map((element) => element.textContent);
  }

  return {
    url: location.href,
    title: document.title,
    readyState: document.readyState,
    ids: anchorIds(),
    links: linkInfos(),
    resources: [
      ...singleResources(),
      ...srcsetResources(),
      ...linkResources(),
      ...inlineStyleResources(),
    ],
    styles: stylesheetStates(),
    styleBlocks: styleBlocks(),
    brokenImages: brokenImages(),
  };
})();
