import {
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
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: "wrap" }}
          >
            <Chip label={"Version " + buildInfo.version} />
            <Chip label={"Branch " + buildInfo.branch} variant="outlined" />
          </Stack>
        </Stack>

        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h5" component="h2">
              Foundation status
            </Typography>
            <Stack spacing={1}>
              <Typography><strong>Application:</strong> Next.js on the local Node.js process.</Typography>
              <Typography><strong>Interface:</strong> React with vanilla MUI v9 components.</Typography>
              <Typography><strong>Persistence:</strong> Local SQLite managed through Drizzle ORM.</Typography>
              <Typography><strong>Game state:</strong> Gameplay systems arrive milestone by milestone.</Typography>
            </Stack>
            <Divider />
            <Typography variant="body2" color="text.secondary">
              This is an M0 verification screen, not the final game interface.
              Current priorities are story, progression, functionality, stability, and playability.
            </Typography>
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
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
