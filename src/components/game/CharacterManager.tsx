"use client";

import { useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  DEFAULT_ABILITY_SCORES,
  getAbilityModifiers,
  type AbilityKey,
  type AbilityScores,
  type CharacterRecord,
} from "@/game/character/types";
import type { DiceRollRecord, DiceRollTermResult } from "@/game/rules/dice/types";

type CharacterListResponse = { characters: CharacterRecord[]; error?: string };
type CharacterResponse = { character?: CharacterRecord; error?: string };
type RollResponse = { roll?: DiceRollRecord; error?: string };

function formatModifier(value: number): string {
  return (value >= 0 ? "+" : "") + String(value);
}

function formatRollTerm(term: DiceRollTermResult): string {
  if (term.kind === "modifier") {
    return (term.sign > 0 ? "+" : "-") + String(term.value);
  }
  const keepText = term.keep
    ? "k" + (term.keep.mode === "highest" ? "h" : "l") + String(term.keep.count)
    : "";
  const faces = term.dice.map((die) => String(die.face) + (die.kept ? "" : " (dropped)")).join(", ");
  return (term.sign < 0 ? "-" : "") + String(term.count) + "d" + String(term.sides) + keepText + ": [" + faces + "]";
}

type CharacterManagerProps = {
  initialCharacters: CharacterRecord[];
};

export function CharacterManager({ initialCharacters }: CharacterManagerProps) {
  const [characters, setCharacters] = useState<CharacterRecord[]>(initialCharacters);
  const [activeCharacter, setActiveCharacter] = useState<CharacterRecord | null>(null);
  const [characterName, setCharacterName] = useState("");
  const [martialPath, setMartialPath] = useState("Wanderer");
  const [abilityScores, setAbilityScores] = useState<AbilityScores>({ ...DEFAULT_ABILITY_SCORES });
  const [loadingCharacters, setLoadingCharacters] = useState(false);
  const [savingCharacter, setSavingCharacter] = useState(false);
  const [characterError, setCharacterError] = useState("");
  const [characterMessage, setCharacterMessage] = useState("");

  const [diceExpression, setDiceExpression] = useState("1d20");
  const [rolling, setRolling] = useState(false);
  const [diceError, setDiceError] = useState("");
  const [diceResult, setDiceResult] = useState<DiceRollRecord | null>(null);

  async function refreshCharacters() {
    setLoadingCharacters(true);
    setCharacterError("");
    try {
      const response = await fetch("/api/characters", { cache: "no-store" });
      const body = (await response.json()) as CharacterListResponse;
      if (!response.ok) throw new Error(body.error ?? "Unable to load characters.");
      setCharacters(body.characters);
    } catch (error) {
      setCharacterError(error instanceof Error ? error.message : "Unable to load characters.");
    } finally {
      setLoadingCharacters(false);
    }
  }

  async function handleCreateCharacter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingCharacter(true);
    setCharacterError("");
    setCharacterMessage("");
    try {
      const response = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: characterName, martialPath, abilityScores }),
      });
      const body = (await response.json()) as CharacterResponse;
      if (!response.ok || !body.character) throw new Error(body.error ?? "Character could not be saved.");
      setActiveCharacter(body.character);
      setCharacterMessage("Character saved to the local world.");
      setCharacterName("");
      await refreshCharacters();
    } catch (error) {
      setCharacterError(error instanceof Error ? error.message : "Character could not be saved.");
    } finally {
      setSavingCharacter(false);
    }
  }

  async function handleLoadCharacter(id: string) {
    setCharacterError("");
    setCharacterMessage("");
    try {
      const response = await fetch("/api/characters/" + encodeURIComponent(id), { cache: "no-store" });
      const body = (await response.json()) as CharacterResponse;
      if (!response.ok || !body.character) throw new Error(body.error ?? "Character could not be loaded.");
      setActiveCharacter(body.character);
      setCharacterMessage("Loaded " + body.character.name + " from local SQLite.");
    } catch (error) {
      setCharacterError(error instanceof Error ? error.message : "Character could not be loaded.");
    }
  }

  async function handleRoll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRolling(true);
    setDiceError("");
    setDiceResult(null);
    try {
      const response = await fetch("/api/dice/roll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expression: diceExpression,
          context: activeCharacter
            ? { actorId: activeCharacter.id, purpose: "M1 workspace test" }
            : { purpose: "M1 workspace test" },
        }),
      });
      const body = (await response.json()) as RollResponse;
      if (!response.ok || !body.roll) throw new Error(body.error ?? "Dice expression could not be rolled.");
      setDiceResult(body.roll);
    } catch (error) {
      setDiceError(error instanceof Error ? error.message : "Dice expression could not be rolled.");
    } finally {
      setRolling(false);
    }
  }

  return (
    <Stack spacing={3}>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Create character</Typography>
          <Typography color="text.secondary" variant="body2">
            Characters are stored in the local SQLite save database. All six starting attributes default to 10.
          </Typography>
          <Stack component="form" spacing={2} onSubmit={handleCreateCharacter}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Character name"
                value={characterName}
                onChange={(event) => setCharacterName(event.target.value)}
                required
                fullWidth
                slotProps={{ htmlInput: { maxLength: 40 } }}
              />
              <TextField
                label="Martial path"
                value={martialPath}
                onChange={(event) => setMartialPath(event.target.value)}
                required
                fullWidth
                slotProps={{ htmlInput: { maxLength: 40 } }}
              />
            </Stack>
            <Typography variant="subtitle2">Attributes</Typography>
            <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
              {ABILITY_KEYS.map((key: AbilityKey) => (
                <TextField
                  key={key}
                  label={ABILITY_LABELS[key]}
                  type="number"
                  value={abilityScores[key]}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    setAbilityScores((current) => ({ ...current, [key]: value }));
                  }}
                  slotProps={{ htmlInput: { min: 1, max: 30, step: 1 } }}
                  size="small"
                  sx={{ minWidth: 145, flex: "1 1 145px" }}
                />
              ))}
            </Stack>
            <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
              <Button type="submit" variant="contained" disabled={savingCharacter || loadingCharacters}>
                {savingCharacter ? "Saving..." : "Create character"}
              </Button>
            </Stack>
          </Stack>
          {characterError ? <Alert severity="error">{characterError}</Alert> : null}
          {characterMessage ? <Alert severity="success">{characterMessage}</Alert> : null}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="h5" component="h2">Saved characters</Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Chip size="small" label={String(characters.length) + " saved"} />
              <Button size="small" onClick={() => void refreshCharacters()} disabled={loadingCharacters}>
                Refresh
              </Button>
            </Stack>
          </Stack>
          {!loadingCharacters && characters.length === 0 ? (
            <Typography color="text.secondary">No characters saved yet.</Typography>
          ) : null}
          {characters.map((character) => (
            <Card key={character.id} variant="outlined" component="article">
              <CardContent>
                <Stack spacing={1}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between" }}>
                    <Stack spacing={0.5}>
                      <Typography variant="h6" component="h3">{character.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {character.martialPath} · Level {character.level} · {character.experience} XP
                      </Typography>
                    </Stack>
                    <Button variant="outlined" onClick={() => void handleLoadCharacter(character.id)}>
                      Load character
                    </Button>
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {ABILITY_KEYS.map((key) =>
                      ABILITY_LABELS[key] + " " + character.abilityScores[key] +
                      " (" + formatModifier(getAbilityModifiers(character.abilityScores)[key]) + ")"
                    ).join(" · ")}
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Paper>

      {activeCharacter ? (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={1}>
            <Typography variant="h5" component="h2">Active character: {activeCharacter.name}</Typography>
            <Typography color="text.secondary" variant="body2">
              {activeCharacter.martialPath} · Level {activeCharacter.level}
            </Typography>
            <Typography variant="body2">
              Modifiers: {ABILITY_KEYS.map((key) =>
                ABILITY_LABELS[key] + " " + formatModifier(getAbilityModifiers(activeCharacter.abilityScores)[key])
              ).join(" · ")}
            </Typography>
          </Stack>
        </Paper>
      ) : null}

      <Divider />

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Dice engine</Typography>
          <Typography color="text.secondary" variant="body2">
            Roll a safe dice expression. Every physical die result and the final total are saved to local SQLite.
            Examples: 1d20, 2d6+3, 4d6kh3, 1d100, 1d3.
          </Typography>
          <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={2} onSubmit={handleRoll}>
            <TextField
              label="Dice expression"
              value={diceExpression}
              onChange={(event) => setDiceExpression(event.target.value)}
              fullWidth
            />
            <Button type="submit" variant="contained" disabled={rolling}>
              {rolling ? "Rolling..." : "Roll dice"}
            </Button>
          </Stack>
          {diceError ? <Alert severity="error">{diceError}</Alert> : null}
          {diceResult ? (
            <Alert severity="success">
              <Stack spacing={0.5}>
                <Typography sx={{ fontWeight: 700 }}>Total: {diceResult.total}</Typography>
                <Typography variant="body2">
                  {diceResult.terms.map(formatRollTerm).join(" · ")}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Roll ID: {diceResult.id} · Rules engine {diceResult.rulesVersion}
                </Typography>
              </Stack>
            </Alert>
          ) : null}
        </Stack>
      </Paper>
    </Stack>
  );
}
