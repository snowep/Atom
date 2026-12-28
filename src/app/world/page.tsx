import Link from "next/link";
import { Button, Container, Stack, Typography } from "@mui/material";
import { WorldDashboard } from "@/components/world/WorldDashboard";
import { getWorldSnapshot } from "@/server/game/world";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default function WorldPage() {
  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <Typography variant="overline" color="text.secondary">M2 · Living World</Typography>
          <Typography variant="h3" component="h1">The Central Plains</Typography>
          <Typography color="text.secondary">
            A locally simulated world. NPCs follow schedules, pursue goals, travel, work, gather, train and form relationships without player prompts.
          </Typography>
          <Link href="/play" style={{ textDecoration: "none", alignSelf: "flex-start" }}><Button variant="contained">Enter the world</Button></Link>
        </Stack>
        <WorldDashboard initialWorld={getWorldSnapshot()} />
      </Stack>
    </Container>
  );
}
