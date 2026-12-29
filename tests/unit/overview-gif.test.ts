import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const FILE = "docs/gif/overview.gif";
const GIF = readFileSync(new URL(`../../${FILE}`, import.meta.url));
const EXPECTED = { width: 720, height: 600, delays: [400, 300, 400, 300] };

interface Reader {
  take(size: number): Buffer;
  byte(): number;
  table(flags: number): void;
  blocks(): void;
  position(): number;
}

function reader(bytes: Buffer): Reader {
  let offset = 0;
  function take(size: number): Buffer {
    assert.ok(
      offset + size <= bytes.length,
      `${FILE}: truncated at byte ${String(offset)}; expected ${String(size)} bytes, got ${String(bytes.length - offset)}`,
    );
    const result = bytes.subarray(offset, offset + size);
    offset += size;
    return result;
  }
  const byte = (): number => take(1).readUInt8(0);
  function table(flags: number): void {
    if ((flags & 0x80) !== 0) take(3 * (2 << (flags & 7)));
  }
  function blocks(): void {
    let length = byte();
    while (length !== 0) {
      take(length);
      length = byte();
    }
  }
  return { take, byte, table, blocks, position: () => offset };
}

interface Delay {
  readonly value: number;
  readonly offset: number;
}

function extension(input: Reader, pending: Delay | undefined): Delay | undefined {
  const label = input.byte();
  if (label === 0xf9) {
    assert.equal(input.byte(), 4, `${FILE}: graphics-control block length must be 4`);
    const offset = input.position() + 1;
    const value = input.take(4).readUInt16LE(1);
    assert.equal(input.byte(), 0, `${FILE}: missing graphics-control terminator`);
    return { value, offset };
  }
  input.blocks();
  // Текстовый блок тоже использует ожидающий блок управления графикой.
  return label === 0x01 ? undefined : pending;
}

function image(input: Reader): void {
  input.table(input.take(9).readUInt8(8));
  input.byte(); // Минимальный размер кода сжатия.
  input.blocks();
}

function inspect(bytes: Buffer): { width: number; height: number; frames: Delay[] } {
  const input = reader(bytes);
  assert.match(input.take(6).toString("ascii"), /^GIF8[79]a$/u, `${FILE}: invalid GIF signature`);
  const screen = input.take(7);
  input.table(screen.readUInt8(4));
  const frames: Delay[] = [];
  let pending: Delay | undefined;
  let block = input.byte();
  while (block !== 0x3b) {
    if (block === 0x21) pending = extension(input, pending);
    else {
      assert.equal(block, 0x2c, `${FILE}: unknown block type`);
      image(input);
      assert.ok(pending, `${FILE}: image frame missing graphics control`);
      frames.push(pending);
      pending = undefined;
    }
    block = input.byte();
  }
  assert.equal(input.position(), bytes.length, `${FILE}: unexpected data after trailer`);
  return { width: screen.readUInt16LE(0), height: screen.readUInt16LE(2), frames };
}

function check(bytes: Buffer): void {
  const { width, height, frames } = inspect(bytes);
  assert.equal(
    frames.length,
    EXPECTED.delays.length,
    `${FILE}: expected ${EXPECTED.delays.length} frames, actual ${frames.length}`,
  );
  const actual = { width, height, delays: frames.map(({ value }) => value) };
  assert.deepEqual(
    actual,
    EXPECTED,
    `${FILE}: expected ${JSON.stringify(EXPECTED)}, actual ${JSON.stringify(actual)}`,
  );
}

test("overview GIF matches the documented screen and timing", () => {
  check(GIF);
});

test("overview GIF rejects changed screen dimensions", () => {
  const copy = Buffer.from(GIF);
  copy.writeUInt16LE(EXPECTED.width + 1, 6);
  assert.throws(() => {
    check(copy);
  }, /docs\/gif\/overview\.gif: expected.*720.*actual.*721/u);
});

test("overview GIF rejects changed frame timing", () => {
  const copy = Buffer.from(GIF);
  const first = inspect(copy).frames[0];
  assert.ok(first);
  copy.writeUInt16LE(first.value + 1, first.offset);
  assert.throws(() => {
    check(copy);
  }, /docs\/gif\/overview\.gif: expected.*400.*actual.*401/u);
});

test("overview GIF rejects a missing trailer", () => {
  assert.throws(() => {
    check(GIF.subarray(0, -1));
  }, /docs\/gif\/overview\.gif: truncated/u);
});
