"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Paper,
  Stack as MuiStack,
  TextField,
  Typography as MuiTypography,
} from "@mui/material";
import { signIn, useSession } from "next-auth/react";
import { npcsAtLocation, places, questDefinitions, stories } from "@/jianghu/engine";
import type { Item, Place, QuestId, Save } from "@/jianghu/engine";
import { mergeCampaignWorld } from "@/lib/campaigns/engine";
import type { CampaignAction, CampaignWorld } from "@/lib/campaigns/engine";
import JianghuArtwork from "@/components/JianghuArtwork";

type ResponsiveValue = string | Record<string, string>;

function Stack({ justifyContent, alignItems, flexWrap, gap, sx, ...props }: ComponentProps<typeof MuiStack> & { justifyContent?: ResponsiveValue; alignItems?: ResponsiveValue; flexWrap?: "nowrap" | "wrap" | "wrap-reverse"; gap?: number | string }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(justifyContent ? { justifyContent } : {}), ...(alignItems ? { alignItems } : {}), ...(flexWrap ? { flexWrap } : {}), ...(gap !== undefined ? { gap } : {}) }} />;
}

function Typography({ fontWeight, letterSpacing, sx, ...props }: ComponentProps<typeof MuiTypography> & { fontWeight?: number; letterSpacing?: string }) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}), ...(letterSpacing ? { letterSpacing } : {}) }} />;
}

type Props = {
  enabled: boolean;
  save: Save;
  onSaveChange: (save: Save) => void;
  onActiveChange: (active: boolean) => void;
};

type CampaignSummary = {
  id: string;
  name: string;
  scene: Place;
  stateVersion: number;
  role: "owner" | "player" | "spectator";
  currentTurnUserId: string | null;
};

type CloudCharacter = { id: string; name: string; revision: number; gameVersion: number };

type CampaignHistoryEntry = { id: string; actorUserId: string; resultVersion: number; message: string; createdAt: string };

type CampaignDetail = {
  campaign: {
    id: string;
    name: string;
    scene: Place;
    stateVersion: number;
    currentTurnUserId: string | null;
    world: CampaignWorld;
  };
  myRole: "owner" | "player" | "spectator";
  members: Array<{
    userId: string;
    role: "owner" | "player" | "spectator";
    turnOrder: number;
    characterId: string;
    characterName: string;
    online: boolean;
  }>;
};

const encounterByPlace: Record<Place, string | null> = {
  village: null,
  forest: "Bamboo Bandit",
  valley: "Wild Boar",
  sect: "Outer Disciple",
  shrine: "Shrine Wraith",
  market: null,
  "river-town": "River Thug",
  "mountain-pass": "Mountain Wolf",
  "abandoned-mine": "Mine Raider",
  "hidden-grove": "Grove Warden",
};

export default function CampaignPanel(props: Props) {
  if (!props.enabled) return null;
  return <ConfiguredCampaignPanel {...props} />;
}

function ConfiguredCampaignPanel({ save, onSaveChange, onActiveChange }: Props) {
  const { data, status } = useSession();
  const [open, setOpen] = useState(false);
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [characters, setCharacters] = useState<CloudCharacter[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CampaignDetail | null>(null);
  const [history, setHistory] = useState<CampaignHistoryEntry[]>([]);
  const [campaignName, setCampaignName] = useState("A Jianghu Chronicle");
  const [selectedCharacterId, setSelectedCharacterId] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [createdInvite, setCreatedInvite] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const saveRef = useRef(save);
  useEffect(() => { saveRef.current = save; }, [save]);

  const refreshLists = useCallback(async () => {
    const [campaignResponse, characterResponse] = await Promise.all([
      fetch("/api/campaigns", { cache: "no-store" }),
      fetch("/api/cloud/characters", { cache: "no-store" }),
    ]);
    if (campaignResponse.ok) {
      const result = await campaignResponse.json() as { campaigns: CampaignSummary[] };
      setCampaigns(result.campaigns);
    } else if (campaignResponse.status !== 503) {
      setMessage("Could not load your campaigns.");
    }
    if (characterResponse.ok) {
      const result = await characterResponse.json() as { characters: CloudCharacter[] };
      setCharacters(result.characters);
      if (!selectedCharacterId && result.characters[0]) setSelectedCharacterId(result.characters[0].id);
    } else if (characterResponse.status !== 503) {
      setMessage("Could not load your cloud characters.");
    }
  }, [selectedCharacterId]);

  const refreshDetail = useCallback(async (id: string, currentSave: Save) => {
    const response = await fetch(`/api/campaigns/${id}`, { cache: "no-store" });
    if (!response.ok) {
      const result = await response.json().catch(() => ({})) as { error?: string };
      setMessage(result.error ?? "Campaign could not be refreshed.");
      return;
    }
    const result = await response.json() as CampaignDetail;
    setDetail(result);
    const historyResponse = await fetch(`/api/campaigns/${id}/actions`, { cache: "no-store" });
    if (historyResponse.ok) {
      const historyResult = await historyResponse.json() as { actions: CampaignHistoryEntry[] };
      setHistory(historyResult.actions);
    }
    const myMember = result.members.find((member) => member.userId === data?.user?.id);
    if (myMember) {
      const characterResponse = await fetch(`/api/cloud/characters/${myMember.characterId}`, { cache: "no-store" });
      if (characterResponse.ok) {
        const character = await characterResponse.json() as { save: Save };
        const synchronized = mergeCampaignWorld(character.save, result.campaign.world);
        if (JSON.stringify(currentSave) !== JSON.stringify(synchronized)) onSaveChange(synchronized);
      }
    }
  }, [data?.user?.id, onSaveChange]);

  useEffect(() => {
    if (!data?.user?.id) return;
    let active = true;
    const storedId = localStorage.getItem(`jianghu-active-campaign:${data.user.id}`);
    if (!storedId) return;
    void fetch(`/api/campaigns/${storedId}`, { cache: "no-store" })
      .then((response) => {
        if (active && response.ok) {
          setActiveId(storedId);
          onActiveChange(true);
        } else if (active && response.status === 404) {
          localStorage.removeItem(`jianghu-active-campaign:${data.user.id}`);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [data?.user?.id, onActiveChange]);

  useEffect(() => {
    if (!open || !activeId || !data?.user?.id) return;
    const heartbeat = () => {
      void fetch(`/api/campaigns/${activeId}/presence`, { method: "POST" });
      void refreshDetail(activeId, saveRef.current);
    };
    heartbeat();
    const interval = setInterval(heartbeat, 15_000);
    return () => clearInterval(interval);
  }, [open, activeId, data?.user?.id, refreshDetail]);

  const ensureCloudCharacter = async () => {
    if (selectedCharacterId) return selectedCharacterId;
    if (characters[0]) {
      setSelectedCharacterId(characters[0].id);
      return characters[0].id;
    }
    const response = await fetch("/api/cloud/characters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ save }),
    });
    const result = await response.json() as { id?: string; revision?: number; error?: string };
    if (!response.ok || !result.id) throw new Error(result.error ?? "Could not upload the current character.");
    setCharacters((current) => [...current, { id: result.id!, name: save.name, revision: result.revision ?? 1, gameVersion: save.version }]);
    setSelectedCharacterId(result.id);
    return result.id;
  };

  const createCampaign = async () => {
    setBusy(true);
    setMessage("");
    try {
      const characterId = await ensureCloudCharacter();
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: campaignName, characterId }),
      });
      const result = await response.json() as { id?: string; error?: string };
      if (!response.ok || !result.id) throw new Error(result.error ?? "Campaign creation failed.");
      setActiveId(result.id);
      localStorage.setItem(`jianghu-active-campaign:${data?.user?.id}`, result.id);
      setCreatedInvite("");
      onActiveChange(true);
      await refreshLists();
      setMessage("Campaign created. You own this party.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Campaign creation failed.");
    } finally {
      setBusy(false);
    }
  };

  const joinCampaign = async () => {
    setBusy(true);
    setMessage("");
    try {
      const characterId = await ensureCloudCharacter();
      const response = await fetch("/api/campaigns/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: inviteCode.trim(), characterId }),
      });
      const result = await response.json() as { campaignId?: string; error?: string };
      if (!response.ok || !result.campaignId) throw new Error(result.error ?? "Could not join the campaign.");
      setActiveId(result.campaignId);
      localStorage.setItem(`jianghu-active-campaign:${data?.user?.id}`, result.campaignId);
      onActiveChange(true);
      setInviteCode("");
      await refreshLists();
      setMessage("Joined the campaign.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not join the campaign.");
    } finally {
      setBusy(false);
    }
  };

  const createInvite = async () => {
    if (!activeId) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/campaigns/${activeId}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "player", usesRemaining: 4, expiresInHours: 168 }),
      });
      const result = await response.json() as { code?: string; error?: string };
      if (!response.ok || !result.code) throw new Error(result.error ?? "Invitation could not be created.");
      setCreatedInvite(result.code);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Invitation could not be created.");
    } finally {
      setBusy(false);
    }
  };

  const assignTurn = async (userId: string) => {
    if (!activeId || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/campaigns/${activeId}/turn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) setMessage(result.error ?? "Turn assignment failed.");
      else await refreshDetail(activeId, save);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Turn assignment failed.");
    } finally {
      setBusy(false);
    }
  };

  const leaveCampaign = async () => {
    if (!activeId || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/campaigns/${activeId}/leave`, { method: "POST" });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setMessage(result.error ?? "Could not leave the campaign.");
        return;
      }
      setActiveId(null);
      if (data?.user?.id) localStorage.removeItem(`jianghu-active-campaign:${data.user.id}`);
      setDetail(null);
      setCreatedInvite("");
      onActiveChange(false);
      await refreshLists();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not leave the campaign.");
    } finally {
      setBusy(false);
    }
  };

  const deleteCampaign = async () => {
    if (!activeId || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/campaigns/${activeId}/delete`, { method: "POST" });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setMessage(result.error ?? "Campaign could not be deleted.");
        return;
      }
      setActiveId(null);
      if (data?.user?.id) localStorage.removeItem(`jianghu-active-campaign:${data.user.id}`);
      setDetail(null);
      setCreatedInvite("");
      onActiveChange(false);
      await refreshLists();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Campaign could not be deleted.");
    } finally {
      setBusy(false);
    }
  };

  const submitAction = async (action: CampaignAction) => {
    if (busy || !activeId || !detail || detail.campaign.currentTurnUserId !== data?.user?.id || detail.myRole === "spectator") return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/campaigns/${activeId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseVersion: detail.campaign.stateVersion, action }),
      });
      const result = await response.json() as { save?: Save; message?: string; error?: string; currentVersion?: number };
      if (!response.ok || !result.save) {
        setMessage(result.error ?? "Campaign action was rejected.");
        await refreshDetail(activeId, save);
        return;
      }
      onSaveChange(result.save);
      setMessage(result.message ?? "Action committed.");
      await refreshDetail(activeId, save);
      await refreshLists();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Campaign action failed.");
    } finally {
      setBusy(false);
    }
  };

  const isMyTurn = !!detail && detail.campaign.currentTurnUserId === data?.user?.id && detail.myRole !== "spectator";
  const activeStory = stories.find((story) => save.progress[story.id]);
  const activeNode = activeStory ? activeStory.nodes.find((node) => node.id === save.progress[activeStory.id]) : undefined;
  const availableStories = useMemo(() => stories.filter((story) => {
    if (story.place !== save.place || save.completed.includes(story.id) || save.progress[story.id]) return false;
    if (story.requiresFlags?.some((flag) => !save.flags.includes(flag))) return false;
    if (story.requiresAnyFlags?.length && !story.requiresAnyFlags.some((flag) => save.flags.includes(flag))) return false;
    if (story.requiresCompleted?.some((id) => !save.completed.includes(id))) return false;
    return true;
  }), [save]);

  if (status === "loading") return <CircularProgress size={18} aria-label="Loading party account" />;
  if (!data?.user) return <Button size="small" variant="outlined" onClick={() => void signIn("google")}>Sign in for party play</Button>;

  return (
    <>
      <Button size="small" variant="outlined" onClick={() => { setOpen(true); void refreshLists(); }}>Party</Button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
        <DialogTitle sx={{ fontFamily: "Georgia, serif" }}>Shared campaign</DialogTitle>
        <DialogContent dividers aria-busy={busy}>
          <Stack spacing={2}>
            {message && <Alert role="status" aria-live="polite" severity={message.toLowerCase().includes("failed") || message.toLowerCase().includes("could not") || message.toLowerCase().includes("rejected") ? "warning" : "info"}>{message}</Alert>}
            {!activeId ? (
              <>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700}>Create a campaign</Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1 }}>
                    <TextField size="small" fullWidth label="Campaign name" value={campaignName} onChange={(event) => setCampaignName(event.target.value)} />
                    <TextField select size="small" label="Cloud character" value={selectedCharacterId} onChange={(event) => setSelectedCharacterId(event.target.value)} sx={{ minWidth: 210 }}>
                      {characters.map((character) => <MenuItem key={character.id} value={character.id}>{character.name}</MenuItem>)}
                      {!characters.length && <MenuItem value="">Upload current character</MenuItem>}
                    </TextField>
                    <Button variant="contained" disabled={busy || !campaignName.trim()} onClick={() => void createCampaign()}>{busy ? <CircularProgress size={18} /> : "Create"}</Button>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">If no cloud character exists, the current local character is uploaded first.</Typography>
                </Paper>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700}>Join with an invitation</Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1 }}>
                    <TextField size="small" fullWidth label="Invitation code" value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} />
                    <Button variant="outlined" disabled={busy || !inviteCode.trim()} onClick={() => void joinCampaign()}>{busy ? <CircularProgress size={18} /> : "Join"}</Button>
                  </Stack>
                </Paper>
                <Divider />
                <Typography variant="subtitle2" color="text.secondary">Your campaigns</Typography>
                {campaigns.length ? (
                  <List dense>
                    {campaigns.map((campaign) => (
                      <ListItem key={campaign.id} disableGutters secondaryAction={<Button size="small" disabled={busy} onClick={() => { setActiveId(campaign.id); localStorage.setItem(`jianghu-active-campaign:${data.user.id}`, campaign.id); onActiveChange(true); }}>Open</Button>}>
                        <ListItemText primary={campaign.name} secondary={`${places[campaign.scene].name} · ${campaign.role} · revision ${campaign.stateVersion}`} />
                      </ListItem>
                    ))}
                  </List>
                ) : <Typography variant="body2" color="text.secondary">No shared campaigns yet.</Typography>}
              </>
            ) : detail ? (
              <>
                <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1}>
                  <Box>
                    <Typography variant="h6" fontWeight={750}>{detail.campaign.name}</Typography>
                    <Typography variant="body2" color="text.secondary">{places[detail.campaign.scene].name} · Day {detail.campaign.world.day} · {detail.campaign.world.hour.toString().padStart(2, "0")}:{detail.campaign.world.minute.toString().padStart(2, "0")}</Typography>
                  </Box>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <Chip size="small" label={isMyTurn ? "YOUR TURN" : "WAITING"} color={isMyTurn ? "success" : "default"} />
                    <Chip size="small" label={`v${detail.campaign.stateVersion}`} variant="outlined" />
                  </Stack>
                </Stack>
                <JianghuArtwork place={detail.campaign.scene} height={108}/>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Stack direction="row" justifyContent="space-between" sx={{ alignItems: "center" }}>
                    <Typography variant="subtitle1" fontWeight={700}>Party members</Typography>
                    {detail.myRole === "owner" && <Button size="small" onClick={() => void createInvite()} disabled={busy}>Create invite</Button>}
                  </Stack>
                  <List dense>
                    {detail.members.map((member) => (
                      <ListItem key={member.userId} disableGutters secondaryAction={detail.myRole === "owner" && member.role !== "spectator" && member.userId !== detail.campaign.currentTurnUserId ? <Button size="small" onClick={() => void assignTurn(member.userId)}>Assign turn</Button> : undefined}>
                        <Avatar sx={{ width: 34, height: 34, bgcolor: "rgba(194,161,107,.14)", color: "primary.main", fontSize: 14 }}>{member.characterName.slice(0, 1).toUpperCase()}</Avatar>
                        <ListItemText sx={{ ml: 1.25 }} primary={member.characterName} secondary={member.role} />
                        <Chip size="small" variant="outlined" color={member.online ? "success" : "default"} label={member.online ? "Online" : "Away"} sx={{ mr: 1 }} />
                        {member.userId === detail.campaign.currentTurnUserId && <Chip size="small" color="success" label="Turn" />}
                      </ListItem>
                    ))}
                  </List>
                  {createdInvite && <Alert severity="success">Invitation code: <strong>{createdInvite}</strong></Alert>}
                </Paper>
                {history.length > 0 && (
                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="subtitle1" fontWeight={700}>Recent party actions</Typography>
                    <List dense>
                      {history.slice(-8).reverse().map((entry) => (
                        <ListItem key={entry.id} disableGutters>
                          <ListItemText primary={entry.message} secondary={`Revision ${entry.resultVersion} · ${new Date(entry.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`} />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                )}
                {isMyTurn && (
                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="subtitle1" fontWeight={700}>Your turn</Typography>
                    {save.combat ? (
                      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                        <Button variant="contained" onClick={() => void submitAction({ type: "combat-turn", move: "attack" })} disabled={busy}>Attack</Button>
                        <Button variant="outlined" onClick={() => void submitAction({ type: "combat-turn", move: "guard" })} disabled={busy}>Guard</Button>
                        <Button color="warning" onClick={() => void submitAction({ type: "combat-turn", move: "flee" })} disabled={busy}>Retreat</Button>
                      </Stack>
                    ) : (
                      <>
                        <Typography variant="caption" color="text.secondary">Travel, gather, train, cultivate, rest, or continue the shared story.</Typography>
                        <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1 }}>
                          {places[save.place].links.map((place) => <Button key={place} size="small" variant="outlined" disabled={busy} onClick={() => void submitAction({ type: "travel", place })}>Travel · {places[place].name}</Button>)}
                          {places[save.place].resources.map((item: Item) => <Button key={item} size="small" variant="outlined" disabled={busy} onClick={() => void submitAction({ type: "gather", item })}>Gather · {item}</Button>)}
                          <Button size="small" variant="outlined" disabled={busy} onClick={() => void submitAction({ type: "train" })}>Train</Button>
                          <Button size="small" variant="outlined" disabled={busy} onClick={() => void submitAction({ type: "cultivate" })}>Cultivate</Button>
                          <Button size="small" variant="outlined" disabled={busy} onClick={() => void submitAction({ type: "rest" })}>Rest</Button>
                          {encounterByPlace[save.place] && <Button size="small" color="warning" variant="outlined" disabled={busy} onClick={() => void submitAction({ type: "start-combat", enemy: encounterByPlace[save.place]! })}>Start encounter</Button>}
                          {npcsAtLocation(save).map((person) => (
                            <Box key={person.id} sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>
                              <Button size="small" variant="outlined" disabled={busy} onClick={() => void submitAction({ type: "interact-npc", npc: person.id, interaction: "talk" })}>Talk · {person.name}</Button>
                              <Button size="small" variant="text" disabled={busy} onClick={() => void submitAction({ type: "interact-npc", npc: person.id, interaction: "rumor" })}>Ask rumor</Button>
                            </Box>
                          ))}
                          {(save.place === "village" || save.place === "market") && Object.entries(questDefinitions).map(([questId, quest]) => {
                            const id = questId as QuestId;
                            const state = save.quests[id];
                            const prerequisiteMet = !quest.prerequisite || save.quests[quest.prerequisite].claimed;
                            if (!state.accepted && !state.claimed && prerequisiteMet) {
                              return <Button key={id} size="small" variant="outlined" disabled={busy} onClick={() => void submitAction({ type: "accept-quest", questId: id })}>Accept · {quest.title}</Button>;
                            }
                            if (state.accepted && !state.claimed && state.progress >= quest.target) {
                              return <Button key={id} size="small" variant="contained" disabled={busy} onClick={() => void submitAction({ type: "claim-quest", questId: id })}>Claim · {quest.title}</Button>;
                            }
                            return null;
                          })}
                        </Stack>
                      </>
                    )}
                    {activeStory && activeNode ? (
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="subtitle2">{activeNode.title}</Typography>
                        <Typography variant="body2" color="text.secondary">{activeNode.text}</Typography>
                        <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1 }}>
                          {activeNode.choices.map((choice) => <Button key={choice.id} size="small" variant="contained" disabled={busy} onClick={() => void submitAction({ type: "story-choice", storyId: activeStory.id, choiceId: choice.id })}>{choice.label}</Button>)}
                        </Stack>
                      </Box>
                    ) : availableStories.length > 0 ? (
                      <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
                        {availableStories.map((story) => <Button key={story.id} size="small" variant="contained" disabled={busy} onClick={() => void submitAction({ type: "begin-story", storyId: story.id })}>Begin · {story.title}</Button>)}
                      </Stack>
                    ) : null}
                  </Paper>
                )}
                {!isMyTurn && <Alert severity="info">Waiting for the current turn owner. Shared actions are validated by the server.</Alert>}
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  <Button color="inherit" disabled={busy} onClick={() => void refreshDetail(activeId, save)}>Refresh</Button>
                  {detail.myRole !== "owner" && <Button color="inherit" disabled={busy} onClick={() => void leaveCampaign()}>Leave party</Button>}
                  {detail.myRole === "owner" && <Button color="error" disabled={busy} onClick={() => void deleteCampaign()}>Delete campaign</Button>}
                </Stack>
              </>
            ) : <CircularProgress size={22} />}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
