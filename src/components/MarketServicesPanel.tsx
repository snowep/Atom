"use client";

import { useState, type ComponentProps } from "react";
import {
  Accordion,
  AccordionDetails,
  Alert,
  AccordionSummary,
  Box,
  Button,
  Chip,
  Divider,
  Stack as MuiStack,
  Typography as MuiTypography,
} from "@mui/material";
import { ExpandMoreRounded } from "@mui/icons-material";
import {
  craftItem,
  equipmentCatalog,
  equipmentRepairCost,
  equipEquipment,
  learnManual,
  manualCatalog,
  purchaseEquipment,
  purchaseManual,
  repairEquipment,
  type EquipmentId,
  type ManualId,
  type Save,
} from "@/jianghu/engine";

type MarketResult = { save: Save; message: string; ok: boolean };

type ResponsiveValue = string | Record<string, string>;

function Stack({
  justifyContent,
  alignItems,
  flexWrap,
  gap,
  mt,
  sx,
  ...props
}: ComponentProps<typeof MuiStack> & {
  justifyContent?: ResponsiveValue;
  alignItems?: ResponsiveValue;
  flexWrap?: ResponsiveValue;
  gap?: number | string;
  mt?: number | string;
}) {
  return <MuiStack {...props} sx={{
    ...(sx as object),
    ...(justifyContent ? { justifyContent } : {}),
    ...(alignItems ? { alignItems } : {}),
    ...(flexWrap ? { flexWrap } : {}),
    ...(gap !== undefined ? { gap } : {}),
    ...(mt !== undefined ? { mt } : {}),
  }} />;
}

function Typography({ fontWeight, sx, ...props }: ComponentProps<typeof MuiTypography> & { fontWeight?: number }) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}) }} />;
}

export default function MarketServicesPanel({
  save,
  onResult,
  disabled = false,
}: {
  save: Save;
  onResult: (result: MarketResult) => void;
  disabled?: boolean;
}) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState(false);
  const applyResult = (result: MarketResult) => {
    setFeedback(result.message);
    setFeedbackError(!result.ok);
    onResult(result);
  };
  const equipment = Object.entries(equipmentCatalog) as [EquipmentId, (typeof equipmentCatalog)[EquipmentId]][];
  const manuals = Object.entries(manualCatalog) as [ManualId, (typeof manualCatalog)[ManualId]][];

  return (
    <Accordion disableGutters elevation={0} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, "&:before": { display: "none" } }}>
      <AccordionSummary expandIcon={<ExpandMoreRounded />} sx={{ minHeight: 48, "&.Mui-expanded": { minHeight: 48 }, "& .MuiAccordionSummary-content": { my: 1.5 }, "& .MuiAccordionSummary-content.Mui-expanded": { my: 1.5 } }}>
        <Box>
          <MuiTypography component="h2" variant="h6">Local services and trade</MuiTypography>
          <Typography variant="caption" color="text.secondary">Equipment, martial manuals and medicine crafting · Daming Prefecture</Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails>
        {feedback && <Alert severity={feedbackError ? "warning" : "success"} variant="outlined" sx={{ mb: 2 }}>{feedback}</Alert>}
        <Stack spacing={2}>
          <Box>
            <MuiTypography component="h3" variant="subtitle1" sx={{ fontWeight: 750 }}>Damingfu Armorer</MuiTypography>
            <Typography variant="body2" color="text.secondary">Purchase, equip and repair weapons and armor. Equipment wears down during combat.</Typography>
            <Stack spacing={1.25} sx={{ mt: 1.5 }}>
              {equipment.map(([id, item]) => {
                const owned = save.ownedEquipment.includes(id);
                const equipped = save.weapon === id || save.armor === id;
                const durability = save.equipmentDurability[id] ?? 0;
                return (
                  <Stack key={id} direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={1}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={700}>{item.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.description} · {item.cost} coins{owned ? " · " + durability + "/100 durability" : ""}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={0.5}>
                      <Button size="small" variant={equipped ? "contained" : "outlined"} disabled={disabled || equipped || (!owned && save.coins < item.cost)} onClick={() => applyResult(owned ? equipEquipment(save, id) : purchaseEquipment(save, id))}>
                        {equipped ? "Equipped" : owned ? "Equip" : "Buy"}
                      </Button>
                      {owned && durability < 100 && (
                        <Button size="small" disabled={disabled || save.coins < equipmentRepairCost(save, id)} onClick={() => applyResult(repairEquipment(save, id))}>
                          Repair · {equipmentRepairCost(save, id)}c
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                );
              })}
            </Stack>
          </Box>
          <Divider />
          <Box>
            <MuiTypography component="h3" variant="subtitle1" sx={{ fontWeight: 750 }}>Martial Manual Trader</MuiTypography>
            <Typography variant="body2" color="text.secondary">Manuals unlock techniques after the required skill mastery is reached.</Typography>
            <Stack spacing={1.25} sx={{ mt: 1.5 }}>
              {manuals.map(([id, manual]) => {
                const owned = save.manuals.includes(id);
                const learned = save.techniques.includes(manual.technique);
                const requirementMet = save.skills[manual.requiredSkill].level >= manual.requiredLevel;
                return (
                  <Stack key={id} direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={1}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={700}>{manual.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{manual.description}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        {manual.requiredSkill} · Level {manual.requiredLevel}{manual.weapon ? " · " + equipmentCatalog[manual.weapon].name : ""}
                      </Typography>
                    </Box>
                    <Button size="small" disabled={disabled || learned || (!owned && save.coins < manual.cost) || (owned && !requirementMet)} onClick={() => applyResult(owned ? learnManual(save, id) : purchaseManual(save, id))}>
                      {learned ? "Learned" : owned ? requirementMet ? "Learn" : "Need level " + manual.requiredLevel : "Buy · " + manual.cost + "c"}
                    </Button>
                  </Stack>
                );
              })}
            </Stack>
          </Box>
          <Divider />
          <Box>
            <MuiTypography component="h3" variant="subtitle1" sx={{ fontWeight: 750 }}>Herbalist Workshop</MuiTypography>
            <Typography variant="body2" color="text.secondary">Turn gathered ingredients into medicine.</Typography>
            <Stack direction="row" sx={{ flexWrap: "wrap" }} gap={1} mt={1.5}>
              <Button variant="outlined" disabled={disabled} onClick={() => applyResult(craftItem(save, "healingPill"))}>Craft Healing Pill · 2 herbs</Button>
              <Button variant="outlined" disabled={disabled} onClick={() => applyResult(craftItem(save, "qiPill"))}>Craft Qi Pill · herb + spirit grass</Button>
            </Stack>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip size="small" variant="outlined" label={"Coins · " + save.coins} />
            <Chip size="small" variant="outlined" label={"Healing Pills · " + save.inventory.healingPill} />
            <Chip size="small" variant="outlined" label={"Qi Pills · " + save.inventory.qiPill} />
          </Stack>
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
