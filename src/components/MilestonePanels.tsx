"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { Alert, Box, Button, Chip, Divider, LinearProgress, Paper, Stack as MuiStack, TextField, Typography as MuiTypography } from "@mui/material";
import type { NpcId, Save } from "@/jianghu/engine";
import { getCharacterAgeYears, getLifeStage } from "@/jianghu/character-lifecycle";
import { composeNpcFreeReply, getNpcReplySuggestions, interpretNpcReply } from "@/jianghu/npc-reply-composer";
import { npcNarrativeRegistry } from "@/jianghu/narrative-registry";
import {
  acceptDynamicQuest,
  claimDynamicQuest,
  getDynamicQuestOffers,
  getFactionRankSnapshot,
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
const starterMessages: Record<ConversationChoiceId, string> = {
  work: "Do you have any work that needs doing?",
  rumour: "Ask for a rumour",
  faction: "Which sect or faction do you serve?",
  history: "Tell me the history of this place.",
  personal: "Would you tell me about your past?",
  persuade: "Hear me out before you decide.",
  insight: "You seem troubled. What is bothering you?",
  intimidate: "You should reconsider your position.",
};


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
  const ageYears = getCharacterAgeYears(save.birthGameMinute, save.livingWorld.worldMinute);
  const lifeStageLabel = getLifeStage(ageYears).replace("-", " ");
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
      <Typography variant="h6" fontWeight={750}>Character progression</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {currentClass?.name ?? save.classId} · {activeProfessions.join(", ") || "No profession"} · {save.cultivationRealmId.replaceAll("-", " ")} · Stage {save.cultivationStage}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5, textTransform: "capitalize" }}>
        Age {ageYears} · {lifeStageLabel}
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

export function NpcConversation({ save, npcId, npcName, role, onAction, onClose, initialChoiceId, initialMessage }: {
  save: Save; npcId: NpcId; npcName: string; role: string; onAction: ActionHandler; onClose: () => void;
  initialChoiceId?: ConversationChoiceId; initialMessage?: string;
}) {
  type ConversationMessage = { id: number; speaker: string; text: string; topic?: string; tone?: string; check?: string };
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [replyDraft, setReplyDraft] = useState(() => initialMessage ?? (initialChoiceId ? starterMessages[initialChoiceId] : ""));
  const [replyError, setReplyError] = useState("");
  const [lastChoiceId, setLastChoiceId] = useState<ConversationChoiceId | undefined>(undefined);
  const [aiPending, setAiPending] = useState(false);
  const sendPendingRef = useRef(false);
  const lastSubmissionRef = useRef<{ message: string; at: number } | null>(null);
  const onActionRef = useRef(onAction);
  useEffect(() => { onActionRef.current = onAction; }, [onAction]);
  const lastNpcResponse = [...messages].reverse().find((message) => message.speaker !== "You")?.text ?? "";
  const conversationTurns = messages.filter((message) => message.speaker === "You").length;
  const suggestions = getNpcReplySuggestions(save, npcId, "", lastChoiceId, lastNpcResponse, conversationTurns);

  useEffect(() => {
    let active = true;
    void fetch("/api/ai-brain/memory?npcId=" + encodeURIComponent(npcId), { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<{ witnessedEvents?: Array<{ day: number; summary: string }> }> : null)
      .then((memory) => {
        if (!active || !memory?.witnessedEvents) return;
        const recalled = memory.witnessedEvents.filter((event) => event.summary.startsWith("Heard the player say:"))
          .slice(-4).flatMap((event, index) => {
            const exchange = event.summary.match(/^Heard the player say: "([\s\S]*?)"\. Replied: "([\s\S]*?)"\.$/);
            if (!exchange) return [];
            const firstId = index * 2;
            return [
              { id: firstId, speaker: "You", text: exchange[1], topic: "Earlier conversation" },
              { id: firstId + 1, speaker: npcName, text: exchange[2], topic: "Day " + event.day },
            ];
          });
        if (recalled.length) setMessages((current) => current.length ? current : recalled);
      }).catch(() => undefined);
    return () => { active = false; };
  }, [npcId, npcName]);

  const sendReply = useCallback(async (rawMessage: string, preparedChoiceId?: ConversationChoiceId) => {
    const message = rawMessage.trim();
    if (!message) { setReplyError("Write a message before sending it."); return; }
    if (message.length > 240) { setReplyError("Keep the message to 240 characters or fewer."); return; }
    if (aiPending || sendPendingRef.current) return;
    const now = Date.now();
    if (lastSubmissionRef.current?.message === message && now - lastSubmissionRef.current.at < 600) return;
    lastSubmissionRef.current = { message, at: now };
    sendPendingRef.current = true;
    const interpretation = preparedChoiceId ? { status: "matched" as const, choiceId: preparedChoiceId } : interpretNpcReply(save, npcId, message);
    let choiceId: ConversationChoiceId | undefined;
    let responseText: string;
    let responseTone: "warm" | "neutral" | "guarded" | "hostile" = "neutral";
    let check: string | undefined;
    let nextSave = save;
    let resultOk = true;

    if (interpretation.status === "invalid") { sendPendingRef.current = false; setReplyError(interpretation.message); return; }
    if (interpretation.status === "locked") {
      sendPendingRef.current = false;
      responseText = interpretation.message; responseTone = "guarded"; resultOk = false;
    } else if (interpretation.status === "matched") {
      choiceId = interpretation.choiceId;
      const resolution = resolveNpcConversationChoice(save, npcId, choiceId);
      nextSave = resolution.save; responseText = resolution.result.text; responseTone = resolution.result.tone; resultOk = resolution.result.ok;
      check = resolution.check ? resolution.check.skill + " check: d20 " + resolution.check.roll + " "
        + (resolution.check.modifier >= 0 ? "+" : "") + resolution.check.modifier + " = " + resolution.check.total
        + " vs DC " + resolution.check.difficulty + " — " + (resolution.check.success ? "success" : "failure") + "." : undefined;
      onActionRef.current({ save: resolution.save, ok: resolution.result.ok, message: resolution.result.text });
    } else {
      const freeReply = composeNpcFreeReply(save, npcId, message);
      responseText = freeReply.text; responseTone = freeReply.tone;
    }

    const profile = npcNarrativeRegistry[npcId];
    if (npcName === "Unknown traveler") responseText = responseText.replaceAll(profile.canonicalName, npcName);
    if (role === "Occupation unknown") responseText = responseText.replaceAll(profile.publicIdentity, "the traveler");
    const trustDelta = (nextSave.npcStates[npcId]?.trust ?? 0) - (save.npcStates[npcId]?.trust ?? 0);
    const affinityDelta = (nextSave.npcStates[npcId]?.affinity ?? 0) - (save.npcStates[npcId]?.affinity ?? 0);
    void fetch("/api/ai-brain/memory", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ npcId, playerMessage: message, npcReply: responseText, place: save.place, day: save.day, trustDelta, affinityDelta }),
    }).catch(() => undefined);

    setReplyDraft(""); setReplyError("");
    let finalText = responseText;
    try {
      const rawConfig = window.localStorage.getItem("atom.ai-brain.config.v1");
      const config = rawConfig ? JSON.parse(rawConfig) as { enabled?: boolean; baseUrl?: string; model?: string; temperature?: number; maxTokens?: number; memoryContext?: "focused" | "balanced" | "deep" } : null;
      const apiKey = window.sessionStorage.getItem("atom.ai-brain.session-key") ?? "";
      if (config?.enabled && config.baseUrl?.trim() && apiKey.trim() && config.model?.trim()) {
        setAiPending(true);
        const response = await fetch("/api/ai-brain/dialogue", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ baseUrl: config.baseUrl, apiKey, model: config.model, temperature: config.temperature,
            maxTokens: config.maxTokens, memoryContext: config.memoryContext, npcId, npcName, npcRole: role,
            playerMessage: message, canonicalReply: responseText, recentTurns: messages.slice(-8).map((entry) => ({ speaker: entry.speaker, text: entry.text })) }),
        });
        if (response.ok) {
          const payload = await response.json() as { dialogue?: unknown };
          if (typeof payload.dialogue === "string" && payload.dialogue.trim()) finalText = payload.dialogue.trim();
        }
      }
    } catch {
      // Deterministic NPC wording remains available if the optional provider fails.
    } finally { setAiPending(false); }

    if (interpretation.status !== "matched") {
      const conversationSave = structuredClone(save);
      conversationSave.journal = [...conversationSave.journal, {
        id: "npc-chat-" + npcId + "-" + save.day + "-" + save.journal.length,
        day: save.day,
        title: "Conversation with " + npcName,
        text: "You: " + message + " · " + npcName + ": " + finalText,
      }].slice(-200);
      onActionRef.current({ save: conversationSave, ok: resultOk, message: finalText });
    }

    setMessages((current) => {
      const nextId = (current.at(-1)?.id ?? -1) + 1;
      const topic = choiceId ? topicLabels[choiceId] : "Conversation";
      return [...current, { id: nextId, speaker: "You", text: message, topic },
        { id: nextId + 1, speaker: npcName, text: finalText, topic, tone: responseTone, check }].slice(-16);
    });
    if (choiceId) setLastChoiceId(choiceId);
    if (!resultOk) setReplyError("");
    sendPendingRef.current = false;
  }, [save, npcId, npcName, role, messages, aiPending]);

  return (
    <Paper variant="outlined" sx={{ mt: 2.25, p: { xs: 2, md: 2.5 }, borderColor: "rgba(196,160,106,.3)", backgroundColor: "rgba(196,160,106,.025)" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="primary.main">Conversation</Typography>
          <Typography variant="h6" fontWeight={750}>{npcName}</Typography>
          <Typography variant="caption" color="text.secondary">{role}</Typography>
        </Box>
        <Button size="small" color="inherit" onClick={onClose}>Close</Button>
      </Stack>
      {messages.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Speak naturally. Introduce yourself, ask a question, explain your reasons, disagree, or say what is on your mind.
        </Typography>
      ) : (
        <Stack spacing={1.25} sx={{ mt: 1.5, maxHeight: { xs: 280, sm: 340 }, overflowY: "auto", pr: 0.5, overscrollBehavior: "contain" }}>
          {messages.map((message) => (
            <Box key={message.id} sx={{ alignSelf: message.speaker === "You" ? "flex-end" : "stretch", maxWidth: message.speaker === "You" ? "92%" : "100%" }}>
              <Typography variant="overline" color={message.speaker === "You" ? "text.secondary" : "primary.main"}>{message.speaker === "You" ? "Your reply" : message.speaker}</Typography>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, borderColor: message.speaker === "You" ? "divider" : "rgba(196,160,106,.3)", backgroundColor: message.speaker === "You" ? "rgba(145,162,143,.08)" : "rgba(196,160,106,.045)" }}>
                <Typography variant="body1" sx={{ lineHeight: 1.75 }}>{message.text}</Typography>
                {message.check && <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>{message.check}</Typography>}
                {message.tone && <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5, textTransform: "capitalize" }}>{message.tone}</Typography>}
              </Paper>
            </Box>
          ))}
        </Stack>
      )}
      <Divider sx={{ my: 1.5 }} />
      <Typography variant="subtitle2" fontWeight={700}>You could ask…</Typography>
      <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mt: 0.75 }}>
        {suggestions.map((suggestion) => <Chip key={suggestion.id} clickable variant="outlined" label={suggestion.message}
          disabled={aiPending} onClick={() => void sendReply(suggestion.message, suggestion.choiceId)} />)}
      </Stack>
      {aiPending && <Alert severity="info" sx={{ mt: 1 }}>The optional AI Brain is composing the NPC&apos;s wording. Atom has already resolved any game action.</Alert>}
      <TextField fullWidth size="small" multiline minRows={2} maxRows={4} disabled={aiPending} value={replyDraft}
        onChange={(event) => { setReplyDraft(event.target.value.slice(0, 240)); setReplyError(""); }}
        onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendReply(replyDraft); } }}
        placeholder="Write anything you want to say. Suggestions are optional."
        slotProps={{ htmlInput: { maxLength: 240, "aria-label": "Search prepared replies or write a custom NPC reply" } }}
        helperText={replyDraft.length + "/240 · Enter to send · Shift+Enter for a new line"} sx={{ mt: 1.5 }} />
      {replyError && <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>{replyError}</Alert>}
      <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1 }}>
        <Button variant="contained" size="small" disabled={!replyDraft.trim() || aiPending} onClick={() => void sendReply(replyDraft)}>Send reply</Button>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.25 }}>
        Atom handles D20 checks and world effects. Ordinary conversation never changes character or world state by itself.
      </Typography>
    </Paper>
  );
}

export function CombatManeuverControls({ save, onAction, disabled = false }: { save: Save; onAction: ActionHandler; disabled?: boolean }) {
  if (!save.combat) return null;
  const round = save.combat.round;
  const used = save.progress[`combat-bonus-used:${round}`] === "1";
  return (
    <Paper variant="outlined" sx={{ mt: 1.5, p: 2, backgroundColor: "rgba(255,255,255,.015)" }}>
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
