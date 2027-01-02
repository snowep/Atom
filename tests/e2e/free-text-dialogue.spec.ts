import { expect, test } from "@playwright/test";
import { ensureNpcAtLocation, ensureResourceQuantity } from "./helpers/world";
import { sameOriginApiHeaders } from "./helpers/requests";

test("uses free-text dialogue to offer and accept a quest with persisted NPC history", async ({ page }) => {
  await page.goto("/");
  const origin = new URL(page.url()).origin;
  await ensureNpcAtLocation(page.request, "npc-li-xue", "loc-kaifeng", origin);
  await ensureResourceQuantity(page.request, "wild-herb", 12, origin);
  const characterName = "CI RIME Traveler " + String(Date.now());
  await page.goto("/characters");
  const apiHeaders = sameOriginApiHeaders(page);
  await page.getByRole("textbox", { name: "Character name" }).fill(characterName);
  await page.getByRole("button", { name: "Create character" }).click();
  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();

  const charactersResponse = await page.request.get("/api/characters");
  const charactersData = await charactersResponse.json() as { characters: Array<{ id: string; name: string }> };
  const characterId = charactersData.characters.find((character) => character.name === characterName)?.id;
  expect(characterId).toBeTruthy();

  const acceptHerbQuest = await page.request.post("/api/player-world/interact", {
    data: { characterId, npcId: "npc-li-xue", choiceId: "ask-for-work" },
    headers: apiHeaders,
  });
  expect(acceptHerbQuest.ok()).toBeTruthy();
  const travelToGrove = await page.request.post("/api/player-world/travel", {
    data: { characterId, destinationId: "loc-bamboo-grove" },
    headers: apiHeaders,
  });
  expect(travelToGrove.ok()).toBeTruthy();
  const gatherHerbs = await page.request.post("/api/player-world/gather", {
    data: { characterId, resourceId: "wild-herb", quantity: 3 },
    headers: apiHeaders,
  });
  expect(gatherHerbs.ok()).toBeTruthy();
  const returnToKaifeng = await page.request.post("/api/player-world/travel", {
    data: { characterId, destinationId: "loc-kaifeng" },
    headers: apiHeaders,
  });
  expect(returnToKaifeng.ok()).toBeTruthy();

  // Quest setup advances world time. Re-establish the NPC's authored return
  // location immediately before asserting that her dialogue card is present.
  await ensureNpcAtLocation(page.request, "npc-li-xue", "loc-kaifeng", new URL(page.url()).origin);
  await page.goto("/play");
  await expect(page.getByRole("heading", { name: "Kaifeng", exact: true })).toBeVisible();
  const npcCard = page.locator(".MuiCard-root").filter({ hasText: "Li Xue" }).first();
  const textInput = npcCard.getByRole("textbox", { name: "Say something" });
  await expect(textInput).toBeVisible();
  await textInput.fill("Hey Li Xue, I heard there was trouble on the road. Need any help?");
  await npcCard.getByRole("button", { name: "Send" }).click();

  await expect(npcCard.getByText(/bandit/i).first()).toBeVisible();
  await textInput.fill("I'll deal with him.");
  await npcCard.getByRole("button", { name: "Send" }).click();
  await expect(npcCard.getByText(/Thank you/i)).toBeVisible();
  await expect(page.getByText("Trouble in the Bamboo Grove").first()).toBeVisible();

  const worldResponse = await page.request.get("/api/player-world?characterId=" + characterId);
  const worldData = await worldResponse.json() as {
    snapshot: {
      quests: Array<{ id: string; status: string }>;
      npcs: Array<{ id: string; dialogueHistory: Array<{ playerInput: string; nodeId: string }> }>;
    };
  };
  expect(worldData.snapshot.quests.find((quest) => quest.id === "clear-bandit")?.status).toBe("active");

  await page.reload();
  const persistedNpcCard = page.locator(".MuiCard-root").filter({ hasText: "Li Xue" }).first();
  await expect(persistedNpcCard.getByText(/I heard there was trouble on the road/i)).toBeVisible();
  await expect(persistedNpcCard.getByText(/I'll deal with him/i)).toBeVisible();
});
