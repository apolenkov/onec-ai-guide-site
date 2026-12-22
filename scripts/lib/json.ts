// Type guards for parsed JSON, shared by the publication checks and the test helpers.

/** True for a JSON object: not null and not a list. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
