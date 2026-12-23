import assert from "node:assert/strict";
import testCase from "node:test";
import { checksum, checksumSerialized, stableStringify } from "./checksum";

testCase("stableStringify sorts object keys recursively and preserves array order", () => {
  assert.equal(
    stableStringify({ z: 1, nested: { z: 2, a: 3 }, a: [{ z: 1, a: 2 }, 1] }),
    '{"a":[{"a":2,"z":1},1],"nested":{"a":3,"z":2},"z":1}',
  );
});

testCase("stableStringify serializes primitive and nullish values consistently", () => {
  assert.equal(stableStringify(null), "null");
  assert.equal(stableStringify(undefined), "null");
  assert.equal(stableStringify("atom"), '"atom"');
  assert.equal(stableStringify(42), "42");
  assert.equal(stableStringify(false), "false");
});

testCase("checksum is stable across object insertion order", () => {
  assert.equal(checksum({ b: 2, a: 1 }), checksum({ a: 1, b: 2 }));
  assert.match(checksum({ a: 1, b: 2 }), /^[a-f0-9]{64}$/);
});

testCase("checksum changes when canonical data changes", () => {
  assert.notEqual(checksum({ a: 1, b: 2 }), checksum({ a: 1, b: 3 }));
});


testCase("serialized checksums reuse the shared SHA-256 implementation without changing stored bytes", () => {
  const value = { b: 2, a: 1 };
  const serialized = '{"b":2,"a":1}';
  assert.equal(checksumSerialized(stableStringify(value)), checksum(value));
  assert.notEqual(checksumSerialized(serialized), checksum(value));
});
