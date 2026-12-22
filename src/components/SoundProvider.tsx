"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Box, Button, Slider, Typography } from "@mui/material";
import VolumeOffRounded from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
export type SoundKey = "click" | "navigate" | "dice_roll" | "hit" | "miss" | "quest_done" | "arrive" | "save" | "error";
type AmbientKey = "village" | "forest" | "combat" | null;
type SoundContextValue = { enabled: boolean; volume: number; setEnabled: (enabled: boolean) => void; setVolume: (volume: number) => void; play: (key: SoundKey) => void; setAmbience: (key: AmbientKey) => void };
const SoundContext = createContext<SoundContextValue | null>(null);
const STORAGE_KEY = "atom.sound-preferences.v1";
function tone(context: AudioContext, frequency: number, duration: number, volume: number, type: OscillatorType = "sine", delay = 0) {
  const oscillator = context.createOscillator(); const gain = context.createGain(); const start = context.currentTime + delay;
  oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start); gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.012); gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain); gain.connect(context.destination); oscillator.start(start); oscillator.stop(start + duration + 0.02);
}
export function SoundProvider({ children }: { children: ReactNode }) {
  const contextRef = useRef<AudioContext | null>(null);
  const [enabled, setEnabled] = useState(true); const [volume, setVolume] = useState(0.35); const [showPrompt, setShowPrompt] = useState(true); const [unlocked, setUnlocked] = useState(false); const [ambience, setAmbience] = useState<AmbientKey>(null); const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  useEffect(() => { try { const raw = window.localStorage.getItem(STORAGE_KEY); if (raw) { const parsed = JSON.parse(raw) as { enabled?: unknown; volume?: unknown }; queueMicrotask(() => { if (typeof parsed.enabled === "boolean") setEnabled(parsed.enabled); if (typeof parsed.volume === "number" && Number.isFinite(parsed.volume)) setVolume(Math.max(0, Math.min(1, parsed.volume))); setPreferencesLoaded(true); }); } else queueMicrotask(() => setPreferencesLoaded(true)); } catch { queueMicrotask(() => setPreferencesLoaded(true)); } }, []);
  useEffect(() => { if (!preferencesLoaded) return; try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled, volume })); } catch { /* Session preference remains active. */ } }, [enabled, volume, preferencesLoaded]);
  const unlock = useCallback(() => { if (typeof window === "undefined") return; if (window.AudioContext) { const context = contextRef.current ?? new window.AudioContext(); contextRef.current = context; void context.resume(); } setUnlocked(true); setShowPrompt(false); }, []);
  useEffect(() => () => { void contextRef.current?.close(); contextRef.current = null; }, []);
  const play = useCallback((key: SoundKey) => {
    if (!enabled || volume <= 0 || typeof window === "undefined") return;
    const context = contextRef.current; if (!context || context.state !== "running") return; const v = volume * 0.22;
    switch (key) {
      case "click": tone(context, 520, 0.045, v * 0.5); break;
      case "navigate": tone(context, 430, 0.06, v * 0.55); tone(context, 620, 0.07, v * 0.35, "sine", 0.045); break;
      case "dice_roll": for (let i = 0; i < 7; i += 1) tone(context, 180 + (i % 3) * 70, 0.055, v * 0.45, "triangle", i * 0.075); break;
      case "hit": tone(context, 115, 0.16, v, "sawtooth"); tone(context, 72, 0.12, v * 0.7, "sine", 0.08); break;
      case "miss": tone(context, 310, 0.12, v * 0.6, "triangle"); tone(context, 220, 0.14, v * 0.45, "triangle", 0.09); break;
      case "quest_done": tone(context, 523, 0.13, v * 0.55); tone(context, 659, 0.13, v * 0.55, "sine", 0.12); tone(context, 784, 0.2, v * 0.6, "sine", 0.24); break;
      case "arrive": tone(context, 392, 0.18, v * 0.5); tone(context, 523, 0.22, v * 0.45, "sine", 0.16); break;
      case "save": tone(context, 660, 0.07, v * 0.45); tone(context, 880, 0.1, v * 0.35, "sine", 0.07); break;
      case "error": tone(context, 180, 0.16, v * 0.65, "triangle"); break;
    }
  }, [enabled, volume]);
  useEffect(() => {
    const context = contextRef.current;
    if (!unlocked || !enabled || !context || context.state !== "running" || !ambience || volume <= 0) return;
    const frequencies = ambience === "combat" ? [55, 82] : ambience === "forest" ? [174, 261] : [110, 165];
    const oscillators = frequencies.map((frequency, index) => {
      const oscillator = context.createOscillator(); const gain = context.createGain();
      oscillator.type = index === 0 ? "sine" : "triangle"; oscillator.frequency.value = frequency;
      gain.gain.value = volume * 0.012; oscillator.connect(gain); gain.connect(context.destination); oscillator.start();
      return oscillator;
    });
    return () => oscillators.forEach((oscillator) => { try { oscillator.stop(); oscillator.disconnect(); } catch { /* Already stopped. */ } });
  }, [ambience, enabled, unlocked, volume]);
  const onPointerDownCapture = () => unlock();
  const value = useMemo(() => ({ enabled, volume, setEnabled, setVolume, play, setAmbience }), [enabled, volume, play]);
  return <SoundContext.Provider value={value}>
    <Box onPointerDownCapture={onPointerDownCapture} onClickCapture={(event) => { const target = event.target; if (target instanceof Element && target.closest("button,[role=button]")) play("click"); }}>{children}</Box>
    {showPrompt && <Box sx={{ position: "fixed", zIndex: { xs: 0, md: 1400 }, right: 16, bottom: { xs: 124, md: 12 }, display: "flex", alignItems: "center", gap: 1, px: 1.5, py: 1, border: 1, borderColor: "divider", borderRadius: 2, bgcolor: "background.paper", boxShadow: 4 }}>
      <Typography variant="caption" color="text.secondary">Enable game sound</Typography><Button size="small" variant="contained" onClick={() => { unlock(); setEnabled(true); }}>Enable</Button>
    </Box>}
    {!showPrompt && <Box sx={{ position: "fixed", zIndex: { xs: 0, md: 1300 }, right: 12, bottom: { xs: 124, md: 12 }, display: "flex", alignItems: "center", gap: 1, px: 1, py: 0.5, border: 1, borderColor: "divider", borderRadius: 2, bgcolor: "background.paper" }}>
      <Button size="small" color="inherit" startIcon={enabled ? <VolumeUpRounded /> : <VolumeOffRounded />} onClick={() => setEnabled(!enabled)} aria-label={enabled ? "Sound on" : "Muted"} aria-pressed={enabled}>{enabled ? "Sound on" : "Muted"}</Button>
      <Slider aria-label="Sound volume" size="small" min={0} max={1} step={0.05} value={volume} onChange={(_, next) => setVolume(next as number)} sx={{ width: 88 }} />
    </Box>}
  </SoundContext.Provider>;
}
export function useSound(): SoundContextValue { const value = useContext(SoundContext); if (!value) throw new Error("useSound must be used inside SoundProvider."); return value; }
