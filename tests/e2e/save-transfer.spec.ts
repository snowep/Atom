import { expect, test } from "@playwright/test";

test("exports a verified SQLite save from the local app", async ({ page }) => {
  await page.goto("/");
  const response = await page.request.get("/api/save/export");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/vnd.sqlite3");
  expect(response.headers()["content-disposition"]).toContain("atom-save.sqlite");

  const bytes = await response.body();
  expect(bytes.byteLength).toBeGreaterThan(0);
  expect(bytes.subarray(0, 16).toString("utf8")).toBe("SQLite format 3\u0000");

  // Use the API request's resolved origin, not the page URL: Playwright's
  // request context may resolve its baseURL independently of page navigation.
  const sameOriginHeaders = { Origin: new URL(response.url()).origin, "Sec-Fetch-Site": "same-origin" };
  const importResponse = await page.request.post("/api/save/import", {
    headers: sameOriginHeaders,
    multipart: {
      save: {
        name: "atom-round-trip.sqlite",
        mimeType: "application/vnd.sqlite3",
        buffer: bytes,
      },
    },
  });
  expect(importResponse.ok()).toBeTruthy();
  expect(await importResponse.json()).toMatchObject({ imported: true, backupCreated: true });
});

test("rejects a corrupt save upload without replacing the current database", async ({ page }) => {
  await page.goto("/");
  const exportResponse = await page.request.get("/api/save/export");
  expect(exportResponse.status()).toBe(200);
  const sameOriginHeaders = {
    Origin: new URL(exportResponse.url()).origin,
    "Sec-Fetch-Site": "same-origin",
  };
  const invalidImport = await page.request.post("/api/save/import", {
    headers: sameOriginHeaders,
    multipart: {
      save: {
        name: "corrupt-atom-save.sqlite",
        mimeType: "application/vnd.sqlite3",
        buffer: Buffer.from("not a SQLite database"),
      },
    },
  });
  expect(invalidImport.status()).toBe(400);
  expect((await invalidImport.json()).error).toContain("previous save was preserved");

  const crossOriginImport = await page.request.post("/api/save/import", {
    headers: { Origin: "https://attacker.example", "Sec-Fetch-Site": "cross-site" },
    multipart: {
      save: { name: "blocked.sqlite", mimeType: "application/vnd.sqlite3", buffer: Buffer.from("not a save") },
    },
  });
  expect(crossOriginImport.status()).toBe(403);

  const stillExportable = await page.request.get("/api/save/export");
  expect(stillExportable.status()).toBe(200);
  const bytes = await stillExportable.body();
  expect(bytes.subarray(0, 16).toString("utf8")).toBe("SQLite format 3\u0000");
});
