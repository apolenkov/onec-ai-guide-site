// Shared parser for the browser order example cases used by unit and browser tests.
export interface OrderCase {
  readonly address: string;
  readonly action: string;
  readonly outcome: string;
  readonly warns: boolean;
}

export interface OrderCases {
  readonly policy: string;
  readonly cases: readonly OrderCase[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseCase(item: unknown): OrderCase {
  if (
    !isRecord(item) ||
    typeof item.address !== "string" ||
    typeof item.action !== "string" ||
    typeof item.outcome !== "string" ||
    typeof item.warns !== "boolean"
  ) {
    throw new Error("order case is malformed");
  }
  return {
    address: item.address,
    action: item.action,
    outcome: item.outcome,
    warns: item.warns,
  };
}

export function parseOrderCases(source: string): OrderCases {
  const value: unknown = JSON.parse(source);
  if (!isRecord(value) || typeof value.policy !== "string" || !Array.isArray(value.cases)) {
    throw new Error("order cases are malformed");
  }
  const cases: readonly unknown[] = value.cases;
  return { policy: value.policy, cases: cases.map(parseCase) };
}
