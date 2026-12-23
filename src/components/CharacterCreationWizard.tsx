"use client";

import { useState } from "react";
import {
  Alert, Box, Button, Card, CardActionArea, CardContent, Chip, Divider,
  LinearProgress, Paper, Slider, Stack as MuiStack, Typography as MuiTypography,
} from "@mui/material";
import type { ChangeEvent, ComponentProps, Dispatch, SetStateAction } from "react";
import CharacterImageSlot from "@/components/CharacterImageSlot";
import { defaultCharacterParts } from "@/jianghu/character-assets";
import {
  ATTRIBUTE_POINT_BUDGET, martialPathCatalog, originCatalog,
  type Attribute, type MartialPathId, type OriginId,
} from "@/jianghu/engine";
import { FACTIONS, PLAYER_CLASSES, PROFESSIONS, SECTS, type PlayerClassId, type ProfessionId } from "@/jianghu/player-content";

type Props = {
  draftName: string;
  setDraftName: Dispatch<SetStateAction<string>>;
  draftOrigin: OriginId;
  setDraftOrigin: Dispatch<SetStateAction<OriginId>>;
  draftPath: MartialPathId;
  setDraftPath: Dispatch<SetStateAction<MartialPathId>>;
  draftClass: PlayerClassId;
  setDraftClass: Dispatch<SetStateAction<PlayerClassId>>;
  draftProfession: ProfessionId;
  setDraftProfession: Dispatch<SetStateAction<ProfessionId>>;
  draftSect: string;
  setDraftSect: Dispatch<SetStateAction<string>>;
  draftFaction: string;
  setDraftFaction: Dispatch<SetStateAction<string>>;
  draftAttributes: Record<Attribute, number>;
  setDraftAttributes: Dispatch<SetStateAction<Record<Attribute, number>>>;
  onCreate: () => void;
};

type ResponsiveValue = string | Record<string, string>;
function Stack({ justifyContent, alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & { justifyContent?: ResponsiveValue; alignItems?: ResponsiveValue }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(justifyContent ? { justifyContent } : {}), ...(alignItems ? { alignItems } : {}) }} />;
}
function Typography({ fontWeight, letterSpacing, fontSize, sx, ...props }: ComponentProps<typeof MuiTypography> & { fontWeight?: number; letterSpacing?: string; fontSize?: number }) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}), ...(letterSpacing ? { letterSpacing } : {}), ...(fontSize !== undefined ? { fontSize } : {}) }} />;
}

const steps = [
  { title: "Identity", subtitle: "What shall the Jianghu call you?" },
  { title: "Background", subtitle: "Where did your story begin?" },
  { title: "Martial path", subtitle: "How did you learn to fight?" },
  { title: "Calling", subtitle: "What is your first discipline?" },
  { title: "Allegiance", subtitle: "Who, if anyone, do you stand with?" },
  { title: "Attributes", subtitle: "Shape your starting strengths." },
  { title: "Review", subtitle: "Confirm the life you are entering." },
];

const attributeLabels: Record<Attribute, string> = {
  strength: "Strength",
  agility: "Agility",
  constitution: "Constitution",
  perception: "Perception",
  spirit: "Spirit",
  charisma: "Charisma",
};

function ChoiceCard({ title, detail, selected, onClick, meta }: {
  title: string; detail: string; selected: boolean; onClick: () => void; meta?: string;
}) {
  return (
    <Card variant="outlined" sx={{
      height: "100%", borderColor: selected ? "primary.main" : "divider",
      bgcolor: selected ? "action.selected" : "background.paper",
      transition: "border-color 160ms ease, background-color 160ms ease",
    }}>
      <CardActionArea component="button" type="button" onClick={onClick} aria-pressed={selected} sx={{ height: "100%", alignItems: "stretch", textAlign: "left" }}>
        <CardContent sx={{ p: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
            <Typography fontWeight={700}>{title}</Typography>
            {selected && <Chip size="small" color="primary" label="Selected" />}
          </Stack>
          {meta && <Typography variant="overline" color="primary.main">{meta}</Typography>}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, lineHeight: 1.65 }}>{detail}</Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export default function CharacterCreationWizard(props: Props) {
  const [step, setStep] = useState(0);
  const used = Object.values(props.draftAttributes).reduce((sum, value) => sum + value, 0);
  const remaining = ATTRIBUTE_POINT_BUDGET - used;
  const origin = originCatalog[props.draftOrigin];
  const path = martialPathCatalog[props.draftPath];
  const selectedClass = PLAYER_CLASSES.find((item) => item.id === props.draftClass);
  const selectedProfession = PROFESSIONS.find((item) => item.id === props.draftProfession);
  const selectedFaction = FACTIONS.find((item) => item.id === props.draftFaction);
  const selectedSect = SECTS.find((item) => item.id === props.draftSect);
  const canContinue = step !== 0 || (props.draftName.trim().length > 0 && props.draftName.trim().length <= 24);
  const canCreate = canContinue && remaining === 0;

  const changeAttribute = (attribute: Attribute, value: number) => {
    const otherPoints = used - props.draftAttributes[attribute];
    if (otherPoints + value <= ATTRIBUTE_POINT_BUDGET) {
      props.setDraftAttributes((current) => ({ ...current, [attribute]: value }));
    }
  };

  return (
    <Box sx={{ minHeight: "100dvh", py: { xs: 2, md: 5 }, px: { xs: 1.5, md: 2 }, bgcolor: "background.default" }}>
      <Box sx={{ maxWidth: 1080, mx: "auto" }}>
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, mb: 2.5 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
            <Box>
              <Typography variant="overline" color="primary.main" letterSpacing=".16em">JIANGHU · CHARACTER CREATION</Typography>
              <Typography variant="h4" sx={{ mt: .5, fontSize: { xs: 27, md: 36 } }}>A life before the Jianghu</Typography>
              <Typography color="text.secondary" sx={{ mt: .5 }}>Build your character through seven short decisions. Your choices determine your starting circumstances.</Typography>
            </Box>
            <Chip label={`STEP ${step + 1} / ${steps.length}`} variant="outlined" />
          </Stack>
          <LinearProgress aria-label="Character creation progress" variant="determinate" value={((step + 1) / steps.length) * 100} sx={{ mt: 2.5, height: 5, borderRadius: 5 }} />
          <Stack direction="row" spacing={1} sx={{ mt: 1.5, overflowX: "auto", pb: .5 }}>
            {steps.map((item, index) => (
              <Chip key={item.title} size="small" label={item.title} color={index === step ? "primary" : index < step ? "default" : "default"} variant={index === step ? "filled" : "outlined"} />
            ))}
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: { xs: 2, md: 4 } }}>
          <Typography variant="overline" color="primary.main">DECISION {String(step + 1).padStart(2, "0")}</Typography>
          <Typography variant="h4" sx={{ mt: .5, fontSize: { xs: 25, md: 32 } }}>{steps[step].title}</Typography>
          <Typography color="text.secondary" sx={{ mt: .75, mb: 3 }}>{steps[step].subtitle}</Typography>

          {step === 0 && (
            <Stack spacing={2} sx={{ maxWidth: 620 }}>
              <Typography variant="body2" color="text.secondary">Choose the name that will appear in your journal, dialogue, and Jianghu records.</Typography>
              <Box component="label" htmlFor="character-name">
                <Typography variant="subtitle2" sx={{ mb: .75 }}>Character name</Typography>
                <Box component="input" id="character-name" value={props.draftName} maxLength={24} onChange={(event: ChangeEvent<HTMLInputElement>) => props.setDraftName(event.target.value)} placeholder="Enter a name" sx={{
                  width: "100%", boxSizing: "border-box", p: 1.75, borderRadius: 1,
                  border: "1px solid", borderColor: "divider", bgcolor: "background.default",
                  color: "text.primary", font: "inherit", outlineOffset: 2,
                  "&:focus": { borderColor: "primary.main", outline: "1px solid", outlineColor: "primary.main" },
                }} />
              </Box>
              <Typography variant="caption" color="text.secondary">{props.draftName.trim().length}/24 characters. This name can be changed later through character identity settings.</Typography>
            </Stack>
          )}

          {step === 1 && (
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">Your background gives you a small set of starting attribute modifiers. It does not lock you into a future class.</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 1.5 }}>
                {Object.entries(originCatalog).map(([id, item]) => (
                  <ChoiceCard key={id} title={item.name} detail={item.description} selected={props.draftOrigin === id} onClick={() => { props.setDraftOrigin(id as OriginId); if (id !== "sect-disciple") props.setDraftSect("none"); }} meta={Object.entries(item.modifiers).map(([key, value]) => `${attributeLabels[key as Attribute]} ${value > 0 ? "+" : ""}${value}`).join(" · ") || "No attribute modifier"} />
                ))}
              </Box>
            </Stack>
          )}

          {step === 2 && (
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">This determines your initial technique and the skill that receives its first training level.</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 1.5 }}>
                {Object.entries(martialPathCatalog).map(([id, item]) => (
                  <ChoiceCard key={id} title={item.name} detail={item.description} selected={props.draftPath === id} onClick={() => props.setDraftPath(id as MartialPathId)} meta={`Starting technique · ${item.activeTechnique}`} />
                ))}
              </Box>
            </Stack>
          )}

          {step === 3 && (
            <Stack spacing={3}>
              <Box>
                <Typography variant="h6" sx={{ mb: .5 }}>Starting class</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Your initial combat or support role. Other classes can be unlocked through play.</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, gap: 1.5 }}>
                  {PLAYER_CLASSES.filter((item) => item.unlock.length === 0).map((item) => (
                    <ChoiceCard key={item.id} title={item.name} detail={item.description} selected={props.draftClass === item.id} onClick={() => props.setDraftClass(item.id)} meta={item.combatRole} />
                  ))}
                </Box>
              </Box>
              <Divider />
              <Box>
                <Typography variant="h6" sx={{ mb: .5 }}>Starting profession</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Choose a practical occupation. It provides a direction for non-combat activities.</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, gap: 1.5 }}>
                  {PROFESSIONS.filter((item) => item.unlock.length === 0).map((item) => (
                    <ChoiceCard key={item.id} title={item.name} detail={item.description} selected={props.draftProfession === item.id} onClick={() => props.setDraftProfession(item.id)} meta={item.category} />
                  ))}
                </Box>
              </Box>
            </Stack>
          )}

          {step === 4 && (
            <Stack spacing={3}>
              <Box>
                <Typography variant="h6" sx={{ mb: .5 }}>Sect affiliation</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>A sect connection is only available to a former sect disciple. Admission to other sects happens in the world.</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, gap: 1.5 }}>
                  <ChoiceCard title="Unaffiliated" detail="Begin without a sect rank or institutional obligations." selected={props.draftSect === "none"} onClick={() => props.setDraftSect("none")} />
                  {props.draftOrigin === "sect-disciple" && <ChoiceCard title="Azure Mountain Sect" detail="Retain your outer-disciple affiliation and its responsibilities." selected={props.draftSect === "azure-mountain"} onClick={() => props.setDraftSect("azure-mountain")} meta="Outer disciple" />}
                </Box>
              </Box>
              <Divider />
              <Box>
                <Typography variant="h6" sx={{ mb: .5 }}>Faction allegiance</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Choose the network you are closest to at the beginning of your journey.</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, gap: 1.5 }}>
                  {FACTIONS.filter((item) => ["justice-alliance", "heavenly-demon", "merchant-guild", "independent"].includes(item.id)).map((item) => (
                    <ChoiceCard key={item.id} title={item.name} detail={item.description} selected={props.draftFaction === item.id} onClick={() => props.setDraftFaction(item.id)} />
                  ))}
                </Box>
              </Box>
            </Stack>
          )}

          {step === 5 && (
            <Stack spacing={2}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ flexWrap: "wrap", gap: 1 }}>
                <Box>
                  <Typography variant="h6">Attribute allocation</Typography>
                  <Typography variant="body2" color="text.secondary">Allocate exactly {ATTRIBUTE_POINT_BUDGET} points. Each attribute accepts 0–3.</Typography>
                </Box>
                <Chip color={remaining === 0 ? "success" : "default"} variant="outlined" label={`${remaining} points remaining`} />
              </Stack>
              {(["strength", "agility", "constitution", "perception", "spirit", "charisma"] as Attribute[]).map((attribute) => {
                const base = 5 + props.draftAttributes[attribute] + (origin.modifiers[attribute] ?? 0);
                return (
                  <Box key={attribute} sx={{ p: 2, border: 1, borderColor: "divider", borderRadius: 1.5 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography fontWeight={650}>{attributeLabels[attribute]}</Typography>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="caption" color="text.secondary">Starting value</Typography>
                        <Typography fontWeight={700} sx={{ fontVariantNumeric: "tabular-nums" }}>{base}</Typography>
                      </Stack>
                    </Stack>
                    <Slider aria-label={attributeLabels[attribute]} value={props.draftAttributes[attribute]} min={0} max={3} step={1} marks={[{ value: 0, label: "0" }, { value: 1, label: "1" }, { value: 2, label: "2" }, { value: 3, label: "3" }]} onChange={(_, value) => changeAttribute(attribute, Array.isArray(value) ? value[0] : value)} />
                  </Box>
                );
              })}
              <Alert severity="info" variant="outlined">Your starting attributes are permanent. Further growth comes from training, cultivation, and events during play.</Alert>
            </Stack>
          )}

          {step === 6 && (
            <Stack spacing={2.5}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center">
                <CharacterImageSlot
                  parts={defaultCharacterParts()}
                  size={152}
                  height={190}
                  view="full"
                  label={`Pixel-art character preview for ${props.draftName.trim() || "your new disciple"}`}
                  characterName={props.draftName}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="h5">{props.draftName.trim()}</Typography>
                  <Typography color="text.secondary">A new life begins in Willowbank Village.</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>This is the initial pixel-art appearance. Body, facial features, robes, equipment and expressions can be customized in Character Studio after creation.</Typography>
                </Box>
              </Stack>
              <Divider />
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, gap: 2 }}>
                {[
                  ["Background", origin.name, origin.description],
                  ["Martial path", path.name, `${path.description} First technique: ${path.activeTechnique}.`],
                  ["Class", selectedClass?.name ?? "Unassigned", selectedClass?.description ?? ""],
                  ["Profession", selectedProfession?.name ?? "None", selectedProfession?.description ?? ""],
                  ["Sect", selectedSect?.name ?? "Unaffiliated", selectedSect ? "Outer Disciple" : "No starting sect affiliation."],
                  ["Faction", selectedFaction?.name ?? "Independent Jianghu", selectedFaction?.description ?? ""],
                ].map(([label, value, detail]) => (
                  <Paper key={label} variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="overline" color="primary.main">{label}</Typography>
                    <Typography fontWeight={700}>{value}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{detail}</Typography>
                  </Paper>
                ))}
              </Box>
              <Box>
                <Typography variant="h6" sx={{ mb: 1 }}>Starting attributes</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)" }, gap: 1 }}>
                  {(["strength", "agility", "constitution", "perception", "spirit", "charisma"] as Attribute[]).map((attribute) => (
                    <Paper key={attribute} variant="outlined" sx={{ p: 1.5 }}>
                      <Typography variant="caption" color="text.secondary">{attributeLabels[attribute]}</Typography>
                      <Typography variant="h5" fontWeight={700}>{5 + props.draftAttributes[attribute] + (origin.modifiers[attribute] ?? 0)}</Typography>
                    </Paper>
                  ))}
                </Box>
              </Box>
              <Alert severity="info" variant="outlined">The preview uses the default appearance. You can customize its individual parts in Character Studio after character creation.</Alert>
            </Stack>
          )}

          <Divider sx={{ my: 3 }} />
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
            <Button color="inherit" disabled={step === 0} onClick={() => setStep((current) => Math.max(0, current - 1))}>Back</Button>
            {step < steps.length - 1 ? (
              <Button variant="contained" disabled={!canContinue} onClick={() => setStep((current) => Math.min(steps.length - 1, current + 1))}>Continue</Button>
            ) : (
              <Button variant="contained" size="large" disabled={!canCreate} onClick={props.onCreate}>Begin your journey</Button>
            )}
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}
