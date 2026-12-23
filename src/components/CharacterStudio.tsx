"use client";

import { Alert, Box, Button, Chip, Divider, FormControl, Grid, InputLabel, LinearProgress, MenuItem, Paper, Select, Stack as MuiStack, Tab, Tabs, TextField, Typography as MuiTypography } from "@mui/material";
import { useState, type ComponentProps } from "react";
import { cosmeticCatalog, consumeMedicine, deriveStats, effectiveEquipment, equipCosmetic, equipTechnique, equipmentCatalog, martialPathCatalog, nextSkillXp, purchaseCosmetic, skillCatalog, type AppearanceSlot, type Item, type Save, type SkillId } from "@/jianghu/engine";
import CharacterImageSlot from "@/components/CharacterImageSlot";
import PixelItemIcon from "@/components/PixelItemIcon";
import type { PixelItemKind } from "@/jianghu/pixel/pixelItemAssets";
import GamePageHeader from "@/components/GamePageHeader";
import { characterPartOptions, type CharacterPartSlot } from "@/jianghu/character-assets";
import { CHARACTER_RASTER_ASSET_MANIFEST } from "@/jianghu/character-raster-assets";
import { CULTIVATION_REALMS, FACTIONS, PLAYER_CLASSES, PROFESSIONS, SECTS, getAvailableClasses, getAvailableProfessions } from "@/jianghu/player-content";
import { playerContentProfileFromSave } from "@/jianghu/player-content-profile";

type ResponsiveValue = string | Record<string, string>;
function Stack({ justifyContent, alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & { justifyContent?: ResponsiveValue; alignItems?: ResponsiveValue }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(justifyContent ? { justifyContent } : {}), ...(alignItems ? { alignItems } : {}) }} />;
}
function Typography({ fontWeight, sx, ...props }: ComponentProps<typeof MuiTypography> & { fontWeight?: number }) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}) }} />;
}

const slots: { id: AppearanceSlot; label: string; note: string }[] = [
  { id: "outfit", label: "Outfits", note: "Robes and travel clothing" },
  { id: "hair", label: "Hair", note: "Traditional and wandering styles" },
  { id: "accessory", label: "Accessories", note: "Hats, pendants, and keepsakes" },
  { id: "weapon", label: "Weapon finishes", note: "Appearance only; no combat modifiers" },
  { id: "title", label: "Titles", note: "The name shown beneath your character" },
  { id: "emote", label: "Emotes", note: "Your preferred social expression" },
];

const itemNames: Record<Item, string> = {
  herb: "Healing herb",
  spiritGrass: "Spirit grass",
  ore: "Iron ore",
  wood: "Wood",
  healingPill: "Healing Pill",
  qiPill: "Qi Pill",
};

export function CharacterPortrait({ save, size = 190 }: { save: Save; size?: number }) {
  return <CharacterImageSlot parts={save.appearance.parts} size={size} label={`Jianghu half-body portrait of ${save.name}`} characterName={save.name} view="half" />;
}

export default function CharacterStudio({ save, onSaveChange, disabled = false }: { save: Save; onSaveChange: (save: Save) => void; disabled?: boolean }) {
  const [tab, setTab] = useState<"sheet" | "appearance">("sheet");
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(save.name);
  const equipped = save.appearance.equipped;
  const title = cosmeticCatalog[equipped.title]?.name ?? "Wanderer";
  const playerClass = PLAYER_CLASSES.find((item) => item.id === save.classId);
  const professionNames = save.professionIds.map((id) => PROFESSIONS.find((item) => item.id === id)?.name).filter(Boolean);
  const sect = SECTS.find((item) => item.id === save.sectId);
  const faction = FACTIONS.find((item) => item.id === save.factionId);
  const realm = CULTIVATION_REALMS.find((item) => item.id === save.cultivationRealmId);
  const derived = deriveStats(save);
  const unlockProfile = playerContentProfileFromSave(save);
  const availableClasses = getAvailableClasses(unlockProfile);
  const availableProfessions = getAvailableProfessions(unlockProfile);
  const resourceBars = [
    { label: "Health", value: save.health, max: derived.maxHealth },
    { label: "Stamina", value: save.stamina, max: derived.maxStamina },
    { label: "Qi", value: save.qi, max: derived.maxQi },
  ];
  const attributes = [
    { label: "Strength", value: save.strength },
    { label: "Agility", value: save.agility },
    { label: "Constitution", value: save.constitution },
    { label: "Perception", value: save.perception },
    { label: "Spirit", value: save.spirit },
    { label: "Charisma", value: save.charisma },
  ];
  const combatStats = [
    { label: "Attack", value: `${derived.attackModifier >= 0 ? "+" : ""}${derived.attackModifier}` },
    { label: "Defense", value: `${derived.defenseModifier >= 0 ? "+" : ""}${derived.defenseModifier}` },
    { label: "Evasion", value: `${derived.evasionModifier >= 0 ? "+" : ""}${derived.evasionModifier}` },
    { label: "Initiative", value: String(derived.initiative) },
  ];
  const skills = Object.entries(skillCatalog) as [SkillId, (typeof skillCatalog)[SkillId]][];
  const inventory = Object.entries(save.inventory) as [Item, number][];
  const factionStanding = Object.entries(save.factionStanding) as [string, number][];
  const relations = Object.entries(save.relations) as [string, number][];
  const weapon = equipmentCatalog[save.weapon];
  const armor = equipmentCatalog[save.armor];
  const weaponBonus = effectiveEquipment(save, save.weapon);
  const armorBonus = effectiveEquipment(save, save.armor);

  const change = (id: string) => {
    const result = save.appearance.unlocked.includes(id) ? equipCosmetic(save, id) : purchaseCosmetic(save, id);
    if (result.ok) onSaveChange(result.save);
  };
  const editablePartSlots = characterPartOptions.flatMap((slot) => {
    if (["outfit", "hair", "accessory", "weapon"].includes(slot.id)) return [];
    const options = slot.options.filter((option) => Boolean(CHARACTER_RASTER_ASSET_MANIFEST[slot.id]?.[option.id]));
    return options.length > 1 && options.some((option) => option.id === save.appearance.parts[slot.id])
      ? [{ ...slot, options }]
      : [];
  });
  const changePart = (slot: CharacterPartSlot, id: string) => {
    const next = structuredClone(save);
    next.appearance.parts[slot] = id;
    onSaveChange(next);
  };
  const saveName = () => {
    const name = nameDraft.trim().slice(0, 24);
    if (name) onSaveChange({ ...save, name });
    setRenaming(false);
  };
  const consumeItem = (id: "healingPill" | "qiPill") => {
    const result = consumeMedicine(save, id);
    if (result.ok) onSaveChange(result.save);
  };
  const chooseTechnique = (id: string) => {
    const result = equipTechnique(save, id);
    if (result.ok) onSaveChange(result.save);
  };

  return (
    <Stack spacing={2.5}>
      <GamePageHeader eyebrow="PLAYER IDENTITY" title="Character Studio" description="Your character sheet, progression and appearance." />
      <Tabs value={tab} onChange={(_, value) => setTab(value as "sheet" | "appearance")} aria-label="Character studio sections" variant="scrollable" scrollButtons="auto">
        <Tab id="character-sheet-tab" aria-controls="character-sheet-panel" value="sheet" label="Character sheet" />
        <Tab id="character-appearance-tab" aria-controls="character-appearance-panel" value="appearance" label="Appearance" />
      </Tabs>

      {tab === "sheet" && (
        <Box role="tabpanel" id="character-sheet-panel" aria-labelledby="character-sheet-tab">
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ xs: "flex-start", sm: "center" }}>
              <CharacterPortrait save={save} size={92} />
              <Box sx={{ flex: 1, minWidth: 0, width: "100%" }}>
                <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1}>
                  <Box>
                    <Typography variant="h5">{save.name}</Typography>
                    <Typography variant="body2" color="text.secondary">{realm?.name ?? save.realm} · Stage {save.cultivationStage}</Typography>
                    <Typography variant="caption" color="text.secondary">Level {save.level}</Typography>
                    <Typography variant="body2">{playerClass?.name ?? "Unassigned"}</Typography>
                    <Typography variant="caption" color="text.secondary">Martial path · {martialPathCatalog[save.martialPath]?.name ?? "Unassigned"} · {save.activeTechnique}</Typography>
                    <Stack direction="row" spacing={0.75} sx={{ mt: 0.5, flexWrap: "wrap" }}>
                      <Chip size="small" variant="outlined" label={playerClass?.name ?? "Unassigned"} />
                      {professionNames.map((name) => <Chip key={name} size="small" variant="outlined" label={name} />)}
                    </Stack>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>{sect?.name ?? "Unaffiliated"}{save.sectRank ? " · " + save.sectRank : ""}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>{faction?.name ?? "Independent Jianghu"}</Typography>
                  </Box>
                  {!renaming && <Button size="small" disabled={disabled} onClick={() => { setNameDraft(save.name); setRenaming(true); }}>Rename</Button>}
                </Stack>
                {renaming && <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1 }}>
                  <TextField size="small" fullWidth label="Character name" value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} slotProps={{ htmlInput: { maxLength: 24 } }} />
                  <Stack direction="row" spacing={1}>
                    <Button variant="contained" size="small" disabled={!nameDraft.trim()} onClick={saveName}>Save</Button>
                    <Button size="small" color="inherit" onClick={() => setRenaming(false)}>Cancel</Button>
                  </Stack>
                </Stack>}
              </Box>
            </Stack>

            <Grid container spacing={1.5} sx={{ mt: 2 }}>
              {resourceBars.map((resource) => (
                <Grid key={resource.label} size={{ xs: 12, sm: 4 }}>
                  <Stack spacing={0.5}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="caption" color="text.secondary">{resource.label}</Typography>
                      <Typography variant="caption">{resource.value}/{resource.max}</Typography>
                    </Stack>
                    <LinearProgress aria-label={`${resource.label} progress`} variant="determinate" value={Math.max(0, Math.min(100, resource.value / Math.max(1, resource.max) * 100))} sx={{ height: 7, borderRadius: 4 }} />
                  </Stack>
                </Grid>
              ))}
            </Grid>

            <Divider sx={{ my: 2 }} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6">Attributes</Typography>
                <Grid container spacing={1} sx={{ mt: 0.25 }}>
                  {attributes.map((attribute) => <Grid key={attribute.label} size={{ xs: 6, sm: 4 }}>
                    <Paper variant="outlined" sx={{ p: 1.25 }}>
                      <Typography variant="caption" color="text.secondary">{attribute.label}</Typography>
                      <Typography variant="h6">{attribute.value}</Typography>
                    </Paper>
                  </Grid>)}
                </Grid>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6">Combat</Typography>
                <Grid container spacing={1} sx={{ mt: 0.25 }}>
                  {combatStats.map((stat) => <Grid key={stat.label} size={{ xs: 6 }}>
                    <Paper variant="outlined" sx={{ p: 1.25 }}>
                      <Typography variant="caption" color="text.secondary">{stat.label}</Typography>
                      <Typography variant="h6">{stat.value}</Typography>
                    </Paper>
                  </Grid>)}
                </Grid>
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6">Equipment</Typography>
                <Stack spacing={1} sx={{ mt: 1 }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">WEAPON</Typography>
                    <Typography variant="body2" fontWeight={700}>{weapon.name}</Typography>
                    <Typography variant="caption" color="text.secondary">Accuracy +{weaponBonus.accuracyBonus} · Damage +{weaponBonus.damageBonus} · Durability {save.equipmentDurability[save.weapon]}/100</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">ARMOR</Typography>
                    <Typography variant="body2" fontWeight={700}>{armor.name}</Typography>
                    <Typography variant="caption" color="text.secondary">Defense +{armorBonus.defenseBonus} · Durability {save.equipmentDurability[save.armor]}/100</Typography>
                  </Box>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6">Martial techniques</Typography>
                <Typography variant="caption" color="text.secondary">Equipped: {save.activeTechnique}. Train and progress to unlock more techniques.</Typography>
                <Stack direction="row" spacing={0.75} sx={{ mt: 1, flexWrap: "wrap" }}>
                  {save.techniques.map((technique) => <Chip key={technique} label={technique} color={save.activeTechnique === technique ? "primary" : "default"} variant={save.activeTechnique === technique ? "filled" : "outlined"} disabled={disabled} onClick={() => chooseTechnique(technique)} />)}
                </Stack>
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6">Skills</Typography>
                <Stack spacing={1.5} sx={{ mt: 1 }}>
                  {skills.map(([id, skill]) => {
                    const progress = save.skills[id];
                    const threshold = nextSkillXp(progress.level);
                    return <Box key={id}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" fontWeight={650}>{skill.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{progress.level >= 10 ? "MAX" : `Lv. ${progress.level} · ${progress.xp}/${threshold} XP`}</Typography>
                      </Stack>
                      <LinearProgress aria-label={`${skill.name} mastery progress`} variant="determinate" value={progress.level >= 10 ? 100 : progress.xp / threshold * 100} sx={{ mt: 0.5, height: 5, borderRadius: 4 }} />
                      <Typography variant="caption" color="text.secondary">{skill.description}</Typography>
                    </Box>;
                  })}
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6">Inventory</Typography>
                <Stack spacing={1} sx={{ mt: 1 }}>
                  {inventory.filter(([, count]) => count > 0).map(([id, count]) => <Stack key={id} direction="row" justifyContent="space-between" alignItems="center">
                    <Stack direction="row" spacing={1} alignItems="center"><PixelItemIcon kind={id as PixelItemKind} size={34} /><Typography variant="body2" color="text.secondary">{itemNames[id]}</Typography></Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography fontWeight={700}>{count}</Typography>
                      {(id === "healingPill" || id === "qiPill") && <Button size="small" disabled={disabled || count < 1} onClick={() => consumeItem(id)}>Use</Button>}
                    </Stack>
                  </Stack>)}
                  {inventory.every(([, count]) => count === 0) && <Typography variant="body2" color="text.secondary">No items carried.</Typography>}
                </Stack>
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6">Faction standing</Typography>
                <Stack spacing={0.75} sx={{ mt: 1 }}>
                  {factionStanding.map(([id, standing]) => <Stack key={id} direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">{FACTIONS.find((entry) => entry.id === id)?.name ?? id}</Typography>
                    <Typography fontWeight={700}>{standing}</Typography>
                  </Stack>)}
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6">Known connections</Typography>
                {relations.length === 0
                  ? <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Relationships develop as you meet people.</Typography>
                  : <Stack spacing={0.75} sx={{ mt: 1 }}>{relations.map(([id, value]) => <Stack key={id} direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">{id.replaceAll("-", " ")}</Typography>
                    <Typography fontWeight={700}>{value}/100</Typography>
                  </Stack>)}</Stack>}
              </Grid>
            </Grid>
            <Divider sx={{ my: 2 }} />
            <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap" }}>
              <Typography variant="caption" color="text.secondary">Cultivation {save.cultivation} XP</Typography>
              <Typography variant="caption" color="text.secondary">Coins {save.coins}</Typography>
              <Typography variant="caption" color="text.secondary">Reputation {save.reputation}</Typography>
              <Typography variant="caption" color="text.secondary">Day {save.day}</Typography>
            </Stack>
          </Paper>
        </Box>
      )}

      {tab === "appearance" && (
        <Stack spacing={2.5} role="tabpanel" id="character-appearance-panel" aria-labelledby="character-appearance-tab">
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="overline" color="primary.main">Jianghu identity</Typography>
            <Grid container spacing={2} sx={{ mt: 0.25 }}>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">CLASS</Typography><Typography fontWeight={700}>{playerClass?.name ?? "Unassigned"}</Typography></Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">PROFESSIONS</Typography><Typography fontWeight={700}>{professionNames.join(", ") || "None"}</Typography></Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">SECT</Typography><Typography fontWeight={700}>{sect?.name ?? "Unaffiliated"}{save.sectRank ? " · " + save.sectRank : ""}</Typography></Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">FACTION</Typography><Typography fontWeight={700}>{faction?.name ?? "Independent Jianghu"}</Typography><Typography variant="caption" color="text.secondary">Reputation {save.factionReputation[save.factionId] ?? 0}</Typography></Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">CULTIVATION</Typography><Typography fontWeight={700}>{realm?.name ?? save.realm} · Stage {save.cultivationStage}</Typography></Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">HERB KNOWLEDGE</Typography><Typography fontWeight={700}>{save.knownHerbs.length} discovered</Typography></Grid>
            </Grid>
          </Paper>
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="overline" color="primary.main">Paths currently available</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>Unlocks are evaluated from saved quests, NPC trust, skills, cultivation, faction reputation and discovered herbs.</Typography>
            <Typography variant="subtitle2" sx={{ mt: 1.5, mb: 0.75 }}>Classes</Typography>
            <MuiStack direction="row" spacing={0.75} sx={{ flexWrap: "wrap" }}>
              {availableClasses.map((item) => <Chip key={item.id} size="small" variant="outlined" color={item.rarity === "legendary" ? "warning" : "default"} label={item.name} />)}
            </MuiStack>
            <Typography variant="subtitle2" sx={{ mt: 1.5, mb: 0.75 }}>Professions</Typography>
            <MuiStack direction="row" spacing={0.75} sx={{ flexWrap: "wrap" }}>
              {availableProfessions.map((item) => <Chip key={item.id} size="small" variant="outlined" color={item.rarity === "legendary" ? "warning" : "default"} label={item.name} />)}
            </MuiStack>
          </Paper>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, textAlign: "center", height: "100%" }}>
                <CharacterImageSlot parts={save.appearance.parts} height={500} label={`Jianghu full-body character portrait of ${save.name}`} characterName={save.name} view="full" />
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>Built-in portrait preview · no external art assets required.</Typography>
                <Typography variant="h5" sx={{ mt: 2 }}>{save.name}</Typography>
                <Chip label={title} color="primary" variant="outlined" sx={{ mt: 1 }} />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{save.realm} · Level {save.level}</Typography>
                <Divider sx={{ my: 2 }} />
                <Stack direction="row" justifyContent="space-between"><Typography variant="caption" color="text.secondary">Available coins</Typography><Typography fontWeight={700}>{save.coins}</Typography></Stack>
                <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}><Typography variant="caption" color="text.secondary">Unlocked cosmetics</Typography><Typography fontWeight={700}>{save.appearance.unlocked.length}</Typography></Stack>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <Stack spacing={2}>
                {editablePartSlots.length > 0 && (
                  <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
                    <Typography variant="h6">Character details</Typography>
                    <Typography variant="caption" color="text.secondary">Body, facial features and compatible equipment layers.</Typography>
                    <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
                      {editablePartSlots.map((slot) => (
                        <Grid key={slot.id} size={{ xs: 12, sm: 6 }}>
                          <FormControl fullWidth size="small">
                            <InputLabel id={`character-part-${slot.id}`}>{slot.label}</InputLabel>
                            <Select labelId={`character-part-${slot.id}`} label={slot.label} value={save.appearance.parts[slot.id]} disabled={disabled} onChange={(event) => changePart(slot.id, event.target.value)}>
                              {slot.options.map((option) => <MenuItem key={option.id} value={option.id}>{option.name}</MenuItem>)}
                            </Select>
                          </FormControl>
                        </Grid>
                      ))}
                    </Grid>
                  </Paper>
                )}
                <Typography variant="overline" color="text.secondary">APPEARANCE</Typography>
                {slots.map((slot) => (
                  <Paper key={slot.id} variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 1.5 }}>
                      <Box><Typography variant="h6">{slot.label}</Typography><Typography variant="caption" color="text.secondary">{slot.note}</Typography></Box>
                      <Chip size="small" variant="outlined" label={cosmeticCatalog[equipped[slot.id]]?.name ?? "Default"} />
                    </Stack>
                    <Grid container spacing={1}>
                      {Object.entries(cosmeticCatalog).filter(([, item]) => item.slot === slot.id).map(([id, item]) => {
                        const owned = save.appearance.unlocked.includes(id);
                        const active = equipped[slot.id] === id;
                        return <Grid key={id} size={{ xs: 12, sm: 6 }}>
                          <Paper variant="outlined" sx={{ p: 1.5, height: "100%", borderColor: active ? "primary.main" : "divider", bgcolor: active ? "rgba(198,161,106,.08)" : "background.paper" }}>
                            <Stack direction="row" spacing={1.25} alignItems="center">
                              <Box sx={{ width: 34, height: 34, flex: "0 0 auto", borderRadius: 1, border: "1px solid rgba(255,255,255,.16)", background: `linear-gradient(145deg, ${item.accent}, ${item.tone})` }} />
                              <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Typography fontWeight={700}>{item.name}</Typography>
                                <Typography variant="caption" color="text.secondary">{item.description}</Typography>
                              </Box>
                            </Stack>
                            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.25 }}>
                              <Typography variant="caption" color="text.secondary">{owned ? "Owned" : `${item.price} coins`}</Typography>
                              <Button size="small" disabled={disabled || active || (!owned && save.coins < item.price)} onClick={() => change(id)}>{active ? "Equipped" : owned ? `Equip ${item.name}` : `Unlock ${item.name}`}</Button>
                            </Stack>
                          </Paper>
                        </Grid>;
                      })}
                    </Grid>
                  </Paper>
                ))}
              </Stack>
            </Grid>
          </Grid>
        </Stack>
      )}
      {disabled && <Alert severity="info" variant="outlined">Character changes are paused while a shared campaign is active.</Alert>}
    </Stack>
  );
}
