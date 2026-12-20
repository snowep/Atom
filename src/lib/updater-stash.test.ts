import assert from "node:assert/strict";
import testCase from "node:test";
import { restoreUpdaterStash } from "./updater-stash";

testCase("restores and drops the exact updater stash when newer stashes exist", async () => {
  const commands: string[][] = [];
  const result = await restoreUpdaterStash("target-oid", async args => {
    commands.push(args);
    if (args[0] === "stash" && args[1] === "list") return "newer-oid\ntarget-oid\nolder-oid";
    return "";
  });

  assert.equal(result, true);
  assert.deepEqual(commands, [
    ["stash", "apply", "--index", "target-oid"],
    ["stash", "list", "--format=%H"],
    ["stash", "drop", "stash@{1}"],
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
