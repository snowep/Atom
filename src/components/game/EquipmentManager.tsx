"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/i18n/locale";
import {
  Alert,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  EQUIPMENT_CATALOG,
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
};

export function EquipmentManager({ characterId }: EquipmentManagerProps) {
  const { t } = useLocale();
  const [inventory, setInventory] = useState<InventorySummary>({ items: [], armorClass: 10, totalWeightKg: 0, totalValueCoins: 0 });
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
