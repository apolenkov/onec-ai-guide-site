// Tests of inSequence: results in input order, one task at a time, stop at the first failure.
import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { setTimeout as delay } from "node:timers/promises";

import { inSequence } from "./sequence.ts";

test("задачи идут по одной в порядке списка, результаты в том же порядке", async () => {
  const log = mock.fn((event: string) => event);
  const results = await inSequence([30, 1, 10], async (pause, index) => {
    log(`start ${String(index)}`);
    await delay(pause);
    log(`end ${String(index)}`);
    return pause;
  });
  assert.deepEqual(results, [30, 1, 10]);
  assert.deepEqual(
    log.mock.calls.map((call) => call.arguments[0]),
    ["start 0", "end 0", "start 1", "end 1", "start 2", "end 2"],
  );
});

test("после первой ошибки следующие задачи не начинаются", async () => {
  const task = mock.fn((item: number) =>
    item === 2 ? Promise.reject(new Error("стоп")) : Promise.resolve(item),
  );
  await assert.rejects(inSequence([1, 2, 3], task), /стоп/);
  assert.equal(task.mock.callCount(), 2);
});
