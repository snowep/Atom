"use client";

import { Button, Card, CardContent, Chip, Paper, Stack, Typography } from "@mui/material";
import {
  ABILITY_KEYS, ABILITY_LABELS, getAbilityModifiers,
  type CharacterRecord,
} from "@/game/character/types";

function formatModifier(value: number): string {
  return (value >= 0 ? "+" : "") + String(value);
}

type Props = {
  characters: CharacterRecord[];
  loadingCharacters: boolean;
  refreshCharacters: () => Promise<void>;
  handleLoadCharacter: (id: string) => Promise<void>;
};

export function SavedCharactersPanel({
  characters, loadingCharacters, refreshCharacters, handleLoadCharacter,
}: Props) {
  return (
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


  );
}
