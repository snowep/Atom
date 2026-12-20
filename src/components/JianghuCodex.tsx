"use client";

import { useState } from "react";
import { Alert, Box, Chip, Divider, Grid, Paper, Stack, Tab, Tabs, Typography } from "@mui/material";
import {
  CULTIVATION_REALMS,
  FACTIONS,
  HERB_CODEX,
  NPC_CODEX,
  PLAYER_CLASSES,
  PROFESSIONS,
  SECRET_QUEST_CHAINS,
  SECTS,
  WORLD_BACKGROUND_ART,
  type UnlockRequirement,
} from "@/jianghu/player-content";

type TabId = "classes" | "sects" | "realms" | "npcs" | "herbs" | "secrets" | "art";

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

export default function JianghuCodex() {
  const [tab, setTab] = useState<TabId>("classes");
  const tabs: { id: TabId; label: string }[] = [
    { id: "classes", label: "Classes & Jobs" },
    { id: "sects", label: "Sects & Factions" },
    { id: "realms", label: "Cultivation" },
    { id: "npcs", label: "NPCs" },
    { id: "herbs", label: "Herbs" },
    { id: "secrets", label: "Secret quests" },
    { id: "art", label: "World art" },
  ];

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="overline" color="primary.main">JIANGHU ARCHIVES</Typography>
        <Typography variant="h4" sx={{ mt: 0.5 }}>World Codex</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.75 }}>Classes, occupations, affiliations, cultivation, people, medicine and hidden paths.</Typography>
      </Box>
      <Paper variant="outlined" sx={{ px: 1, pt: 0.5 }}>
        <Tabs value={tab} onChange={(_, value: TabId) => setTab(value)} variant="scrollable" allowScrollButtonsMobile>
          {tabs.map((item) => <Tab key={item.id} value={item.id} label={item.label} />)}
        </Tabs>
      </Paper>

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

      {tab === "npcs" && <Grid container spacing={1.5}>
        {NPC_CODEX.map((npc) => <Grid key={npc.id} size={{ xs: 12, md: 6 }}>
          <Entry title={npc.name} subtitle={npc.role + " · " + npc.factionId} description={npc.disposition} chips={[...npc.questHooks, ...npc.relationships]} detail={"Secrets: " + npc.secrets.join(" ") + " Inventory: " + npc.tradeInventory.join(", ") + " Knowledge: " + npc.knownTopics.join(", ") + " Schedule: " + npc.schedule} />
        </Grid>)}
      </Grid>}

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

      {tab === "art" && <Stack spacing={1.5}>
        <Alert severity="info" variant="outlined">These are named WebP art slots for the Chinese ink-painting environment direction. The files are not populated yet.</Alert>
        <Grid container spacing={1.5}>
          {WORLD_BACKGROUND_ART.map((art) => <Grid key={art.id} size={{ xs: 12, md: 6 }}>
            <Entry title={art.title} subtitle={art.usage} description={art.style} detail={art.asset}/>
          </Grid>)}
        </Grid>
      </Stack>}
    </Stack>
  );
}
