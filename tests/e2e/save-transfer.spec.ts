import { expect, test, type Page } from "@playwright/test";
import { sameOriginApiHeaders } from "./helpers/requests";

async function importSaveFromBrowser(page: Page, bytes: Buffer, filename: string) {
  return page.evaluate(async ({ data, name }) => {
    const form = new FormData();
    form.append("save", new Blob([new Uint8Array(data)], { type: "application/vnd.sqlite3" }), name);
    const response = await fetch("/api/save/import", { method: "POST", body: form });
    return { status: response.status, body: await response.json() as { imported?: boolean; backupCreated?: boolean; error?: string } };
  }, { data: Array.from(bytes), name: filename });
}

test("exports a verified SQLite save from the local app", async ({ page }) => {
  await page.goto("/");
  const apiHeaders = sameOriginApiHeaders(page);
  const response = await page.request.get("/api/save/export", { headers: apiHeaders });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/vnd.sqlite3");
  expect(response.headers()["content-disposition"]).toContain("atom-save.sqlite");

  const bytes = await response.body();
  expect(bytes.byteLength).toBeGreaterThan(0);
  expect(bytes.subarray(0, 16).toString("utf8")).toBe("SQLite format 3\u0000");

  // Use browser fetch so the browser supplies the real same-origin headers.
  const importResponse = await importSaveFromBrowser(page, bytes, "atom-round-trip.sqlite");
  expect(importResponse.status).toBe(200);
  expect(importResponse.body).toMatchObject({ imported: true, backupCreated: true });
});

test("rejects a corrupt save upload without replacing the current database", async ({ page }) => {
  await page.goto("/");
  const apiHeaders = sameOriginApiHeaders(page);
  const exportResponse = await page.request.get("/api/save/export", { headers: apiHeaders });
  expect(exportResponse.status()).toBe(200);
  const invalidImport = await importSaveFromBrowser(
    page,
    Buffer.from("not a SQLite database"),
    "corrupt-atom-save.sqlite",
  );
  expect(invalidImport.status).toBe(400);
  expect(invalidImport.body.error).toContain("previous save was preserved");

  const crossOriginImport = await page.request.post("/api/save/import", {
    headers: { Origin: "https://attacker.example", "Sec-Fetch-Site": "cross-site" },
    multipart: {
      save: { name: "blocked.sqlite", mimeType: "application/vnd.sqlite3", buffer: Buffer.from("not a save") },
    },
  });
  expect(crossOriginImport.status()).toBe(403);

  const stillExportable = await page.request.get("/api/save/export", { headers: apiHeaders });
  expect(stillExportable.status()).toBe(200);
  const bytes = await stillExportable.body();
  expect(bytes.subarray(0, 16).toString("utf8")).toBe("SQLite format 3\u0000");
});
