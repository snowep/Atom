import { Box, Chip, Paper, Stack as MuiStack, TextField, Typography as MuiTypography, type ComponentProps } from "@mui/material";

import { useMemo, useState } from "react";
import { Box, Chip, Paper, Stack, TextField, Typography } from "@mui/material";
import type { Save } from "@/jianghu/engine";

function Stack({ alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & { alignItems?: string }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(alignItems ? { alignItems } : {}) }} />;
}
function Typography({ fontWeight, sx, ...props }: ComponentProps<typeof MuiTypography> & { fontWeight?: number }) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}) }} />;
}

export default function ChronicleView({ save }: { save: Save }) {
  const [query, setQuery] = useState("");
  const entries = useMemo(() => save.journal.slice().reverse().filter((entry) => !query.trim() || (entry.title + " " + entry.text).toLowerCase().includes(query.trim().toLowerCase())), [save.journal, query]);
  return (
    <Stack spacing={2.5}>
      <Box><Typography variant="overline" color="primary.main">A RECORD OF YOUR JOURNEY</Typography><Typography variant="h4" sx={{ mt: .5 }}>Chronicle</Typography><Typography color="text.secondary" sx={{ mt: .75 }}>Decisions, discoveries, encounters, and changes that have shaped your Jianghu.</Typography></Box>
      <TextField size="small" fullWidth label="Search the chronicle" value={query} onChange={(event) => setQuery(event.target.value)} />
      <Stack spacing={0}>
        {entries.map((entry, index) => (
          <Stack key={entry.id + index} direction="row" spacing={1.5} sx={{ minHeight: 82 }}>
            <Stack alignItems="center" sx={{ width: 22, flex: "0 0 auto" }}>
              <Box sx={{ width: 12, height: 12, mt: .7, borderRadius: "50%", bgcolor: "primary.main", boxShadow: "0 0 0 4px rgba(194,161,107,.12)" }}/>
              {index < entries.length - 1 && <Box sx={{ width: 1, flex: 1, minHeight: 46, bgcolor: "divider" }}/>}
            </Stack>
            <Paper variant="outlined" sx={{ p: 1.75, mb: 1.5, flex: 1 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: .75, flexWrap: "wrap" }}>
                <Chip size="small" variant="outlined" label={`DAY ${entry.day}`}/>
                <Typography variant="overline" color="text.secondary">JOURNAL ENTRY</Typography>
              </Stack>
              <Typography fontWeight={700}>{entry.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: .5, lineHeight: 1.7 }}>{entry.text}</Typography>
            </Paper>
          </Stack>
        ))}
        {entries.length === 0 && <Paper variant="outlined" sx={{ p: 3, textAlign: "center" }}><Typography color="text.secondary">No chronicle entries match this search.</Typography></Paper>}
      </Stack>
    </Stack>
  );
}
