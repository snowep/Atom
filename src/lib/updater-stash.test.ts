import assert from "node:assert/strict";
import testCase from "node:test";
import { restoreUpdaterStash } from "./updater-stash";

testCase("verifies the updater stash OID at its current index before dropping it", async () => {
  const commands: string[][] = [];
  const result = await restoreUpdaterStash("target-oid", async args => {
    commands.push(args);
    if (args[0] === "stash" && args[1] === "list") return "newer-oid\ntarget-oid\nolder-oid";
    if (args[0] === "rev-parse") return "target-oid\n";
    return "";
  });

  assert.equal(result, true);
  assert.deepEqual(commands, [
    ["stash", "apply", "--index", "target-oid"],
    ["stash", "list", "--format=%H"],
    ["rev-parse", "stash@{1}"],
    ["stash", "drop", "stash@{1}"],
  ]);
});

testCase("does not drop a different stash if the reflog index has changed", async () => {
  const commands: string[][] = [];
  const result = await restoreUpdaterStash("target-oid", async args => {
    commands.push(args);
    if (args[0] === "stash" && args[1] === "list") return "newer-oid\ntarget-oid\nolder-oid";
    if (args[0] === "rev-parse") return "different-oid";
    return "";
  });

  assert.equal(result, true);
  assert.deepEqual(commands, [
    ["stash", "apply", "--index", "target-oid"],
    ["stash", "list", "--format=%H"],
    ["rev-parse", "stash@{1}"],
  ]);
});

testCase("keeps the updater stash intact when restoration conflicts", async () => {
  const commands: string[][] = [];
  const result = await restoreUpdaterStash("target-oid", async args => {
    commands.push(args);
    throw new Error("conflict");
  });

  assert.equal(result, false);
  assert.deepEqual(commands, [["stash", "apply", "--index", "target-oid"]]);
});

testCase("does not issue Git commands when there is no updater stash", async () => {
  let called = false;
  const result = await restoreUpdaterStash("", async () => {
    called = true;
    return "";
  });

  assert.equal(result, true);
  assert.equal(called, false);
});
