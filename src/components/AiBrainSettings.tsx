"use client";

import { useEffect, useState } from "react";
import { Alert, Box, Button, Chip, Divider, FormControlLabel, MenuItem, Paper, Stack, Switch, TextField, Typography } from "@mui/material";

type BrainConfig = {
  enabled: boolean;
  provider: "freellmapi" | "openai-compatible";
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
  memoryContext: "focused" | "balanced" | "deep";
};
const STORAGE_KEY = "atom.ai-brain.config.v1";
const DEFAULT_CONFIG: BrainConfig = {
  enabled: false,
  provider: "freellmapi",
  baseUrl: "",
  apiKey: "",
  model: "",
  temperature: 0.7,
  maxTokens: 500,
  memoryContext: "balanced",
};

export default function AiBrainSettings() {
  const [config, setConfig] = useState<BrainConfig>(DEFAULT_CONFIG);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      let stored: Partial<BrainConfig> = {};
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) stored = JSON.parse(raw) as Partial<BrainConfig>;
      } catch {
        // Keep safe defaults when stored settings are malformed.
      }
      const sessionKey = window.sessionStorage.getItem("atom.ai-brain.session-key") ?? "";
      setConfig({ ...DEFAULT_CONFIG, ...stored, apiKey: sessionKey });
      setReady(true);
    });
  }, []);

  const update = <K extends keyof BrainConfig>(key: K, value: BrainConfig[K]) => {
    setConfig((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setTestResult(null);
  };

  const save = () => {
    const { apiKey, ...safeConfig } = config;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeConfig));
    if (apiKey) window.sessionStorage.setItem("atom.ai-brain.session-key", apiKey);
    else window.sessionStorage.removeItem("atom.ai-brain.session-key");
    setSaved(true);
  };

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const response = await fetch("/api/ai-brain/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseUrl: config.baseUrl, apiKey: config.apiKey, model: config.model }),
      });
      const result = await response.json() as { ok?: boolean; message?: string };
      setTestResult({ ok: response.ok && result.ok === true, message: result.message ?? "The provider did not return a usable result." });
    } catch {
      setTestResult({ ok: false, message: "Could not reach Atom's local AI Brain endpoint." });
    } finally {
      setTesting(false);
    }
  };

  if (!ready) return null;

  return (
    <Box sx={{ maxWidth: 920, mx: "auto", p: { xs: 2, md: 3 } }}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="overline" color="primary.main">ATOM SETTINGS / EXPERIMENTAL</Typography>
          <Typography variant="h4" sx={{ mt: 0.5 }}>Optional AI Brain</Typography>
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 760 }}>
            Connect a compatible language model for richer NPC conversation. This is an optional dialogue intelligence layer, not the game engine.
          </Typography>
        </Box>

        <Alert severity="info" variant="outlined">
          Atom remains fully playable with this disabled. The deterministic engine owns stats, rolls, inventory, quests, relationships, NPC schedules and all world changes. The model can propose dialogue only.
        </Alert>

        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
          <Stack spacing={2}>
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 2 }}>
              <Box>
                <Typography sx={{ fontWeight: 700 }}>AI Brain runtime</Typography>
                <Typography variant="body2" color="text.secondary">Disabled by default. Enable only after testing your provider.</Typography>
              </Box>
              <FormControlLabel control={<Switch checked={config.enabled} onChange={(e) => update("enabled", e.target.checked)} />} label={config.enabled ? "Enabled" : "Off"} />
            </Stack>
            <Divider />
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Provider connection</Typography>
            <TextField select fullWidth label="Provider preset" value={config.provider} onChange={(e) => update("provider", e.target.value as BrainConfig["provider"])}>
              <MenuItem value="freellmapi">FreeLLMAPI / compatible gateway</MenuItem>
              <MenuItem value="openai-compatible">Custom OpenAI-compatible endpoint</MenuItem>
            </TextField>
            <TextField fullWidth label="API base URL" placeholder="https://your-provider.example/v1" value={config.baseUrl} onChange={(e) => update("baseUrl", e.target.value)} helperText="Use the provider's API base URL. Atom appends /chat/completions." />
            <TextField fullWidth label="API key" type="password" autoComplete="new-password" value={config.apiKey} onChange={(e) => update("apiKey", e.target.value)} helperText="Kept in session storage only; it is cleared when this browser session ends. Do not use a key on a shared or untrusted PC." />
            <TextField fullWidth label="Model identifier" placeholder="Enter the exact model ID from your provider" value={config.model} onChange={(e) => update("model", e.target.value)} />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Button variant="outlined" onClick={testConnection} disabled={testing || !config.baseUrl.trim() || !config.model.trim()}>{testing ? "Testing…" : "Test connection"}</Button>
              <Button variant="contained" onClick={save}>Save settings</Button>
            </Stack>
            {saved && <Alert severity="success">Settings saved. The API key is kept only for this browser session. The game engine is unchanged.</Alert>}
            {testResult && <Alert severity={testResult.ok ? "success" : "error"}>{testResult.message}</Alert>}
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
          <Stack spacing={2}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Brain behavior</Typography>
            <TextField select fullWidth label="Memory context depth" value={config.memoryContext} onChange={(e) => update("memoryContext", e.target.value as BrainConfig["memoryContext"])}>
              <MenuItem value="focused">Focused — current scene and recent turns</MenuItem>
              <MenuItem value="balanced">Balanced — scene, NPC memory and relevant world facts</MenuItem>
              <MenuItem value="deep">Deep — expanded history and retrieved memories</MenuItem>
            </TextField>
            <TextField select fullWidth label="Response creativity" value={String(config.temperature)} onChange={(e) => update("temperature", Number(e.target.value))}>
              <MenuItem value="0.2">Consistent (0.2)</MenuItem>
              <MenuItem value="0.5">Balanced (0.5)</MenuItem>
              <MenuItem value="0.7">Expressive (0.7)</MenuItem>
              <MenuItem value="0.9">Creative (0.9)</MenuItem>
            </TextField>
            <TextField select fullWidth label="Maximum response tokens" value={String(config.maxTokens)} onChange={(e) => update("maxTokens", Number(e.target.value))}>
              <MenuItem value="250">Short · 250</MenuItem>
              <MenuItem value="500">Normal · 500</MenuItem>
              <MenuItem value="900">Detailed · 900</MenuItem>
              <MenuItem value="1400">Extended · 1400</MenuItem>
            </TextField>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
          <Stack spacing={1}>
            <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Authority boundaries</Typography>
              <Chip size="small" label="Hard boundary" color="success" variant="outlined" />
            </Stack>
            <Typography variant="body2" color="text.secondary">The AI Brain receives a filtered snapshot of the current scene, NPC identity and knowledge, relevant events, relationship facts and retrieved memories.</Typography>
            <Typography variant="body2" color="text.secondary">It returns structured dialogue proposals. Atom validates the output, rejects unsupported facts, and never applies model-suggested game-state mutations.</Typography>
            <Typography variant="body2" color="text.secondary">If the provider times out, returns invalid output, or is disabled, NPC conversation falls back to the existing deterministic dialogue system.</Typography>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
}
