"use client";

import { Box, Chip, Divider, Paper, Stack, Typography } from "@mui/material";

const entries = [
  {
    id: "big-bang",
    elapsed: "T = 0 · about 13.8 billion years ago",
    title: "The Big Bang",
    detail: "The observable universe begins in an extremely hot, dense state and starts expanding. The Big Bang model describes the universe's early expansion; it does not establish what, if anything, preceded it.",
    evidence: "Strong scientific consensus",
  },
  {
    id: "early-particles",
    elapsed: "Fractions of a second to the first seconds",
    title: "The primordial particle universe",
    detail: "As the universe expands and cools, it contains a hot plasma of fundamental particles and radiation. Quarks combine into hadrons, including protons and neutrons.",
    evidence: "Strong scientific consensus · early details modelled",
  },
  {
    id: "nucleosynthesis",
    elapsed: "About 3–20 minutes",
    title: "The first atomic nuclei",
    detail: "Primordial nucleosynthesis produces mostly hydrogen nuclei (protons), along with helium nuclei and trace amounts of light elements. These are nuclei, not yet neutral atoms.",
    evidence: "Strong scientific consensus",
  },
  {
    id: "recombination",
    elapsed: "About 380,000 years",
    title: "The universe becomes transparent",
    detail: "Electrons combine with nuclei to form mostly neutral hydrogen and helium. Photons can then travel freely; the relic radiation is observed today as the cosmic microwave background.",
    evidence: "Direct observational evidence · CMB",
  },
  {
    id: "dark-ages",
    elapsed: "About 380,000 years to the first few hundred million years",
    title: "The Cosmic Dark Ages",
    detail: "No stars shine yet. Gravity draws gas and dark matter into increasingly dense structures. Hydrogen and helium clouds gather, cool, and collapse. The universe is not static: structure is forming even before the first stars.",
    evidence: "Strong theoretical framework · indirect constraints",
  },
  {
    id: "first-stars",
    elapsed: "First few hundred million years · exact onset uncertain",
    title: "The first stars ignite",
    detail: "Dense primordial gas clouds collapse until nuclear fusion begins. The first stars produce intense ultraviolet light, ending the starless era locally and beginning the long process of cosmic reionization. Their exact first formation time is not yet known.",
    evidence: "Theoretical prediction · observational constraints",
  },
];

export default function CosmicOriginTimeline({ discoveredStars }: { discoveredStars: boolean }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderColor: "divider", bgcolor: "rgba(17,21,29,.76)" }}>
      <Stack spacing={1}>
        <Typography variant="overline" color="primary.main" sx={{ letterSpacing: ".14em" }}>COSMIC ORIGIN · SCIENTIFIC CHRONOLOGY</Typography>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>From the Big Bang to first light</Typography>
        <Typography color="text.secondary" variant="body2" sx={{ maxWidth: 760, lineHeight: 1.7 }}>
          Elapsed time is measured from the Big Bang. The dates below describe the best-supported scientific chronology, not the game&apos;s idle timer. The first-star date is deliberately expressed as an uncertain range.
        </Typography>
      </Stack>
      <Divider sx={{ my: 2.5 }} />
      <Stack spacing={0}>
        {entries.map((entry, index) => {
          const isStars = entry.id === "first-stars";
          return (
            <Stack key={entry.id} direction="row" spacing={2} sx={{ pb: index === entries.length - 1 ? 0 : 2.5 }}>
              <Stack sx={{ width: 18, flexShrink: 0, alignItems: "center" }}>
                <Box sx={{
                  width: 10, height: 10, mt: 0.65, borderRadius: "50%",
                  bgcolor: isStars && discoveredStars ? "primary.main" : "rgba(160,176,196,.65)",
                  boxShadow: isStars && discoveredStars ? "0 0 0 4px rgba(199,243,107,.12)" : "none",
                }} />
                {index < entries.length - 1 && <Box sx={{ width: 1, flex: 1, minHeight: 48, bgcolor: "divider", mt: 0.75 }} />}
              </Stack>
              <Box sx={{ flex: 1, minWidth: 0, pb: 0.5 }}>
                <Typography variant="caption" color="primary.main" sx={{ letterSpacing: ".04em" }}>{entry.elapsed}</Typography>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" }, mt: 0.25 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>{entry.title}</Typography>
                  {isStars && discoveredStars && <Chip size="small" color="success" label="Observer recorded" />}
                  {isStars && !discoveredStars && <Chip size="small" variant="outlined" label="Awaiting discovery" />}
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.7 }}>{entry.detail}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>Evidence: {entry.evidence}</Typography>
              </Box>
            </Stack>
          );
        })}
      </Stack>
      <Divider sx={{ my: 2.5 }} />
      <Typography variant="caption" color="text.secondary">
        Sources: NASA (Hubble and Webb), ESA (Planck and Cosmic Eras). Chronology is evidence-based; the precise first-star date remains unresolved.
      </Typography>
    </Paper>
  );
}
