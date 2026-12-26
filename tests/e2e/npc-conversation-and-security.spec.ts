import { expect, test } from "@playwright/test";
import { beginJourney, resetSave } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("sidebar Talk opens an interactive NPC conversation", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Talk Button Tester");
  await beginJourney(page);

  await page.getByRole("button", { name: "Talk", exact: true }).first().click();
  await expect(page.getByText("Conversation", { exact: true })).toBeVisible();
  await expect(page.getByPlaceholder("Write anything you want to say. Suggestions are optional.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Close" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByText("Conversation", { exact: true })).toHaveCount(0);
});

test("signed-out local NPC memory persists and foreign origins are rejected", async ({ request }) => {
  const marker = "local-memory-persistence-check";
  const response = await request.post("/api/ai-brain/memory", {
    headers: { Origin: "http://127.0.0.1:3000" },
    data: {
      npcId: "herbalist",
      playerMessage: marker,
      npcReply: "I will remember this conversation.",
      place: "village",
      day: 1,
      trustDelta: 0,
      affinityDelta: 0,
    },
  });
  expect(response.status()).toBe(200);
  expect((await response.json()).stored).toBe(true);

  const memory = await request.get("/api/ai-brain/memory?npcId=herbalist");
  expect(memory.ok()).toBeTruthy();
  expect(JSON.stringify(await memory.json())).toContain(marker);

  const rejectedMemory = await request.post("/api/ai-brain/memory", {
    headers: { Origin: "https://attacker.example" },
    data: {
      npcId: "herbalist",
      playerMessage: "cross-site-memory-check",
      npcReply: "This must not be stored.",
      place: "village",
      day: 1,
      trustDelta: 0,
      affinityDelta: 0,
    },
  });
  expect(rejectedMemory.status()).toBe(403);

  const rejectedUpdater = await request.post("/api/local-updater", {
    headers: { Origin: "https://attacker.example" },
    data: { action: "check" },
  });
  expect(rejectedUpdater.status()).toBe(403);
});


test("NPC conversation restores a quote-sensitive transcript and answers from persisted memory", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("NPC Memory Recall Tester");
  await beginJourney(page);

  const talkButton = page.getByRole("button", { name: "Talk", exact: true }).first();
  await talkButton.click();
  const composer = page.getByRole("textbox", { name: "Search prepared replies or write a custom NPC reply" });
  await expect(composer).toBeEnabled();

  const rememberedPhrase = "red lantern at dusk";
  await composer.fill('Please remember the phrase "' + rememberedPhrase + '".');
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText(new RegExp(rememberedPhrase, "i")).last()).toBeVisible();

  await page.getByRole("button", { name: "Close" }).click();
  await talkButton.click();
  await expect(page.getByText(new RegExp(rememberedPhrase, "i")).first()).toBeVisible();

  await composer.fill("What did I tell you last time?");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText(/I remember our last exchange/i).last()).toBeVisible();
  await expect(page.getByText(new RegExp(rememberedPhrase, "i")).last()).toBeVisible();
});
