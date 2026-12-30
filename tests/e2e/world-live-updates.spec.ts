import { expect, test } from "@playwright/test";
import { sameOriginApiHeaders } from "./helpers/requests";

type WorldApiResponse = {
  world: {
    world: {
      clockHour: number;
      clockLabel: string;
      simulationVersion: number;
    };
  };
};

test("world dashboard receives changed snapshots over the live event stream", async ({ page }) => {
  const beforeResponse = await page.request.get("/api/world");
  expect(beforeResponse.ok()).toBeTruthy();
  const before = await beforeResponse.json() as WorldApiResponse;

  await page.goto("/world");
  const apiHeaders = sameOriginApiHeaders(page);
  await expect(page.getByRole("heading", { name: "The Central Plains", exact: true }).first()).toBeVisible();

  const advanceResponse = await page.request.post("/api/world/advance", {
    data: { hours: 6 },
    headers: apiHeaders,
  });
  expect(advanceResponse.ok()).toBeTruthy();
  const advanced = await advanceResponse.json() as WorldApiResponse;

  expect(advanced.world.world.clockLabel).not.toBe(before.world.world.clockLabel);
  const updatedClockSummary = advanced.world.world.clockLabel + " · deterministic simulation v" + advanced.world.world.simulationVersion;
  await expect(page.getByText(updatedClockSummary, { exact: true })).toBeVisible({
    timeout: 15_000,
  });
});

test("world dashboard keeps its last snapshot and reports stream reconnection", async ({ page }) => {
  await page.route("**/api/world/stream", (route) => route.abort("failed"));
  await page.goto("/world");

  await expect(page.getByRole("heading", { name: "The Central Plains", exact: true }).first()).toBeVisible();
  await expect(page.getByText("Live updates are reconnecting. The last loaded world state remains visible."))
    .toBeVisible({ timeout: 10_000 });
});
