// Runs async tasks one after another, in order; the builds need that for files, logs and one backend.

/** The results of `task` for each item, run one at a time in the order of `items`; stops at the first failure. */
export async function inSequence<T, R>(
  items: readonly T[],
  task: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  return items.reduce<Promise<R[]>>(
    async (done, item, index) => [...(await done), await task(item, index)],
    Promise.resolve([]),
  );
}
