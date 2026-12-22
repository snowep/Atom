"use client";

import { useState, type ComponentProps } from "react";
import { Alert, Box, Button, Chip, Divider, LinearProgress, Paper, Stack as MuiStack, Typography as MuiTypography } from "@mui/material";
import type { NpcId, Save } from "@/jianghu/engine";
import { npcNarrativeRegistry } from "@/jianghu/narrative-registry";
import {
  acceptDynamicQuest,
  claimDynamicQuest,
  getDynamicQuestOffers,
  getFactionRankSnapshot,
  getNpcConversationChoices,
  getTerritoryGovernance,
  getUnlockableContent,
  performCombatFeint,
  resolveNpcConversationChoice,
  unlockPlayerPath,
  type ConversationChoiceId,
  type DynamicQuestId,
} from "@/jianghu/milestone-systems";

type ResponsiveValue = string | Record<string, string>;

function Stack({ justifyContent, alignItems, flexWrap, gap, sx, ...props }: ComponentProps<typeof MuiStack> & {
  justifyContent?: ResponsiveValue;
  alignItems?: ResponsiveValue;
  flexWrap?: ResponsiveValue;
  gap?: number | string;
}) {
  return <MuiStack {...props} sx={{
    ...(sx as object),
    ...(justifyContent ? { justifyContent } : {}),
    ...(alignItems ? { alignItems } : {}),
    ...(flexWrap ? { flexWrap } : {}),
    ...(gap !== undefined ? { gap } : {}),
  }} />;
}

function Typography({ fontWeight, textAlign, sx, ...props }: ComponentProps<typeof MuiTypography> & {
  fontWeight?: number;
  textAlign?: ResponsiveValue;
}) {
  return <MuiTypography {...props} sx={{
    ...(sx as object),
    ...(fontWeight !== undefined ? { fontWeight } : {}),
    ...(textAlign ? { textAlign } : {}),
  }} />;
}

type ActionResult = { save: Save; ok: boolean; message: string };
type ActionHandler = (result: ActionResult) => void;

export function FactionGovernancePanel({ save }: { save: Save }) {
  const rank = getFactionRankSnapshot(save);
  const territories = getTerritoryGovernance(save);
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
      <Typography variant="h6" fontWeight={750}>Faction and territory</Typography>
      {rank ? (
        <Box sx={{ mt: 1.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={700}>Rank and reputation</Typography>
              <Typography variant="body2" color="text.secondary">{rank.name} · {rank.rank} · {rank.reputation} reputation</Typography>
            </Box>
            {rank.nextRank && <Chip size="small" label={rank.nextRank} variant="outlined" />}
          </Stack>
          {rank.progressToNext !== null && (
            <Box sx={{ mt: 1 }}>
              <LinearProgress aria-label={`${rank.name} rank progress`} variant="determinate" value={rank.progressPercent} />
              <Typography variant="caption" color="text.secondary">{rank.progressToNext} reputation to the next rank</Typography>
            </Box>
          )}
        </Box>
      ) : (
        <Alert severity="info" sx={{ mt: 1 }}>No recognized faction affiliation is selected.</Alert>
      )}
      <Divider sx={{ my: 2 }} />
      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>Territorial control</Typography>
      <Stack spacing={1}>
        {territories.map((territory) => (
          <Box key={territory.id}>
            <Stack direction="row" justifyContent="space-between" gap={1}>
              <Typography variant="body2" fontWeight={650}>{territory.name}</Typography>
              <Typography variant="caption" color="text.secondary" textAlign="right">{territory.controller}</Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ flex: 1 }}><LinearProgress aria-label={`${territory.name} pressure`} variant="determinate" value={territory.pressure} color={territory.contested ? "warning" : "primary"} /></Box>
              <Typography variant="caption" color="text.secondary" sx={{ minWidth: 94, textAlign: "right" }}>
                {territory.contested ? "Contested" : "Stable"} · {territory.pressure} pressure
              </Typography>
            </Stack>
          </Box>
        ))}
      </Stack>
    </Paper>
  );
}

export function CharacterProgressionPanel({ save, onAction, disabled = false }: { save: Save; onAction: ActionHandler; disabled?: boolean }) {
  const content = getUnlockableContent(save);
  const currentClass = content.classes.find((item) => item.id === save.classId);
  const availableClasses = content.classes.filter((item) => item.unlocked && item.id !== save.classId);
  const availableProfessions = content.professions.filter((item) => item.unlocked && !save.professionIds.includes(item.id));
  const activeProfessions = save.professionIds.map((id) => content.professions.find((item) => item.id === id)?.name ?? id);
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
      <Typography variant="h6" fontWeight={750}>Character progression</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {currentClass?.name ?? save.classId} · {activeProfessions.join(", ") || "No profession"} · {save.cultivationRealmId.replaceAll("-", " ")} · Stage {save.cultivationStage}
      </Typography>
      {(content.nextRealm || content.cultivationXpToNextStage > 0) && (
        <Box sx={{ mt: 1.5 }}>
          <Stack direction="row" justifyContent="space-between" gap={1}>
            <Typography variant="caption" color="text.secondary">Cultivation stage progress</Typography>
            <Typography variant="caption" color="text.secondary">{content.cultivationProgress}/100 XP</Typography>
          </Stack>
          <LinearProgress aria-label="Cultivation stage progress" variant="determinate" value={content.cultivationProgress} />
        </Box>
      )}
      {content.nextRealm && (
        <Alert severity="info" icon={false} sx={{ mt: 1.5 }}>
          <Typography variant="subtitle2" fontWeight={700}>Next realm: {content.nextRealm.name}</Typography>
          <Typography variant="body2">{content.nextRealm.breakthrough}</Typography>
        </Alert>
      )}
      <Divider sx={{ my: 2 }} />
      <Typography variant="subtitle2" fontWeight={700}>Available martial paths</Typography>
      {availableClasses.length === 0 ? <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>No additional class paths meet their requirements yet.</Typography> : (
        <Stack spacing={1} sx={{ mt: 1 }}>
          {availableClasses.map((entry) => (
            <Stack key={entry.id} direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} gap={1}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" fontWeight={700}>{entry.name}</Typography>
                <Typography variant="caption" color="text.secondary">{entry.description}</Typography>
              </Box>
              <Button size="small" variant="outlined" disabled={disabled} onClick={() => onAction(unlockPlayerPath(save, "class", entry.id))}>Adopt path</Button>
            </Stack>
          ))}
        </Stack>
      )}
      <Divider sx={{ my: 2 }} />
      <Typography variant="subtitle2" fontWeight={700}>Available professions</Typography>
      {availableProfessions.length === 0 ? <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>No additional professions meet their requirements yet.</Typography> : (
        <Stack spacing={1} sx={{ mt: 1 }}>
          {availableProfessions.map((entry) => (
            <Stack key={entry.id} direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} gap={1}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" fontWeight={700}>{entry.name}</Typography>
                <Typography variant="caption" color="text.secondary">{entry.description}</Typography>
              </Box>
              <Button size="small" variant="outlined" disabled={disabled} onClick={() => onAction(unlockPlayerPath(save, "profession", entry.id))}>Learn profession</Button>
            </Stack>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

export function DynamicQuestBoard({ save, onAction, disabled = false }: { save: Save; onAction: ActionHandler; disabled?: boolean }) {
  const offers = getDynamicQuestOffers(save);
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
      <Typography variant="h6" fontWeight={750}>Living-world requests</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        Requests are generated from current NPC relationships and territorial pressure. Their objectives are checked against the saved world state.
      </Typography>
      {offers.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>No additional requests are available in the current world state.</Typography>
      ) : (
        <Stack spacing={1.5} sx={{ mt: 1.5 }}>
          {offers.map((offer) => (
            <Box key={offer.id}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                <Typography variant="subtitle2" fontWeight={700}>{offer.title}</Typography>
                <Chip size="small" label={offer.status === "ready" ? "Ready to claim" : offer.status === "accepted" ? "In progress" : "Available"} color={offer.status === "ready" ? "success" : "default"} variant="outlined" />
              </Stack>
              <Typography variant="caption" color="text.secondary">From {offer.giver}</Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>{offer.description}</Typography>
              {offer.status === "accepted" || offer.status === "ready" ? (
                <Box sx={{ mt: 0.75 }}>
                  <LinearProgress aria-label={`${offer.title} progress`} variant="determinate" value={Math.max(0, Math.min(100, (offer.progress / Math.max(1, offer.target)) * 100))} />
                  <Button size="small" sx={{ mt: 0.5 }} disabled={disabled || offer.status !== "ready"} onClick={() => onAction(claimDynamicQuest(save, offer.id as DynamicQuestId))}>Claim reward</Button>
                </Box>
              ) : (
                <Button size="small" sx={{ mt: 0.5 }} disabled={disabled} onClick={() => onAction(acceptDynamicQuest(save, offer.id as DynamicQuestId))}>Accept request</Button>
              )}
            </Box>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

export function NpcConversation({ save, npcId, npcName, role, onAction, onClose }: {
  save: Save;
  npcId: NpcId;
  npcName: string;
  role: string;
  onAction: ActionHandler;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<Array<{ id: number; topic: string; text: string; tone: string; check?: string }>>([]);
  const choices = getNpcConversationChoices(save, npcId);
  const choose = (choiceId: ConversationChoiceId) => {
    const resolution = resolveNpcConversationChoice(save, npcId, choiceId);
    const check = resolution.check
      ? `${resolution.check.skill} check: d20 ${resolution.check.roll} ${resolution.check.modifier >= 0 ? "+" : ""}${resolution.check.modifier} = ${resolution.check.total} vs DC ${resolution.check.difficulty} — ${resolution.check.success ? "success" : "failure"}.`
      : undefined;
    const topicLabels: Record<ConversationChoiceId, string> = {
      work: "Work and requests",
      rumour: "Local rumour",
      faction: "Faction ties",
      history: "Local history",
      personal: "Personal story",
      persuade: "Persuasion",
      insight: "Insight",
      intimidate: "Intimidation",
    };
    const profile = npcNarrativeRegistry[npcId];
    let displayText = resolution.result.text;
    if (npcName === "Unknown traveler") displayText = displayText.replaceAll(profile.canonicalName, npcName);
    if (role === "Occupation unknown") displayText = displayText.replaceAll(profile.publicIdentity, "the traveler");
    setMessages((current) => [...current, { id: (current.at(-1)?.id ?? -1) + 1, topic: topicLabels[choiceId], text: displayText, tone: resolution.result.tone, check }].slice(-8));
    onAction({ save: resolution.save, ok: resolution.result.ok, message: resolution.result.text });
  };
  return (
    <Paper role="status" aria-live="polite" variant="outlined" sx={{ mt: 2.25, p: { xs: 2, md: 2.5 }, borderColor: "primary.main" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="primary.main">Conversation</Typography>
          <Typography variant="h6" fontWeight={750}>{npcName}</Typography>
          <Typography variant="caption" color="text.secondary">{role}</Typography>
        </Box>
        <Button size="small" color="inherit" onClick={onClose}>Close</Button>
      </Stack>
      {messages.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Choose how to approach the conversation.</Typography>
      ) : (
        <Stack spacing={1} sx={{ mt: 1.5 }}>
          {messages.map((message) => (
            <Box key={message.id}>
              <Typography variant="overline" color="primary.main">{message.topic}</Typography>
              <Typography variant="body1" sx={{ lineHeight: 1.75 }}>{message.text}</Typography>
              {message.check && <Typography variant="caption" color="text.secondary">{message.check}</Typography>}
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", textTransform: "capitalize" }}>{message.tone}</Typography>
            </Box>
          ))}
        </Stack>
      )}
      <Divider sx={{ my: 1.5 }} />
      <Stack direction="row" flexWrap="wrap" gap={0.75}>
        {choices.map((choice) => (
          <Button key={choice.id} size="small" variant="outlined" onClick={() => choose(choice.id)}>{choice.label}</Button>
        ))}
      </Stack>
    </Paper>
  );
}

export function CombatManeuverControls({ save, onAction, disabled = false }: { save: Save; onAction: ActionHandler; disabled?: boolean }) {
  if (!save.combat) return null;
  const round = save.combat.round;
  const used = save.progress[`combat-bonus-used:${round}`] === "1";
  return (
    <Paper variant="outlined" sx={{ mt: 1.5, p: 1.5 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
        <Box>
          <Typography variant="subtitle2" fontWeight={750}>Bonus action</Typography>
          <Typography variant="caption" color="text.secondary">Feint · Deception against the target&apos;s defence. Success grants advantage on your next attack this round.</Typography>
        </Box>
        <Button size="small" variant="outlined" disabled={disabled || used || save.health <= 0} onClick={() => onAction(performCombatFeint(save))}>Feint</Button>
      </Stack>
      {used && <Typography variant="caption" color="text.secondary">Bonus action used this round.</Typography>}
    </Paper>
  );
}
