import { expect, test } from "@playwright/test";

test("completes the first player exploration and herb quest loop", async ({ page }) => {
  const characterName = "CI Murim Traveler " + String(Date.now());
  await page.goto("/characters");
  await page.getByRole("textbox", { name: "Character name" }).fill(characterName);
  await page.getByRole("button", { name: "Create character" }).click();
  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Enter the world" }).click();
  await expect(page.getByRole("heading", { name: "Kaifeng", exact: true })).toBeVisible();
  await expect(page.getByText("Li Xue", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ask about work" }).click();
  await expect(page.getByText(/gather three wild herbs/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "A Herbalist's Request" })).toBeVisible();

  const groveCard = page.locator(".MuiCard-root").filter({ hasText: "Whispering Bamboo Grove" });
  await groveCard.getByRole("button", { name: "Travel · 2 hours" }).click();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Grove", exact: true })).toBeVisible();

  const herbCard = page.locator(".MuiCard-root").filter({ hasText: "wild herb" });
  const gatherButton = herbCard.getByRole("button", { name: "Gather 1 · 1 hour" });
  await gatherButton.click();
  await gatherButton.click();
  await gatherButton.click();

  await expect(page.getByText("3 / 3 · Reward: 25 copper")).toBeVisible();
  await expect(page.getByText("75 copper")).toBeVisible();
  await expect(page.getByText("Herb Bundle × 3")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Grove", exact: true })).toBeVisible();
  await expect(page.getByText("completed", { exact: true })).toBeVisible();
  await expect(page.getByText("Herb Bundle × 3")).toBeVisible();
  await expect(page.getByText("75 copper")).toBeVisible();
});
