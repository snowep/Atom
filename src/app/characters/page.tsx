import Link from "next/link";
import { Button, Container, Stack, Typography } from "@mui/material";
import { CharacterManager } from "@/components/game/CharacterManager";
import { listCharacters } from "@/server/game/characters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default function CharactersPage() {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <Typography variant="overline" color="text.secondary">M1 · Character and rules engine</Typography>
          <Typography variant="h3" component="h1">Characters</Typography>
          <Typography color="text.secondary">
            Create a Wuxia/Murim character, save it locally, reload it, and exercise the rules service.
          </Typography>
          <Link href="/play" style={{ textDecoration: "none", alignSelf: "flex-start" }}><Button variant="contained">Enter the world</Button></Link>
        </Stack>
        <CharacterManager initialCharacters={listCharacters()} developerToolsEnabled={process.env.ATOM_ENABLE_DEVELOPER_TOOLS === "1"} />
      </Stack>
    </Container>
  );
}
