import {
  Button,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { buildInfo } from "@/lib/build-info";
import { UpdateChecker } from "@/components/UpdateChecker";

export default function HomePage() {
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <Typography variant="overline" color="text.secondary">
            Local application foundation
          </Typography>
          <Typography variant="h3" component="h1">
            Atom
          </Typography>
          <Typography color="text.secondary">
            A persistent Wuxia/Murim world, built to run locally in your browser.
          </Typography>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
            <Chip label={"Version " + buildInfo.version} />
            <Chip label={"Branch " + buildInfo.branch} variant="outlined" />
          </Stack>
        </Stack>

        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h5" component="h2">Foundation status</Typography>
            <Stack spacing={1}>
              <Typography><strong>Application:</strong> Next.js on the local Node.js process.</Typography>
              <Typography><strong>Interface:</strong> React with vanilla MUI v9 components.</Typography>
              <Typography><strong>Persistence:</strong> Local SQLite managed through Drizzle ORM.</Typography>
              <Typography><strong>Game state:</strong> Character and rules systems are now being implemented.</Typography>
            </Stack>
            <Divider />
            <Typography variant="body2" color="text.secondary">
              Atom prioritizes story, progression, functionality, stability and playability. Artwork is not a blocker for gameplay milestones.
            </Typography>
            <Button href="/characters" variant="contained" sx={{ alignSelf: "flex-start" }}>
              Open character and dice workspace
            </Button>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h5" component="h2">Update notifications</Typography>
            <Typography color="text.secondary">
              Atom checks GitHub main and reports newer commits. It never installs updates automatically.
            </Typography>
            <UpdateChecker />
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={1}>
            <Typography variant="h6" component="h2">Local verification endpoints</Typography>
            <Typography variant="body2" color="text.secondary">Runtime and SQLite health: /api/health</Typography>
            <Typography variant="body2" color="text.secondary">Installed build metadata: /api/version</Typography>
            <Typography variant="body2" color="text.secondary">Character data: /api/characters</Typography>
            <Typography variant="body2" color="text.secondary">Dice rolls: /api/dice/roll</Typography>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
