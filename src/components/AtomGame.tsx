"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert, Box, Button, Chip, Container, Divider, LinearProgress, Paper, Stack,
  Tab, Tabs, Typography,
} from "@mui/material";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import TimelineOutlinedIcon from "@mui/icons-material/TimelineOutlined";
import CosmicOriginTimeline from "@/components/CosmicOriginTimeline";
import GitHubUpdateNotifier from "@/components/GitHubUpdateNotifier";
import {
  advanceTime, canAfford, createInitialSave, formatAmount, formatDuration,
  getRates, getStructureCost, MILESTONES, parseSave, purchaseStructure,
  RESOURCE_INFO, SAVE_KEY, STRUCTURES, unlockMilestone,
} from "@/game/engine";
import type { GameSave, ResourceId, StructureId } from "@/game/types";

type View = "universe" | "evolution" | "chronicle";

const resourceOrder: ResourceId[] = ["energy", "quarks", "electrons", "hydrogen", "helium"];

const resourceArtwork: Record<ResourceId, string> = {
  energy: "/illustrations/cosmic-origin.svg", quarks: "/illustrations/quarks.svg",
  electrons: "/illustrations/electron.svg", hydrogen: "/illustrations/hydrogen.svg",
  helium: "/illustrations/helium.svg",
};
const structureArtwork: Record<StructureId, string> = {
  quantumField: "/illustrations/cosmic-origin.svg", particleCondenser: "/illustrations/quarks.svg",
  stellarNursery: "/illustrations/atom.svg", stellarCore: "/illustrations/stellar-core.svg",
};
const milestoneArtwork = [
  "/illustrations/quarks.svg",
  "/illustrations/atom.svg",
  "/illustrations/cosmic-origin.svg",
  "/illustrations/helium.svg",
];

function ResourceTile({ id, amount, rate, unlocked }: {
  id: ResourceId; amount: number; rate: number; unlocked: boolean;
}) {
  const info = RESOURCE_INFO[id];
  return (
    <Paper variant="outlined" sx={{
      p: 2.25, minWidth: 0, borderColor: "divider", bgcolor: "rgba(17,21,29,.76)",
      opacity: unlocked ? 1 : 0.48,
    }}>
      <Stack direction="row" spacing={1} style={{ alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: ".12em" }}>{info.name}</Typography>
        <Typography variant="caption" color="text.secondary">{info.symbol}</Typography>
      </Stack>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 1 }}>
        <Box component="img" src={resourceArtwork[id]} alt="" sx={{ width: 64, height: 48, objectFit: "contain", borderRadius: 1.5, flexShrink: 0 }} />
        <Typography variant="h4" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>{unlocked ? formatAmount(amount) : "—"}</Typography>
      </Box>
      <Typography variant="caption" color="text.secondary">
        {unlocked ? `+${formatAmount(rate)}/sec` : "Not discovered"}
      </Typography>
    </Paper>
  );
}

export default function AtomGame() {
  const [save, setSave] = useState<GameSave>(() => createInitialSave());
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("universe");
  const [offlineGain, setOfflineGain] = useState(0);

  // Restore persisted browser state once after hydration; these state updates intentionally initialize the client game.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const raw = window.localStorage.getItem(SAVE_KEY);
    const stored = raw ? parseSave(raw) : null;
    if (stored) {
      const elapsed = Math.max(0, (Date.now() - stored.lastSavedAt) / 1000);
      const restored = advanceTime(stored, elapsed);
      setSave(restored);
      setOfflineGain(Math.min(elapsed, 60 * 60 * 24 * 7));
    }
    setReady(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!ready) return;
    const timer = window.setInterval(() => {
      setSave((current) => advanceTime(current, 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setInterval(() => {
      setSave((current) => ({ ...current, lastSavedAt: Date.now() }));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ ...save, lastSavedAt: Date.now() }));
  }, [ready, save]);

  const rates = useMemo(() => getRates(save), [save]);
  const has = useCallback((id: string) => save.unlockedMilestones.includes(id), [save.unlockedMilestones]);

  const buy = (id: StructureId) => {
    setSave((current) => purchaseStructure(current, id) ?? current);
  };
  const research = (id: string) => {
    setSave((current) => unlockMilestone(current, id) ?? current);
  };
  const reset = () => {
    if (window.confirm("Reset all ATOM progress? This cannot be undone.")) {
      const fresh = createInitialSave();
      setSave(fresh);
      window.localStorage.removeItem(SAVE_KEY);
      setOfflineGain(0);
    }
  };

  const elapsed = save.totalPlaySeconds;
  const currentEra = has("first-helium") ? "Stellar nucleosynthesis" : has("first-stars") ? "Cosmic dawn" : has("first-atoms") ? "Atomic epoch" : has("first-particles") ? "Particle epoch" : "Cosmic origin";
  const structures: StructureId[] = ["quantumField", "particleCondenser", "stellarNursery", "stellarCore"];

  if (!ready) {
    return <Box sx={{ minHeight: "100dvh", display: "grid", placeItems: "center", color: "text.secondary" }}>Restoring the universe…</Box>;
  }

  return (
    <Box sx={{ minHeight: "100dvh", pb: 8 }}>
      <GitHubUpdateNotifier />
      <Container maxWidth="xl" sx={{ pt: { xs: 2.5, md: 4 } }}>
        <Stack direction="row" sx={{ mb: 4 }} style={{ alignItems: "center", justifyContent: "space-between" }}>
          <Stack direction="row" spacing={1.5} style={{ alignItems: "center" }}>
            <Box sx={{ width: 34, height: 34, border: "1px solid rgba(199,243,107,.45)", borderRadius: 2, display: "grid", placeItems: "center", color: "primary.main" }}>
              <AutoAwesomeOutlinedIcon fontSize="small" />
            </Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, letterSpacing: ".18em", lineHeight: 1.1 }}>ATOM</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: ".08em" }}>THE OBSERVER PROJECT</Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} style={{ alignItems: "center" }}>
            <Chip size="small" variant="outlined" label="LOCAL SAVE" sx={{ borderColor: "divider", color: "text.secondary", letterSpacing: ".08em" }} />
            <Button color="inherit" size="small" onClick={reset} sx={{ color: "text.secondary" }}>Reset</Button>
          </Stack>
        </Stack>

        <Paper variant="outlined" sx={{
          p: { xs: 2.5, md: 4 }, mb: 3, overflow: "hidden", position: "relative",
          borderColor: "rgba(165,184,207,.16)",
          background: "linear-gradient(112deg, rgba(24,34,47,.96), rgba(13,17,24,.98) 58%, rgba(18,27,37,.96))",
        }}>
          <Box sx={{
            position: "absolute", width: 360, height: 360, borderRadius: "50%", right: { xs: -180, md: 70 }, top: -210,
            background: "radial-gradient(circle, rgba(199,243,107,.12), rgba(103,133,158,.07) 38%, transparent 70%)",
            pointerEvents: "none",
          }} />
          <Stack direction={{ xs: "column", md: "row" }} spacing={3} sx={{ position: "relative" }} style={{ justifyContent: "space-between" }}>
            <Box sx={{ maxWidth: 650 }}>
              <Stack direction="row" spacing={1} sx={{ mb: 2 }} style={{ alignItems: "center" }}>
                <PublicOutlinedIcon sx={{ color: "primary.main", fontSize: 18 }} />
                <Typography variant="overline" color="primary.main" sx={{ letterSpacing: ".16em" }}>COSMIC ORIGIN / 00:00:00</Typography>
              </Stack>
              <Typography variant="h1" sx={{ fontSize: { xs: "2.55rem", md: "4.1rem" }, lineHeight: .98, maxWidth: 600 }}>
                The universe is yours to observe.
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 2, maxWidth: 520, lineHeight: 1.75 }}>
                The first reserve is forming. Gather energy, establish the first structures, and decide when the next chapter begins.
              </Typography>
            </Box>
            <Stack spacing={1} sx={{ width: { xs: "100%", md: 300 }, alignItems: { xs: "flex-start", md: "flex-end" }, justifyContent: "flex-end" }}>
              <Box component="img" src="/illustrations/cosmic-origin.svg" alt="Abstract scientific illustration of the early universe" sx={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 2, border: 1, borderColor: "divider" }} />
              <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: ".12em" }}>CURRENT EPOCH</Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>{currentEra}</Typography>
              <Typography variant="caption" color="text.secondary">Elapsed observation · {formatDuration(elapsed)}</Typography>
            </Stack>
          </Stack>
          <Box sx={{ mt: 4, height: 1, bgcolor: "rgba(188,202,220,.12)" }} />
          <Stack direction="row" sx={{ mt: 2 }} style={{ alignItems: "center", justifyContent: "space-between" }}>
            <Typography variant="caption" color="text.secondary">UNIVERSE DEVELOPMENT</Typography>
            <Typography variant="caption" color="text.secondary">{`${save.unlockedMilestones.length} / ${MILESTONES.length} milestones`}</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={(save.unlockedMilestones.length / MILESTONES.length) * 100} sx={{ mt: 1, height: 4, borderRadius: 4, bgcolor: "rgba(255,255,255,.08)", "& .MuiLinearProgress-bar": { bgcolor: "primary.main" } }} />
        </Paper>

        <Tabs value={view} onChange={(_, value: View) => setView(value)} sx={{ mb: 3, borderBottom: 1, borderColor: "divider", "& .MuiTab-root": { minHeight: 52, px: 2, color: "text.secondary" }, "& .Mui-selected": { color: "primary.main" } }}>
          <Tab value="universe" icon={<PublicOutlinedIcon fontSize="small" />} iconPosition="start" label="Universe" />
          <Tab value="evolution" icon={<ScienceOutlinedIcon fontSize="small" />} iconPosition="start" label="Evolution" />
          <Tab value="chronicle" icon={<TimelineOutlinedIcon fontSize="small" />} iconPosition="start" label="Chronicle" />
        </Tabs>

        {offlineGain > 10 && (
          <Alert severity="success" sx={{ mb: 3 }} onClose={() => setOfflineGain(0)}>
            While you were away, the universe gathered resources for {formatDuration(offlineGain)}. Evolution did not advance.
          </Alert>
        )}

        {view === "universe" && (
          <Stack spacing={3}>
            <Box>
              <Stack direction="row" spacing={1} sx={{ mb: 1.5 }} style={{ alignItems: "center" }}>
                <BoltOutlinedIcon color="primary" fontSize="small" />
                <Typography variant="h6" style={{ fontWeight: 700 }}>Resource field</Typography>
              </Stack>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(3,minmax(0,1fr))", xl: "repeat(5,minmax(0,1fr))" }, gap: 1.5 }}>
                {resourceOrder.map((id) => (
                  <ResourceTile key={id} id={id} amount={save.resources[id]} rate={rates[id]} unlocked={id === "energy" || (id === "hydrogen" ? has("first-atoms") : id === "helium" ? has("first-stars") : has("first-particles"))} />
                ))}
              </Box>
            </Box>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1.15fr .85fr" }, gap: 2 }}>
              <Paper variant="outlined" sx={{ p: { xs: 2.25, md: 3 }, borderColor: "divider", bgcolor: "rgba(17,21,29,.76)" }}>
                <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: ".13em" }}>PASSIVE PRODUCTION</Typography>
                <Typography variant="h5" sx={{ mt: .5, mb: 1 }}>Build the first energy field</Typography>
                <Typography color="text.secondary" variant="body2" sx={{ lineHeight: 1.7, maxWidth: 520 }}>
                  Energy accumulates while you observe. Expand the field with quantum structures, then convert gathered resources into new forms of matter.
                </Typography>
                <Divider sx={{ my: 2.5 }} />
                <Stack direction="row" style={{ alignItems: "center", justifyContent: "space-between" }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Current output</Typography>
                    <Typography variant="h4" style={{ fontWeight: 700 }} sx={{ fontVariantNumeric: "tabular-nums" }}>{formatAmount(rates.energy)} <Typography component="span" color="text.secondary" variant="body2">energy / sec</Typography></Typography>
                  </Box>
                  <Chip label={`${save.structures.quantumField} fields`} variant="outlined" />
                </Stack>
              </Paper>
              <Paper variant="outlined" sx={{ p: { xs: 2.25, md: 3 }, borderColor: "divider", bgcolor: "rgba(17,21,29,.76)" }}>
                <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: ".13em" }}>OBSERVER LOG</Typography>
                <Typography variant="h6" sx={{ mt: .5 }}>No intervention required</Typography>
                <Typography color="text.secondary" variant="body2" sx={{ mt: 1, lineHeight: 1.7 }}>
                  Time passes. Resources accumulate. The universe will not enter a new era until you authorize the next discovery.
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 2.5 }} style={{ alignItems: "center" }}>
                  <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "primary.main", boxShadow: "0 0 12px rgba(199,243,107,.4)" }} />
                  <Typography variant="caption" color="text.secondary">Observation active</Typography>
                </Stack>
              </Paper>
            </Box>
            <Box>
              <Typography variant="h6" style={{ fontWeight: 700 }} sx={{ mb: 1.5 }}>Cosmic infrastructure</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3,minmax(0,1fr))" }, gap: 1.5 }}>
                {structures.map((id) => {
                  const item = STRUCTURES[id];
                  const owned = save.structures[id];
                  const costs = getStructureCost(id, owned);
                  const locked = Boolean(item.requirement && !has(item.requirement));
                  const affordable = canAfford(save.resources, costs);
                  return (
                    <Paper key={id} variant="outlined" sx={{ p: 2.25, borderColor: "divider", bgcolor: "rgba(17,21,29,.76)", opacity: locked ? .52 : 1 }}>
                      <Stack direction="row" spacing={1} style={{ alignItems: "flex-start", justifyContent: "space-between" }}>
                        <Box>
                          <Typography style={{ fontWeight: 700 }}>{item.name}</Typography>
                          <Typography variant="caption" color="text.secondary">{owned} owned</Typography>
                        </Box>
                        <Chip size="small" label={locked ? "Locked" : "Structure"} variant="outlined" />
                      </Stack>
                      <Box component="img" src={structureArtwork[id]} alt="" sx={{ display: "block", width: "100%", height: 112, objectFit: "cover", borderRadius: 1.5, mt: 1.5, border: 1, borderColor: "divider" }} />
                      <Typography variant="body2" color="text.secondary" sx={{ minHeight: 44, mt: 1.5, lineHeight: 1.6 }}>{item.description}</Typography>
                      <Typography variant="caption" color="text.secondary" style={{ display: "block" }} sx={{ mt: 1.5, mb: 1.25 }}>
                        Cost: {costs.map((cost) => `${formatAmount(cost.amount)} ${RESOURCE_INFO[cost.resource].name}`).join(" · ")}
                      </Typography>
                      <Button fullWidth variant={affordable && !locked ? "contained" : "outlined"} disabled={!affordable || locked} onClick={() => buy(id)}>
                        {locked ? "Await discovery" : "Construct"}
                      </Button>
                    </Paper>
                  );
                })}
              </Box>
            </Box>
          </Stack>
        )}

        {view === "evolution" && (
          <Stack spacing={2}>
            <Box sx={{ mb: 1 }}>
              <Typography variant="h4" style={{ fontWeight: 700 }}>Choose the next discovery</Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>Each discovery opens new resources and structures. Gather what is required, then authorize the transition.</Typography>
            </Box>
            {MILESTONES.map((milestone, index) => {
              const unlocked = has(milestone.id);
              const previousDone = index === 0 || has(MILESTONES[index - 1].id);
              const affordable = canAfford(save.resources, milestone.costs);
              return (
                <Paper key={milestone.id} variant="outlined" sx={{ p: { xs: 2.25, md: 3 }, borderColor: unlocked ? "rgba(199,243,107,.35)" : "divider", bgcolor: "rgba(17,21,29,.76)" }}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2} style={{ justifyContent: "space-between" }}>
                    <Box sx={{ flex: 1 }}>
                      <Stack direction="row" spacing={1} sx={{ mb: 1 }} style={{ alignItems: "center" }}>
                        <Chip size="small" label={milestone.era} variant="outlined" />
                        {unlocked && <Chip size="small" color="success" label="Discovered" />}
                      </Stack>
                      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
                        <Box component="img" src={milestoneArtwork[index]} alt="" sx={{ width: { xs: "100%", sm: 124 }, height: { xs: 112, sm: 92 }, objectFit: "cover", borderRadius: 1.5, border: 1, borderColor: "divider" }} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="h5" style={{ fontWeight: 700 }}>{milestone.title}</Typography>
    
                        </Box>
                      </Stack>
                      <Typography color="text.secondary" variant="body2" sx={{ mt: 1, maxWidth: 650, lineHeight: 1.7 }}>{milestone.description}</Typography>
                      <Typography variant="caption" color="text.secondary" style={{ display: "block" }} sx={{ mt: 1.5 }}>Unlocks: {milestone.unlocks}</Typography>
                    </Box>
                    <Stack sx={{ minWidth: { sm: 210 } }} spacing={1} style={{ justifyContent: "center" }}>
                      <Typography variant="caption" color="text.secondary">REQUIRED RESOURCES</Typography>
                      {milestone.costs.map((cost) => (
                        <Stack key={cost.resource} direction="row" style={{ justifyContent: "space-between" }}>
                          <Typography variant="body2" color="text.secondary">{RESOURCE_INFO[cost.resource].name}</Typography>
                          <Typography variant="body2" style={{ fontWeight: 600 }}>{formatAmount(save.resources[cost.resource])} / {formatAmount(cost.amount)}</Typography>
                        </Stack>
                      ))}
                      <Button variant="contained" disabled={unlocked || !previousDone || !affordable} onClick={() => research(milestone.id)} sx={{ mt: 1 }}>
                        {unlocked ? "Completed" : "Authorize discovery"}
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}

        {view === "chronicle" && (
          <Stack spacing={2}>
            <CosmicOriginTimeline discoveredStars={has("first-stars")} />
            <Box sx={{ mb: 1 }}>
              <Typography variant="h4" style={{ fontWeight: 700 }}>The universe, so far</Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>A record of the moments you have brought into focus. Each entry marks a change in what the universe can become.</Typography>
            </Box>
            <Paper variant="outlined" sx={{ p: 3, borderColor: "divider", bgcolor: "rgba(17,21,29,.76)" }}>
              <Stack direction="row" spacing={2} style={{ alignItems: "flex-start" }}>
                <Box sx={{ width: 36, height: 36, display: "grid", placeItems: "center", borderRadius: 2, bgcolor: "rgba(199,243,107,.1)", color: "primary.main", flexShrink: 0 }}>
                  <AutoAwesomeOutlinedIcon fontSize="small" />
                </Box>
                <Box>
                  <Typography variant="overline" color="primary.main" sx={{ letterSpacing: ".12em" }}>THE BEGINNING</Typography>
                  <Typography variant="h6" style={{ fontWeight: 700 }}>First light of the simulation</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: .75, lineHeight: 1.7 }}>
                    The Observer awakens with the early universe. Energy is the first resource represented in the simulation. This is a simplified game model, not a complete physical simulation.
                  </Typography>
                  <Chip size="small" label="Scientific model · simplified" variant="outlined" sx={{ mt: 1.5 }} />
                </Box>
              </Stack>
              {has("first-particles") && <Divider sx={{ my: 2.5 }} />}
              {has("first-particles") && (
                <Stack direction="row" spacing={2} style={{ alignItems: "flex-start" }}>
                  <Box sx={{ width: 36, height: 36, display: "grid", placeItems: "center", borderRadius: 2, bgcolor: "rgba(199,243,107,.1)", color: "primary.main", flexShrink: 0 }}>
                    <ScienceOutlinedIcon fontSize="small" />
                  </Box>
                  <Box>
                    <Typography variant="overline" color="primary.main">PARTICLE EPOCH</Typography>
                    <Typography variant="h6" style={{ fontWeight: 700 }}>The first particles are recorded</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: .75, lineHeight: 1.7 }}>The Observer authorizes the first particle milestone. Quarks and electrons enter the resource model.</Typography>
                  </Box>
                </Stack>
              )}
              {has("first-atoms") && <Divider sx={{ my: 2.5 }} />}
              {has("first-atoms") && (
                <Stack direction="row" spacing={2} style={{ alignItems: "flex-start" }}>
                  <Box sx={{ width: 36, height: 36, display: "grid", placeItems: "center", borderRadius: 2, bgcolor: "rgba(199,243,107,.1)", color: "primary.main", flexShrink: 0 }}>
                    <PublicOutlinedIcon fontSize="small" />
                  </Box>
                  <Box>
                    <Typography variant="overline" color="primary.main">ATOMIC EPOCH</Typography>
                    <Typography variant="h6" style={{ fontWeight: 700 }}>Hydrogen becomes available</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: .75, lineHeight: 1.7 }}>Atomic synthesis is unlocked as a simplified progression system. Later chapters will expand the scientific and historical record.</Typography>
                  </Box>
                </Stack>
              )}
              {has("first-helium") && <Divider sx={{ my: 2.5 }} />}
              {has("first-helium") && (
                <Stack direction="row" spacing={2} style={{ alignItems: "flex-start" }}>
                  <Box sx={{ width: 36, height: 36, display: "grid", placeItems: "center", borderRadius: 2, bgcolor: "rgba(199,243,107,.1)", color: "primary.main", flexShrink: 0 }}>
                    <ScienceOutlinedIcon fontSize="small" />
                  </Box>
                  <Box>
                    <Typography variant="overline" color="primary.main">STELLAR NUCLEOSYNTHESIS</Typography>
                    <Typography variant="h6" style={{ fontWeight: 700 }}>Helium is recorded in the Chronicle</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: .75, lineHeight: 1.7 }}>The Observer confirms the first stellar helium production. The game abstracts the proton-proton chain into a four-hydrogen-to-one-helium resource conversion.</Typography>
                  </Box>
                </Stack>
              )}
            </Paper>
            <Alert severity="info">Biblical history, including creation narratives and later Biblical-era events, will be represented in dedicated chapters with source attribution and transparent chronology notes.</Alert>
          </Stack>
        )}

        <Divider sx={{ mt: 5, mb: 2 }} />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} style={{ justifyContent: "space-between" }}>
          <Typography variant="caption" color="text.secondary">ATOM / A UNIVERSE UNDER OBSERVATION</Typography>
          <Typography variant="caption" color="text.secondary">Progress saves locally · Offline accumulation capped at 7 days · Stellar fusion uses 4 H → 1 He</Typography>
        </Stack>
      </Container>
    </Box>
  );
}
