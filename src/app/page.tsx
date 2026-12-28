import {
  Button,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { SaveTransfer } from "@/components/SaveTransfer";
import { UpdateChecker } from "@/components/UpdateChecker";
import { buildInfo } from "@/lib/build-info";
import { LocaleText } from "@/i18n/locale";

export default function HomePage() {
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <Typography variant="overline" color="text.secondary">
            <LocaleText messageKey="Local Wuxia / Murim simulation" />
          </Typography>
          <Typography variant="h3" component="h1">Atom</Typography>
          <Typography color="text.secondary">
            <LocaleText messageKey="A persistent world that continues to change while you are away." />
          </Typography>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
            <Chip label={"Version " + buildInfo.version} />
            <Chip label={"Branch " + buildInfo.branch} variant="outlined" />
          </Stack>
        </Stack>

        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h5" component="h2"><LocaleText messageKey="Living world" /></Typography>
            <Typography color="text.secondary">
              <LocaleText messageKey="NPCs act on schedules, pursue goals, travel, gather resources, work, train and form relationships. World state is saved locally." />
            </Typography>
            <Button href="/world" variant="contained" sx={{ alignSelf: "flex-start" }}>
              <LocaleText messageKey="Enter the living world" />
            </Button>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h5" component="h2"><LocaleText messageKey="Character and rules" /></Typography>
            <Typography color="text.secondary">
              <LocaleText messageKey="Create and persist a character, review equipment, and exercise the deterministic SRD-derived rules engine. The interface uses React with vanilla MUI v9 components." />
            </Typography>
            <Button href="/characters" variant="outlined" sx={{ alignSelf: "flex-start" }}>
              <LocaleText messageKey="Open character workspace" />
            </Button>
            <Divider />
            <Typography variant="body2" color="text.secondary">
              <LocaleText messageKey="Gameplay results are calculated and saved by the local game engine. Narrative presentation cannot change authoritative state." />
            </Typography>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h5" component="h2"><LocaleText messageKey="Save management" /></Typography>
            <SaveTransfer />
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h5" component="h2"><LocaleText messageKey="Update notifications" /></Typography>
            <Typography color="text.secondary">
              <LocaleText messageKey="Atom checks GitHub main and reports newer commits. Update installation requires your action." />
            </Typography>
            <UpdateChecker />
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
