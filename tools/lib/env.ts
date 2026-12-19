// Environment helpers: missing or empty values, and GIT_* variables cleared for child git commands.
/** `value`, or `fallback` when the value is missing or empty. */
export function valueOr(value: string | undefined, fallback: string): string {
  return value === undefined || value === "" ? fallback : value;
}

/** Copy `env` without GIT_* variables: a hook sets GIT_DIR, GIT_WORK_TREE and their relatives. */
export function withoutGitEnv(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(env).filter(([key]) => !key.startsWith("GIT_")));
}
