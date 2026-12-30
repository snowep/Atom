import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createCharacter } from "@/server/game/characters";
import { closeDatabase } from "@/server/db";
import { POST, PATCH, DELETE } from "@/app/api/characters/[id]/conditions/route";

let dataDirectory = "";
let originalDeveloperTools: string | undefined;
beforeEach(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-condition-security-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
  originalDeveloperTools = process.env.ATOM_ENABLE_DEVELOPER_TOOLS;
  delete process.env.ATOM_ENABLE_DEVELOPER_TOOLS;
});
afterEach(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  if (originalDeveloperTools === undefined) delete process.env.ATOM_ENABLE_DEVELOPER_TOOLS;
  else process.env.ATOM_ENABLE_DEVELOPER_TOOLS = originalDeveloperTools;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("character condition mutation security", () => {
  it("blocks manual apply, remove, and turn-advance controls outside developer mode", async () => {
    const character = createCharacter({ name: "Condition Security Tester" });
    const context = { params: Promise.resolve({ id: character.id }) };
    const headers = {
      Origin: "http://127.0.0.1:3000",
      "Sec-Fetch-Site": "same-origin",
      "Content-Type": "application/json",
    };

    const apply = await POST(new Request("http://127.0.0.1:3000/api/characters/" + character.id + "/conditions", {
      method: "POST", headers, body: JSON.stringify({ condition: "poisoned" }),
    }), context);
    expect(apply.status).toBe(403);

    const remove = await DELETE(new Request(
      "http://127.0.0.1:3000/api/characters/" + character.id + "/conditions?conditionId=00000000-0000-4000-8000-000000000001",
      { method: "DELETE", headers },
    ), context);
    expect(remove.status).toBe(403);

    const advance = await PATCH(new Request("http://127.0.0.1:3000/api/characters/" + character.id + "/conditions", {
      method: "PATCH", headers, body: JSON.stringify({ action: "advance-turn" }),
    }), context);
    expect(advance.status).toBe(403);
  });
});
