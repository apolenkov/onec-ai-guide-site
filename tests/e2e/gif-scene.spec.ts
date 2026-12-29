import { expect, type Locator, type Page, test } from "@playwright/test";

const FRAME = { width: 720, height: 600 };
const FRAMES = [0, 1, 2, 3];
const SOURCE = new URL("../../docs/gif/scene.html", import.meta.url);

test.use({ viewport: FRAME });

async function openFrame(page: Page, index: number): Promise<void> {
  const url = new URL(SOURCE);
  url.searchParams.set("k", String(index));
  await page.goto(url.href);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

interface TextGeometry {
  readonly measured: number;
  readonly problems: string[];
}

/** Границы строк текста, а не только размеры элементов; один пиксель на округление. */
async function textGeometry(frame: Locator): Promise<TextGeometry> {
  return frame.evaluate((scene) => {
    const tolerance = 1;
    const problems: string[] = [];
    const viewport = new DOMRect(0, 0, globalThis.innerWidth, globalThis.innerHeight);
    function edges(
      rect: DOMRect,
      bounds: DOMRect,
      axes: readonly [boolean, boolean] = [true, true],
    ): string {
      const [horizontal, vertical] = axes;
      const distances = [
        [horizontal, "left", bounds.left - rect.left],
        [horizontal, "right", rect.right - bounds.right],
        [vertical, "top", bounds.top - rect.top],
        [vertical, "bottom", rect.bottom - bounds.bottom],
      ] as const;
      return distances
        .filter(([active, , distance]) => active && distance > tolerance)
        .map(([, side, distance]) => `${side} by ${distance.toFixed(1)}px`)
        .join(", ");
    }
    function opaque(element: Element | null): boolean {
      return (
        element === null ||
        (Number(getComputedStyle(element).opacity) > 0 && opaque(element.parentElement))
      );
    }
    function ancestorProblem(rect: DOMRect, ancestor: Element, owner: Element): string {
      const style = getComputedStyle(ancestor);
      const box = ancestor.getBoundingClientRect();
      const boundary = [scene, owner].includes(ancestor) || ancestor.classList.contains("box");
      const client = new DOMRect(
        box.left + ancestor.clientLeft,
        box.top + ancestor.clientTop,
        ancestor.clientWidth,
        ancestor.clientHeight,
      );
      const overflow = boundary && box.width > 0 && box.height > 0 ? edges(rect, box) : "";
      const cut = edges(rect, client, [
        style.overflowX !== "visible",
        style.overflowY !== "visible",
      ]);
      const problem = overflow || cut;
      return problem === "" ? "" : `${ancestor.tagName.toLowerCase()}: ${problem}`;
    }
    function clipped(rect: DOMRect, owner: Element): string {
      const screen = edges(rect, viewport);
      if (screen !== "") return `viewport: ${screen}`;
      let ancestor: Element | null = owner;
      while (ancestor !== null) {
        const problem = ancestorProblem(rect, ancestor, owner);
        if (problem !== "") return problem;
        ancestor = ancestor.parentElement;
      }
      return "";
    }
    function measure(node: Node): TextGeometry {
      const text = node.textContent?.trim();
      const owner = node.parentElement;
      if (
        !text ||
        owner === null ||
        getComputedStyle(owner).visibility !== "visible" ||
        !opaque(owner)
      ) {
        return { measured: 0, problems: [] };
      }
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
      const errors = rects.map((rect) => clipped(rect, owner)).filter(Boolean);
      return { measured: rects.length, problems: errors.map((problem) => `"${text}": ${problem}`) };
    }
    const walker = document.createTreeWalker(scene, NodeFilter.SHOW_TEXT);
    let measured = 0;
    let node = walker.nextNode();
    while (node !== null) {
      const geometry = measure(node);
      measured += geometry.measured;
      problems.push(...geometry.problems);
      node = walker.nextNode();
    }
    return { measured, problems };
  });
}

async function frameProblems(page: Page, index: number): Promise<string[]> {
  const scenes = page.locator(".scene");
  const count = await scenes.count();
  const visible = await page.locator(".scene:visible").count();
  if (count !== FRAMES.length || visible !== 1) {
    return [
      `expected ${FRAMES.length} scenes, 1 visible; actual ${String(count)} scenes, ${String(visible)} visible`,
    ];
  }
  const frame = scenes.nth(index);
  if (!(await frame.isVisible())) return [`scene ${String(index)} is not visible`];
  const box = await frame.boundingBox();
  if (box?.x !== 0 || box.y !== 0 || box.width !== FRAME.width || box.height !== FRAME.height) {
    return [`expected scene ${FRAME.width}x${FRAME.height} at 0,0; actual ${JSON.stringify(box)}`];
  }
  const geometry = await textGeometry(frame);
  return geometry.measured === 0 ? ["no visible text measured"] : geometry.problems;
}

for (const index of FRAMES) {
  test(`GIF scene ${String(index)} fits the frame`, async ({ page }) => {
    await openFrame(page, index);
    expect(page.viewportSize()).toEqual(FRAME);
    expect(await frameProblems(page, index), `scene ?k=${String(index)}`).toEqual([]);
  });
}

test("GIF scene checks reject missing, extra and clipped frames", async ({ page }) => {
  await openFrame(page, 0);
  expect(await frameProblems(page, 0)).toEqual([]);
  for (const [index, hidden, visible] of [
    [0, true, 0],
    [1, false, 2],
  ] as const) {
    const scene = page.locator(".scene").nth(index);
    try {
      await scene.evaluate((node, value) => {
        node.toggleAttribute("hidden", value);
      }, hidden);
      expect(await frameProblems(page, 0)).toEqual([
        `expected 4 scenes, 1 visible; actual 4 scenes, ${String(visible)} visible`,
      ]);
    } finally {
      await scene.evaluate((node, value) => {
        node.toggleAttribute("hidden", value);
      }, !hidden);
      expect(await frameProblems(page, 0)).toEqual([]);
    }
  }
  const heading = page.locator(".scene:visible h1");
  const original = await heading.getAttribute("style");
  try {
    await heading.evaluate((node) => {
      node.setAttribute("style", "height: 1px; overflow: hidden");
    });
    const problems = await frameProblems(page, 0);
    expect(
      problems.some((problem) => problem.includes("Доработка 1С") && problem.includes("bottom by")),
      problems.join("\n"),
    ).toBe(true);
  } finally {
    await heading.evaluate((node, value) => {
      if (value === null) node.removeAttribute("style");
      else node.setAttribute("style", value);
    }, original);
    expect(await frameProblems(page, 0)).toEqual([]);
  }
});
