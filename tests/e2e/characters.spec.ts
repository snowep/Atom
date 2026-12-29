import { expect, test } from "@playwright/test";

test("creates, saves, reloads a character and rolls a dice expression", async ({ page }) => {
  const characterName = "CI Wanderer " + String(Date.now());
  await page.goto("/characters");

  const characterNameInput = page.getByRole("textbox", { name: "Character name" });
  await expect(characterNameInput).toBeEnabled();
  await characterNameInput.fill(characterName);
  await expect(characterNameInput).toHaveValue(characterName);
  await page.getByRole("combobox", { name: "Martial path" }).click();
  await page.getByRole("option", { name: "Wanderer", exact: true }).click();
  await page.getByRole("combobox", { name: "Training Hit Die" }).click();
  await page.getByRole("option", { name: "d10" }).click();
  await page.getByRole("combobox", { name: "Weapon proficiencies" }).click();
  await page.getByRole("option", { name: /Straight Sword/ }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Create character" }).click();

  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();
  await expect(page.getByText(/Character saved to the local world/)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Load character" }).first().click();
  await expect(page.getByRole("heading", { name: "Active character: " + characterName })).toBeVisible();
  const characterListResponse = await page.request.get("/api/characters");
  expect(characterListResponse.ok()).toBeTruthy();
  const characterListBody = await characterListResponse.json() as {
    characters: Array<{ id: string; name: string }>;
  };
  const persistedCharacter = characterListBody.characters.find((character) => character.name === characterName);
  expect(persistedCharacter).toBeTruthy();
  const derivedResponse = await page.request.get("/api/characters/" + persistedCharacter!.id + "/derived");
  expect(derivedResponse.ok()).toBeTruthy();
  const derivedBody = await derivedResponse.json() as {
    characterId: string;
    stats: { proficiencyBonus: number; skillModifiers: Record<string, number> };
  };
  expect(derivedBody.characterId).toBe(persistedCharacter!.id);
  expect(derivedBody.stats.proficiencyBonus).toBe(2);
  expect(Object.keys(derivedBody.stats.skillModifiers)).toHaveLength(18);
  await expect(page.getByText("Acrobatics +0", { exact: true })).toBeVisible();
  await expect(page.getByText("Agility +2", { exact: true })).toBeVisible();
  await expect(page.getByText("HP: 10 / 10")).toBeVisible();
  await page.getByRole("spinbutton", { name: "Health amount" }).fill("3");
  await page.getByRole("button", { name: "Take damage" }).click();
  await expect(page.getByText("HP: 7 / 10")).toBeVisible();
  await page.getByRole("button", { name: "Heal" }).click();
  await expect(page.getByText("HP: 10 / 10")).toBeVisible();

  await page.getByRole("combobox", { name: "Equipment item" }).click();
  await page.getByRole("option", { name: "Chain Shirt" }).click();
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(page.getByText("Chain Shirt × 1")).toBeVisible();
  await page.getByRole("button", { name: "Equip Chain Shirt" }).click();
  await expect(page.getByText("AC 13")).toBeVisible();

  await page.getByRole("combobox", { name: "Equipment item" }).click();
  await page.getByRole("option", { name: "Straight Sword" }).click();
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(page.getByText("Straight Sword × 1")).toBeVisible();
  await page.getByRole("button", { name: "Equip Straight Sword" }).click();

  await page.getByRole("textbox", { name: "Dice expression" }).fill("4d6kh3");
  await page.getByRole("button", { name: "Roll dice" }).click();
  await expect(page.getByText(/Total: (?:[3-9]|1[0-8])/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recent dice rolls" })).toBeVisible();
  await expect(page.getByText(/4d6kh3 = /)).toBeVisible();

  await page.getByRole("combobox", { name: "Condition" }).click();
  await page.getByRole("option", { name: "Poisoned" }).click();
  await page.getByRole("combobox", { name: "Duration" }).click();
  await page.getByRole("option", { name: "Timed by actor turns" }).click();
  await page.getByRole("button", { name: "Apply condition" }).click();
  await expect(page.getByText("2 actor turns remaining")).toBeVisible();
  await page.getByRole("button", { name: "Advance actor turn" }).click();
  await expect(page.getByText("1 actor turns remaining")).toBeVisible();
  await page.getByRole("button", { name: "Advance actor turn" }).click();
  await expect(page.getByText("No active conditions.")).toBeVisible();

  await page.getByRole("button", { name: "Make weapon attack" }).click();
  await expect(page.getByText(/Combat event ID:/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recent combat history" })).toBeVisible();
  await expect(page.getByText(/Attack .* vs 12/)).toBeVisible();

  await page.getByRole("button", { name: "Resolve check" }).click();
  await expect(page.getByText(/Check ID:/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recent rules history" })).toBeVisible();
  await expect(page.getByText(/total .* vs 12/).last()).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Load character" }).first().click();
  await expect(page.getByRole("heading", { name: "Recent rules history" })).toBeVisible();
  await expect(page.getByText(/total .* vs 12/).last()).toBeVisible();
  await expect(page.getByText(/Attack .* vs 12/)).toBeVisible();
  await expect(page.getByText("Chain Shirt × 1")).toBeVisible();
  await expect(page.getByText("Straight Sword × 1")).toBeVisible();
  await expect(page.getByText("AC 13")).toBeVisible();
});

test("applies the selected martial-path training package on character creation", async ({ page }) => {
  const characterName = "CI Cloud Archer " + String(Date.now());
  await page.goto("/characters");
  const characterNameInput = page.getByRole("textbox", { name: "Character name" });
  await expect(characterNameInput).toBeEnabled();
  await characterNameInput.fill(characterName);
  await page.getByRole("combobox", { name: "Martial path" }).click();
  await page.getByRole("option", { name: "Cloud Archer", exact: true }).click();
  await expect(page.getByText(/Hit Die: d10\./)).toBeVisible();
  await page.getByRole("button", { name: "Create character" }).click();
  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();
  await expect(page.getByText("Cloud Archer · Level 1", { exact: true })).toBeVisible();
  await expect(page.getByText("Perception +2", { exact: true }).first()).toBeVisible();
});
