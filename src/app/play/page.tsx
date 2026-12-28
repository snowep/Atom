import Link from "next/link";
import { Button, Container, Stack, Typography } from "@mui/material";
import { PlayerWorldDashboard } from "@/components/game/PlayerWorldDashboard";
import { listCharacters } from "@/server/game/characters";
import { getPlayerWorldSnapshot } from "@/server/game/player-world";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default function PlayPage() {
  const characters = listCharacters();
  if (characters.length === 0) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Stack spacing={2}>
          <Typography variant="overline" color="text.secondary">M3 · First playable</Typography>
          <Typography variant="h3" component="h1">Enter the Central Plains</Typography>
          <Typography color="text.secondary">Create a character before entering the world.</Typography>
          <Link href="/characters" style={{ textDecoration: "none", alignSelf: "flex-start" }}><Button variant="contained">
            Create character
          </Button></Link>
        </Stack>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <PlayerWorldDashboard
        characters={characters}
        initialSnapshot={getPlayerWorldSnapshot(characters[0].id)}
      />
    </Container>
  );
}
