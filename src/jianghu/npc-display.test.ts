import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "./engine";
import { getNpcDisplayIdentity } from "./npc-display";

test("NPC names and occupations stay concealed until their matching identity flags are known", () => {
  const save = fresh("Identity Tester");
  assert.deepEqual(
    getNpcDisplayIdentity(save, { id: "black-veil-envoy", name: "Black Veil Envoy", role: "Envoy" }),
    { name: "Unknown traveler", role: "Occupation unknown" },
  );

  const identified = {
    ...save,
    flags: [...save.flags, "npc-name-known:black-veil-envoy", "npc-occupation-known:black-veil-envoy"],
  };
  assert.deepEqual(
    getNpcDisplayIdentity(identified, { id: "black-veil-envoy", name: "Black Veil Envoy", role: "Envoy" }),
    { name: "Black Veil Envoy", role: "Envoy" },
  );
});

test("NPC display identity reveals only the fields the player has discovered", () => {
  const save = {
    ...fresh("Partial Identity Tester"),
    flags: ["npc-name-known:caravan-scout"],
  };
  assert.deepEqual(
    getNpcDisplayIdentity(save, { id: "caravan-scout", name: "Yun Fei", role: "Caravan scout" }),
    { name: "Yun Fei", role: "Caravan scout" },
  );
});
