import { expect, test } from "@playwright/test";

test("serves the local application in every configured browser engine", async ({ page, request, browserName }) => {
  expect(["chromium", "firefox", "webkit"]).toContain(browserName);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Atom", exact: true })).toBeVisible();

  const response = await request.get("/api/health");
  expect(response.ok()).toBeTruthy();
  await expect(response.json()).resolves.toMatchObject({ status: "ok", database: "ok" });
});
