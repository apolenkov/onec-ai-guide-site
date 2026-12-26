// Each caption points to the file that shows how the example uses the tool.
import { REFERENCE } from "./reference.ts";

const EVERY_CHANGE = "в примере, на каждой правке";
const MANUAL = "в примере, проверили вручную";

function tool(name: string, file: string, status: typeof EVERY_CHANGE | typeof MANUAL) {
  return { name, href: `${REFERENCE}/blob/main/${file}`, status };
}

export const exampleTools = {
  oneScript: tool("OneScript", "test.os", EVERY_CHANGE),
  bsl: tool("BSL LS", "docs/gates.md", EVERY_CHANGE),
  unit: tool("YAxUnit", "tests/yaxunit/README.md", MANUAL),
  vanessa: tool("Vanessa", "tests/vanessa/README.md", MANUAL),
  sync: tool("gitsync", "storage/README.md", MANUAL),
};

export type ExampleTool = (typeof exampleTools)[keyof typeof exampleTools];

export function exampleLink({ name, status, href }: ExampleTool): readonly [string, string] {
  return [`${name}: ${status}`, href];
}

/** The chip already has the tool name and a link to its source. */
export function caption(item: ExampleTool): string {
  const [label, href] = exampleLink(item);
  return `<a href="${href}" aria-label="${label}">${item.status}</a>`;
}

export function namedCaption(item: ExampleTool): string {
  const [label, href] = exampleLink(item);
  return `<a href="${href}">${label}</a>`;
}
