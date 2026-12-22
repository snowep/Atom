"use client";

import { useMemo, useState, type ComponentProps } from "react";
import { Box, Button, Chip, Pagination, Paper, Stack as MuiStack, TextField, Typography as MuiTypography } from "@mui/material";
import type { Save } from "@/jianghu/engine";
import GamePageHeader from "./GamePageHeader";

function Stack({ alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & { alignItems?: string }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(alignItems ? { alignItems } : {}) }} />;
}
function Typography({ fontWeight, sx, ...props }: ComponentProps<typeof MuiTypography> & { fontWeight?: number }) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}) }} />;
}

export default function ChronicleView({ save }: { save: Save }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 12;
  
  const entries = useMemo(
    () => save.journal.slice().reverse().filter((entry) => !query.trim() || (entry.title + " " + entry.text).toLowerCase().includes(query.trim().toLowerCase())),
    [save.journal, query],
  );
  const pageCount = Math.max(1, Math.ceil(entries.length / pageSize));
  const visibleEntries = entries.slice((page - 1) * pageSize, page * pageSize);

  return (
    <Stack spacing={2.5}>
      <GamePageHeader eyebrow="A RECORD OF YOUR JOURNEY" title="Chronicle" description="Decisions, discoveries, encounters, and changes that have shaped your Jianghu."
        action={<Button size="small" variant="outlined" onClick={()=>{
          const rows=save.journal.slice().reverse().map(entry=>"## Day "+entry.day+" · "+entry.title+"\\n\\n"+entry.text).join("\\n\\n");
          const content="# "+save.name+" — Memorial\\n\\n"+"Day "+save.day+" · "+save.realm+" · Level "+save.level+"\\n\\n"+"Chronicle exported "+new Date().toISOString()+"\\n\\n"+(rows||"No events have been recorded yet.");
          const blob=new Blob([content],{type:"text/markdown;charset=utf-8"});
          const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=save.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"-memorial.md";link.click();URL.revokeObjectURL(url);
        }}>Export memorial</Button>}
      />
      <TextField
        size="small"
        fullWidth
        label="Search the chronicle"
        value={query}
        onChange={(event) => { setQuery(event.target.value); setPage(1); }}
        slotProps={{ htmlInput: { "aria-label": "Search chronicle entries" } }}
      />
      {entries.length > 0 ? (
        <Stack spacing={0}>
          {visibleEntries.map((entry, index) => (
            <Stack key={entry.id + index} direction="row" spacing={1.5} sx={{ minHeight: 92 }}>
              <Stack alignItems="center" sx={{ width: 20, flex: "0 0 auto" }}>
                <Box sx={{ width: 10, height: 10, mt: 0.8, borderRadius: "50%", bgcolor: "primary.main", boxShadow: "0 0 0 4px rgba(196,160,106,.12)" }} />
                {index < visibleEntries.length - 1 && <Box sx={{ width: 1, flex: 1, minHeight: 56, bgcolor: "divider" }} />}
              </Stack>
              <Paper
                component="article"
                variant="outlined"
                sx={{
                  p: { xs: 1.75, sm: 2.25 },
                  mb: 1.5,
                  flex: 1,
                  minWidth: 0,
                  transition: "border-color 160ms ease, background-color 160ms ease",
                  "&:hover": { borderColor: "rgba(196,160,106,.34)", backgroundColor: "rgba(255,255,255,.012)" },
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.9, flexWrap: "wrap" }}>
                  <Chip size="small" variant="outlined" label={`Day ${entry.day}`} />
                  <Typography variant="overline" color="text.secondary">Journal entry</Typography>
                </Stack>
                <MuiTypography component="h2" variant="h6" sx={{ fontWeight: 700 }}>{entry.title}</MuiTypography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.65, lineHeight: 1.75, maxWidth: 760 }}>{entry.text}</Typography>
              </Paper>
            </Stack>
          ))}
        </Stack>
      ) : (
        <Paper variant="outlined" sx={{ p: { xs: 3, sm: 4 }, textAlign: "center" }}>
          <MuiTypography component="h2" variant="h6" sx={{ fontWeight: 700 }}>{query.trim() ? "No matching entries" : "Your chronicle is waiting"}</MuiTypography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, maxWidth: 420, mx: "auto" }}>
            {query.trim() ? "Try another name, place, or phrase." : "Important decisions, discoveries, and encounters will appear here as your journey unfolds."}
          </Typography>
        </Paper>
      )}
      {pageCount > 1 && <Pagination count={pageCount} page={page} onChange={(_, nextPage) => setPage(nextPage)} color="primary" size="small" aria-label="Chronicle pages" sx={{ alignSelf: "center", mt: 1 }} />}
    </Stack>
  );
}
