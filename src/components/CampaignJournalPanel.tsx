"use client";

import { Box, Chip, LinearProgress, Paper, Stack, Typography } from "@mui/material";
import type { Save } from "@/jianghu/engine";
import { buildDungeonMasterScene } from "@/jianghu/dungeon-master";
import GamePageHeader from "@/components/GamePageHeader";

export default function CampaignJournalPanel({ save }: { save: Save }) {
  const scene = buildDungeonMasterScene(save);
  const progress = scene.objectiveSteps.length
    ? (scene.objectiveProgress / scene.objectiveSteps.length) * 100
    : 0;

  return (
    <Stack spacing={2.5}>
      <GamePageHeader
        eyebrow="CAMPAIGN JOURNAL"
        title={scene.objectiveTitle}
        description={scene.objectiveDescription}
      />
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: "space-between", alignItems: "center" }}>
          <Box>
            <Typography variant="overline" color="primary.main">{scene.campaignTag}</Typography>
            <Typography variant="h6">{scene.sceneTitle}</Typography>
            <Typography variant="body2" color="text.secondary">{scene.locationName} · {scene.timeLabel}</Typography>
          </Box>
          <Chip
            size="small"
            color={scene.campaignCompleted ? "success" : scene.campaignStarted ? "primary" : "default"}
            label={scene.campaignCompleted ? "Complete" : scene.campaignStarted ? "In progress" : "Available"}
          />
        </Stack>
        <Stack direction="row" sx={{ justifyContent: "space-between", mt: 2, mb: 0.75 }}>
          <Typography variant="caption" color="text.secondary">Objective progress</Typography>
          <Typography variant="caption" sx={{ fontWeight: 700 }}>{scene.objectiveProgress}/{scene.objectiveSteps.length}</Typography>
        </Stack>
        <LinearProgress aria-label="Quest journal progress" variant="determinate" value={progress} />
        <Stack spacing={1.5} sx={{ mt: 2.5 }}>
          {scene.objectiveSteps.map((step, index) => (
            <Stack key={step.id} direction="row" spacing={1.25} sx={{ alignItems: "flex-start" }}>
              <Chip
                size="small"
                color={step.complete ? "success" : step.current ? "primary" : "default"}
                variant={step.complete || step.current ? "filled" : "outlined"}
                label={step.complete ? "✓" : String(index + 1)}
              />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: step.current || step.complete ? 700 : 500 }}>
                  {step.label}
                </Typography>
                {step.current && <Typography variant="caption" color="primary.main">Current objective</Typography>}
                {step.complete && <Typography variant="caption" color="success.main">Completed</Typography>}
              </Box>
            </Stack>
          ))}
        </Stack>
      </Paper>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Current situation</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, whiteSpace: "pre-line", lineHeight: 1.8 }}>
          {scene.sceneText}
        </Typography>
      </Paper>
    </Stack>
  );
}
