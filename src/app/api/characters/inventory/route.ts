import { NextResponse } from "next/server";
import { z } from "zod";
import { EQUIPMENT_ITEM_IDS } from "@/game/items/catalog";
import {
  addInventoryItem,
  equipInventoryItem,
  getCharacterInventory,
  InventoryCharacterNotFoundError,
  InventoryItemAlreadyOwnedError,
  InventoryItemNotFoundError,
  InventoryQuantityError,
  ItemNotEquippableError,
  removeInventoryItem,
  unequipInventoryItem,
} from "@/server/game/inventory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CharacterIdSchema = z.string().uuid();
const AddInventoryRequestSchema = z.object({
  characterId: CharacterIdSchema,
  itemId: z.enum(EQUIPMENT_ITEM_IDS),
  quantity: z.number().int().min(1).max(9999).default(1),
}).strict();
const EquipInventoryRequestSchema = z.object({
  characterId: CharacterIdSchema,
  itemId: z.enum(EQUIPMENT_ITEM_IDS),
  equipped: z.boolean(),
}).strict();
const RemoveInventoryRequestSchema = z.object({
  characterId: CharacterIdSchema,
  itemId: z.enum(EQUIPMENT_ITEM_IDS),
  quantity: z.number().int().min(1).max(9999).default(1),
}).strict();

function errorResponse(error: unknown) {
  if (
    error instanceof InventoryCharacterNotFoundError ||
    error instanceof InventoryItemNotFoundError
  ) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
  if (
    error instanceof InventoryItemAlreadyOwnedError ||
    error instanceof ItemNotEquippableError
  ) {
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
  if (error instanceof InventoryQuantityError || error instanceof RangeError || error instanceof z.ZodError) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Inventory request is invalid." }, { status: 400 });
  }
  return NextResponse.json({ error: "Inventory request could not be completed." }, { status: 500 });
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const characterId = new URL(request.url).searchParams.get("characterId");
  if (!characterId || !CharacterIdSchema.safeParse(characterId).success) {
    return NextResponse.json({ error: "A valid characterId query parameter is required." }, { status: 400 });
  }
  try {
    return NextResponse.json(
      { inventory: getCharacterInventory(characterId) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  const parsed = AddInventoryRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ error: "Inventory addition request is invalid.", issues: parsed.error.issues }, { status: 400 });
  }
  try {
    return NextResponse.json(
      { inventory: addInventoryItem(parsed.data.characterId, parsed.data.itemId, parsed.data.quantity) },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  const parsed = EquipInventoryRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ error: "Equipment request is invalid.", issues: parsed.error.issues }, { status: 400 });
  }
  try {
    const inventory = parsed.data.equipped
      ? equipInventoryItem(parsed.data.characterId, parsed.data.itemId)
      : unequipInventoryItem(parsed.data.characterId, parsed.data.itemId);
    return NextResponse.json({ inventory }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  const parsed = RemoveInventoryRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ error: "Inventory removal request is invalid.", issues: parsed.error.issues }, { status: 400 });
  }
  try {
    return NextResponse.json(
      { inventory: removeInventoryItem(parsed.data.characterId, parsed.data.itemId, parsed.data.quantity) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
