// Stage map parsed from the journey page: stage order and chapters linked to exactly one stage.

export interface StageMap {
  readonly total: number;
  readonly chapterStages: ReadonlyMap<string, number>;
}

interface StageStart {
  readonly index: number;
}

interface StageLink {
  readonly href: string;
  readonly stage: number;
}

function stageStarts(html: string): StageStart[] {
  return [...html.matchAll(/<details class="stage" id="[^"]+"/gu)].map((match) => ({
    index: match.index,
  }));
}

function stageLinks(html: string, starts: readonly StageStart[]): StageLink[] {
  return starts.flatMap((start, offset) => {
    const end = starts[offset + 1]?.index ?? html.length;
    const block = html.slice(start.index, end);
    const links = [...block.matchAll(/href="((?:docs|templates)\/[^"?#]+\.html)\?stage=[^"]+"/gu)];
    return links.map((match) => ({ href: match[1] ?? "", stage: offset + 1 }));
  });
}

/** Builds the stage map from the atlas page markup. */
export function parseStageMap(html: string): StageMap {
  const starts = stageStarts(html);
  const grouped = Map.groupBy(stageLinks(html, starts), (link) => link.href);
  const chapterStages = new Map<string, number>();
  grouped.forEach((links, href) => {
    const stages = new Set(links.map((link) => link.stage));
    const only = links[0]?.stage;
    if (stages.size === 1 && only !== undefined) chapterStages.set(href, only);
  });
  return { total: starts.length, chapterStages };
}

/** The header badge: stage number for a stage chapter, topic title for every other chapter. */
export function chapterPlace(
  chapterOutput: string,
  topicTitle: string,
  stageMap: StageMap | undefined,
): string {
  const stage = stageMap?.chapterStages.get(chapterOutput);
  if (stage !== undefined && stageMap !== undefined) {
    return `Этап ${String(stage)} из ${String(stageMap.total)}`;
  }
  return `Тема · ${topicTitle}`;
}
