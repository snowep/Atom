"use client";

import { useId, useState } from "react";
import useMediaQuery from "@mui/material/useMediaQuery";
import GamePageHeader from "./GamePageHeader";
import { npcIdentityKnown, type NpcId, type Save } from "@/jianghu/engine";
import { Alert, Box, Chip, Divider, Grid, Link, Paper, Stack, Tab, Tabs, Typography } from "@mui/material";
import {
  CULTIVATION_REALMS,
  FACTIONS,
  HERB_CODEX,
  NPC_CODEX,
  PLAYER_CLASSES,
  PROFESSIONS,
  SECRET_QUEST_CHAINS,
  SECTS,
  type UnlockRequirement,
} from "@/jianghu/player-content";

type TabId = "classes" | "sects" | "realms" | "npcs" | "herbs" | "secrets" | "rules";
const concealedNpcNames = new Set<NpcId>(["caravan-scout", "grove-hermit", "mu-qing", "black-veil-envoy"]);
const concealedNpcOccupations = new Set<NpcId>(["shen-yue", "abbess-lian", "black-veil-envoy"]);

function requirementText(requirements: readonly UnlockRequirement[]) {
  if (!requirements.length) return "Available at character creation";
  return requirements.map((requirement) => {
    switch (requirement.kind) {
      case "flag": return "World flag: " + String(requirement.id);
      case "quest": return "Complete quest: " + String(requirement.id);
      case "npc-trust": return "Trust " + String(requirement.npcId) + " · " + String(requirement.minimum) + "+";
      case "skill": return String(requirement.skillId) + " skill · Lv " + String(requirement.minimum) + "+";
      case "realm": return "Cultivation realm: " + String(requirement.minimumRealmId);
      case "faction-reputation": return String(requirement.factionId) + " reputation · " + String(requirement.minimum) + "+";
      case "herb-knowledge": return "Know herb: " + String(requirement.herbId);
      default: return "Special requirement";
    }
  }).join(" · ");
}

function Entry({ title, subtitle, description, chips = [], detail }: {
  title: string;
  subtitle?: string;
  description: string;
  chips?: string[];
  detail?: string;
}) {
  return (
    <Paper variant="outlined" sx={{ p: 2, height: "100%", display: "flex", flexDirection: "column", gap: 1 }}>
      <Box>
        <Typography sx={{ fontWeight: 750 }}>{title}</Typography>
        {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>{description}</Typography>
      {chips.length > 0 && <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>{chips.map((chip) => <Chip key={chip} size="small" variant="outlined" label={chip}/>)}</Stack>}
      {detail && <Typography variant="caption" color="primary.main" sx={{ mt: "auto", pt: 0.5 }}>{detail}</Typography>}
    </Paper>
  );
}

export default function JianghuCodex({ save }: { save: Save }) {
  const [tab, setTab] = useState<TabId>("classes");
  const compact = useMediaQuery("(max-width:899px)");
  const tabPrefix = useId().replace(/:/g, "");
  const tabId = (id: TabId) => `${tabPrefix}-tab-${id}`;
  const panelId = (id: TabId) => `${tabPrefix}-panel-${id}`;
  const tabs: { id: TabId; label: string }[] = [
    { id: "classes", label: "Classes & Jobs" },
    { id: "sects", label: "Sects & Factions" },
    { id: "realms", label: "Cultivation" },
    { id: "npcs", label: "NPCs" },
    { id: "herbs", label: "Herbs" },
    { id: "secrets", label: "Secret quests" },
    { id: "rules", label: "Rules & credits" },
  ];

  return (
    <Stack spacing={2.5}>
      <GamePageHeader eyebrow="JIANGHU ARCHIVES" title="World Codex" description="Classes, occupations, affiliations, cultivation, people, medicine and hidden paths."/>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "188px minmax(0, 1fr)" }, gap: 2.5, alignItems: "start" }}>
        <Paper variant="outlined" sx={{ p: 0.5, minWidth: 0, position: { md: "sticky" }, top: 88 }}>
          <Tabs
            value={tab}
            onChange={(_, value: TabId) => setTab(value)}
            aria-label="World Codex topics"
            orientation={compact ? "horizontal" : "vertical"}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{
              maxHeight: compact ? "none" : "calc(100dvh - 112px)",
              "& .MuiTab-root": { minWidth: 0, minHeight: 44, alignItems: "flex-start", textAlign: "left", whiteSpace: "normal", px: 1.5 },
            }}
          >
            {tabs.map((item) => (
              <Tab
                key={item.id}
                id={tabId(item.id)}
                aria-controls={panelId(item.id)}
                value={item.id}
                label={item.label}
              />
            ))}
          </Tabs>
        </Paper>
        <Box sx={{ minWidth: 0 }}>
          {tabs.filter((item) => item.id !== tab).map((item) => (
            <Box
              key={item.id}
              role="tabpanel"
              id={panelId(item.id)}
              aria-labelledby={tabId(item.id)}
              hidden
            />
          ))}
          <Box
            role="tabpanel"
            id={panelId(tab)}
            aria-labelledby={tabId(tab)}
            tabIndex={0}
          >

      {tab === "classes" && <Stack spacing={2}>
        <Box><Typography variant="h6">Martial and specialist classes</Typography><Typography variant="body2" color="text.secondary">Combat identity and signature techniques.</Typography></Box>
        <Grid container spacing={1.5}>
          {PLAYER_CLASSES.map((item) => <Grid key={item.id} size={{ xs: 12, md: 6 }}>
            <Entry title={item.name} subtitle={item.category + " · " + item.rarity} description={item.description} chips={[item.combatRole, ...item.signatureSkills]} detail={"Unlock: " + requirementText(item.unlock)} />
          </Grid>)}
        </Grid>
        <Divider />
        <Box><Typography variant="h6">Professions and occupations</Typography><Typography variant="body2" color="text.secondary">Economic, scholarly, crafting and support paths. A profession is separate from a martial class.</Typography></Box>
        <Grid container spacing={1.5}>
          {PROFESSIONS.map((item) => <Grid key={item.id} size={{ xs: 12, md: 6 }}>
            <Entry title={item.name} subtitle={item.category + " · " + item.rarity} description={item.description} chips={[...item.specialties]} detail={"Unlock: " + requirementText(item.unlock)} />
          </Grid>)}
        </Grid>
      </Stack>}

      {tab === "sects" && <Stack spacing={2}>
        <Box><Typography variant="h6">Sects</Typography><Typography variant="body2" color="text.secondary">Formal martial schools with doctrines, admission trials and internal ranks.</Typography></Box>
        <Grid container spacing={1.5}>
          {SECTS.map((item) => <Grid key={item.id} size={{ xs: 12, md: 6 }}>
            <Entry title={item.name} subtitle={item.alignment + " · " + item.region} description={item.doctrine} chips={[...item.ranks]} detail={"Entry: " + item.entry + " · Arts: " + item.signatureArts.join(", ")} />
          </Grid>)}
        </Grid>
        <Divider />
        <Typography variant="h6">Factions</Typography>
        <Grid container spacing={1.5}>
          {FACTIONS.map((item) => <Grid key={item.id} size={{ xs: 12, md: 6 }}>
            <Entry title={item.name} subtitle={item.alignment} description={item.description} chips={[...item.reputationTracks, ...item.ranks]} detail={"Rank thresholds: " + item.rankThresholds.join(" / ") + " reputation · Rivals: " + (item.rivals.length ? item.rivals.join(", ") : "None recorded")} />
          </Grid>)}
        </Grid>
      </Stack>}

      {tab === "realms" && <Stack spacing={1.25}>
        <Alert severity="info" variant="outlined">Realm names and breakthrough conditions are authored. Realm costs, stage progress and save migration are being integrated separately.</Alert>
        {CULTIVATION_REALMS.map((realm) => <Paper key={realm.id} variant="outlined" sx={{ p: 2 }}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1 }}>
            <Box><Typography sx={{ fontWeight: 750 }}>{realm.order}. {realm.name}</Typography><Typography variant="caption" color="text.secondary">{realm.stages} stages</Typography></Box>
            <Chip size="small" label={realm.order <= 4 ? "Mortal ranks" : "Cultivation"} variant="outlined"/>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{realm.description}</Typography>
          <Typography variant="caption" color="primary.main" sx={{ display: "block", mt: 0.75 }}>Breakthrough: {realm.breakthrough}</Typography>
        </Paper>)}
      </Stack>}

      {tab === "npcs" && <Stack spacing={1.5}>
        <Alert severity="info" variant="outlined">NPC names and occupations are added to your codex as you discover them. Speak with people and use the available skill checks to learn more.</Alert>
        <Grid container spacing={1.5}>
          {NPC_CODEX.map((npc) => { const id = npc.id as NpcId; const nameKnown = !concealedNpcNames.has(id) || npcIdentityKnown(save, id, "name"); const occupationKnown = !concealedNpcOccupations.has(id) || npcIdentityKnown(save, id, "occupation"); const profileKnown = nameKnown && occupationKnown; return <Grid key={npc.id} size={{ xs: 12, md: 6 }}>
            <Entry title={nameKnown ? npc.name : "Unknown individual"} subtitle={(occupationKnown ? npc.role : "Occupation unknown") + " · " + (profileKnown ? npc.factionId : "unconfirmed affiliation")} description={profileKnown ? npc.disposition : "You have not learned enough about this person yet."} chips={profileKnown ? [...npc.questHooks, ...npc.relationships] : []} detail={profileKnown ? "Secrets: " + npc.secrets.join(" ") + " Inventory: " + npc.tradeInventory.join(", ") + " Knowledge: " + npc.knownTopics.join(", ") + " Schedule: " + npc.schedule : undefined} />
          </Grid>; })}
        </Grid>
      </Stack>}

      {tab === "herbs" && <Grid container spacing={1.5}>
        {HERB_CODEX.map((herb) => <Grid key={herb.id} size={{ xs: 12, md: 6 }}>
          <Entry title={herb.name} subtitle={herb.category + " · " + herb.rarity} description={herb.appearance + " " + herb.lore} chips={[...herb.habitats, ...herb.seasons]} detail={"Properties: " + herb.properties.join(", ") + " · Uses: " + herb.uses.join(", ") + " · Caution: " + herb.cautions} />
        </Grid>)}
      </Grid>}

      {tab === "secrets" && <Stack spacing={2}>
        <Alert severity="warning" variant="outlined">These quest chains are intentionally hidden in normal play. The codex reveals their existence for playtest review; NPC dialogue and quest activation remain condition-gated.</Alert>
        {SECRET_QUEST_CHAINS.map((chain) => <Paper key={chain.id} variant="outlined" sx={{ p: 2 }}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1 }}>
            <Typography variant="h6">{chain.title}</Typography><Chip size="small" label={chain.rarity} color="warning" variant="outlined"/>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{chain.reveal}</Typography>
          <Stack spacing={1.25} sx={{ mt: 2 }}>
            {chain.stages.map((stage, index) => <Box key={stage.id} sx={{ pl: 1.5, borderLeft: 2, borderColor: "divider" }}>
              <Typography sx={{ fontWeight: 700 }}>{index + 1}. {stage.title}</Typography>
              <Typography variant="caption" color="text.secondary">Given by {stage.giverNpcId}</Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>{stage.objective}</Typography>
              <Typography variant="caption" color="primary.main">Requires: {requirementText(stage.requirements)}</Typography>
            </Box>)}
          </Stack>
          <Typography variant="caption" color="warning.main" sx={{ display: "block", mt: 1.5 }}>Hidden reward: {chain.hiddenRewardId}</Typography>
        </Paper>)}
      </Stack>}

      {tab === "rules" && <Stack spacing={1.5}>
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Typography variant="h6">Rules reference</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, lineHeight: 1.75 }}>
            Atom uses the 2024 System Reference Document 5.2.1 as the reference for its D20 rules implementation. Wuxia setting, cultivation, factions, characters and story content are original Atom material.
          </Typography>
          <Divider sx={{ my: 2 }} />
          <Typography variant="body2" sx={{ lineHeight: 1.8 }}>
            This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at{" "}
            <Link href="https://www.dndbeyond.com/srd" target="_blank" rel="noreferrer">D&D Beyond SRD 5.2.1</Link>.
            The SRD 5.2.1 is licensed under the{" "}
            <Link href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noreferrer">Creative Commons Attribution 4.0 International License</Link>.
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2, lineHeight: 1.7 }}>
            Atom is an independent project and is not affiliated with or endorsed by Wizards of the Coast LLC. D&D and related marks remain the property of their respective owner.
          </Typography>
        </Paper>
        <Alert severity="info" variant="outlined">
          The SRD is a rules reference, not a setting or art source. Additional character-creation, combat and condition rules are being integrated release by release.
        </Alert>
      </Stack>}
          </Box>
        </Box>
      </Box>
    </Stack>
  );
}
