"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/i18n/locale";
import {
  Alert,
  Button,
  Chip,
  FormControl,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_ITEM_IDS,
  type EquipmentItemId,
  type EquipmentSlot,
  type ItemEconomicProfile,
} from "@/game/items/catalog";

type InventoryItemView = {
  id: string;
  itemId: EquipmentItemId;
  quantity: number;
  equippedSlot: EquipmentSlot | null;
  item: (typeof EQUIPMENT_CATALOG)[EquipmentItemId] & ItemEconomicProfile;
};

type InventorySummary = {
  items: InventoryItemView[];
  armorClass: number;
  totalWeightKg: number;
  totalValueCoins: number;
};

type InventoryResponse = {
  inventory?: InventorySummary;
  error?: string;
};

type EquipmentManagerProps = {
  characterId: string;
  developerToolsEnabled: boolean;
};

export function EquipmentManager({ characterId, developerToolsEnabled }: EquipmentManagerProps) {
  const { t } = useLocale();
  const [inventory, setInventory] = useState<InventorySummary>({ items: [], armorClass: 10, totalWeightKg: 0, totalValueCoins: 0 });
  const [selectedItem, setSelectedItem] = useState<EquipmentItemId>("straight-sword");
  const [quantity, setQuantity] = useState("1");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/characters/inventory?characterId=" + encodeURIComponent(characterId), {
      cache: "no-store",
    }).then(async (response) => {
      const body = await response.json() as InventoryResponse;
      if (!response.ok || !body.inventory) {
        throw new Error(body.error ?? t("Inventory could not be loaded."));
      }
      if (active) setInventory(body.inventory);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : t("Inventory could not be loaded."));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [characterId]);

  async function submitMutation(method: "POST" | "PATCH" | "DELETE", payload: {
    characterId: string;
    itemId: EquipmentItemId;
    quantity?: number;
    equipped?: boolean;
  }): Promise<void> {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/characters/inventory", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json() as InventoryResponse;
      if (!response.ok || !body.inventory) {
        throw new Error(body.error ?? t("Inventory could not be updated."));
      }
      setInventory(body.inventory);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Inventory could not be updated."));
    } finally {
      setBusy(false);
    }
  }


  function addItem(): void {
    const parsedQuantity = Number(quantity);
    if (!Number.isSafeInteger(parsedQuantity) || parsedQuantity < 1 || parsedQuantity > 9999) {
      setError(t("Quantity must be an integer between 1 and 9,999."));
      return;
    }
    void submitMutation("POST", { characterId, itemId: selectedItem, quantity: parsedQuantity });
  }

  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <Typography variant="h5" component="h2">{t("Equipment and inventory")}</Typography>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
            <Chip label={t("AC") + " " + inventory.armorClass} />
            <Chip label={inventory.totalWeightKg.toFixed(2) + " " + t("kg carried")} variant="outlined" />
            <Chip label={inventory.totalValueCoins + " " + t("coins total")} variant="outlined" />
          </Stack>
        </Stack>

        {developerToolsEnabled ? (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <FormControl fullWidth size="small">
              <InputLabel id="equipment-item-label">{t("Equipment item")}</InputLabel>
              <Select
                labelId="equipment-item-label"
                label={t("Equipment item")}
                value={selectedItem}
                onChange={(event) => setSelectedItem(event.target.value as EquipmentItemId)}
              >
                {EQUIPMENT_ITEM_IDS.map((itemId) => (
                  <MenuItem key={itemId} value={itemId}>{EQUIPMENT_CATALOG[itemId].name}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label={t("Quantity")}
              type="number"
              size="small"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              slotProps={{ htmlInput: { min: 1, max: 9999, step: 1 } }}
              sx={{ width: { xs: "100%", sm: 130 } }}
            />
            <Button variant="contained" onClick={addItem} disabled={busy || loading}>
              Add item
            </Button>
          </Stack>
        ) : null}

        {loading ? <Typography color="text.secondary" variant="body2">{t("Loading inventory…")}</Typography> : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        {!loading && inventory.items.length === 0 ? (
          <Typography color="text.secondary" variant="body2">{t("Inventory is empty.")}</Typography>
        ) : null}

        <List disablePadding>
          {inventory.items.map((entry) => (
            <ListItem
              key={entry.id}
              divider
              secondaryAction={
                <Stack direction="row" spacing={0.5}>
                  {entry.item.equipmentSlot ? (
                    <Button
                      size="small"
                      disabled={busy}
                      onClick={() => void submitMutation("PATCH", {
                        characterId,
                        itemId: entry.itemId,
                        equipped: entry.equippedSlot === null,
                      })}
                    >
                      {entry.equippedSlot ? t("Unequip") + " " : t("Equip") + " "}{entry.item.name}
                    </Button>
                  ) : null}
                  <Button
                    size="small"
                    color="inherit"
                    disabled={busy}
                    onClick={() => void submitMutation("DELETE", {
                      characterId,
                      itemId: entry.itemId,
                      quantity: 1,
                    })}
                  >
                    Remove
                  </Button>
                </Stack>
              }
            >
              <ListItemText
                primary={entry.item.name + " × " + String(entry.quantity)}
                secondary={entry.item.description + " · " + entry.item.weightKg + " " + t("kg") + " " + t("each") + " · " + entry.item.valueCoins + " " + t("coins") + " " + t("each")}
              />
              <Stack direction="row" spacing={0.5} sx={{ mr: 1, alignItems: "center" }}>
                <Chip
                  size="small"
                  label={entry.item.rarity}
                  color={entry.item.rarity === "rare" || entry.item.rarity === "epic" || entry.item.rarity === "legendary" ? "secondary" : "default"}
                  variant="outlined"
                />
                {entry.equippedSlot ? <Chip size="small" label={t("Equipped") + ": " + entry.equippedSlot} /> : null}
              </Stack>
            </ListItem>
          ))}
        </List>
      </Stack>
    </Paper>
  );
}
