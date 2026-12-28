import { expect, test } from "@playwright/test";

test("world dashboard receives changed snapshots over the live event stream", async ({ page }) => {
  const beforeResponse = await page.request.get("/api/world");
  expect(beforeResponse.ok()).toBeTruthy();
  const before = await beforeResponse.json() as { world: { clockHour: number } };

  await page.goto("/world");
  await expect(page.getByRole("heading", { name: "The Central Plains", exact: true }).first()).toBeVisible();

  const advanceResponse = await page.request.post("/api/world/advance", {
    data: { hours: 6 },
  });
  expect(advanceResponse.ok()).toBeTruthy();
  const advanced = await advanceResponse.json() as { world: { clockLabel: string } };

  await expect(page.getByText(advanced.world.clockLabel, { exact: true })).toBeVisible({
    timeout: 15_000,
  });
  expect(advanced.world.clockLabel).not.toBe("Day " + (Math.floor(before.world.clockHour / 24) + 1)
    + " · " + String(before.world.clockHour % 24).padStart(2, "0") + ":00");
});

test("world dashboard keeps its last snapshot and reports stream reconnection", async ({ page }) => {
  await page.route("**/api/world/stream", (route) => route.abort("failed"));
  await page.goto("/world");

  await expect(page.getByRole("heading", { name: "The Central Plains" })).toBeVisible();
  await expect(page.getByText("Live updates are reconnecting. The last loaded world state remains visible."))
    .toBeVisible({ timeout: 10_000 });
});
