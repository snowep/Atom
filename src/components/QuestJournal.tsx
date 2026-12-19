import { Alert, Box, Button, Chip, LinearProgress, Paper, Stack as MuiStack, Typography as MuiTypography, type ComponentProps } from "@mui/material";

import { Alert, Box, Button, Chip, LinearProgress, Paper, Stack, Typography } from "@mui/material";
import { acceptQuest, claimQuest, questDefinitions, questReward, type QuestId, type Save } from "@/jianghu/engine";

type ResponsiveValue = string | Record<string, string>;
function Stack({ justifyContent, alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & { justifyContent?: ResponsiveValue; alignItems?: ResponsiveValue }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(justifyContent ? { justifyContent } : {}), ...(alignItems ? { alignItems } : {}) }} />;
}
function Typography({ fontWeight, sx, ...props }: ComponentProps<typeof MuiTypography> & { fontWeight?: number }) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}) }} />;
}

export default function QuestJournal({ save, onResult, disabled = false }: { save: Save; onResult: (result: ReturnType<typeof acceptQuest>) => void; disabled?: boolean }) {
  const atBoard = save.place === "village" || save.place === "market";
  return (
    <Stack spacing={2.5}>
      <Box><Typography variant="overline" color="primary.main">CONTRACTS AND PROMISES</Typography><Typography variant="h4" sx={{ mt: .5 }}>Quest Journal</Typography><Typography color="text.secondary" sx={{ mt: .75 }}>Track every request, its prerequisites, and the reward owed to you.</Typography></Box>
      {!atBoard && <Alert severity="info" variant="outlined">You can review quests anywhere. Accept new requests and claim rewards at Willowbank Village or South Gate Market.</Alert>}
      <Stack spacing={1.5}>
        {(Object.entries(questDefinitions) as [QuestId, (typeof questDefinitions)[QuestId]][]).map(([id, definition]) => {
          const state = save.quests[id], reward = questReward(save, id);
          const locked = !!definition.prerequisite && !save.quests[definition.prerequisite].claimed;
          const complete = state.progress >= definition.target;
          const status = state.claimed ? "Completed" : state.accepted && complete ? "Ready to claim" : state.accepted ? "In progress" : locked ? "Locked" : "Available";
          const color = state.claimed ? "success" : state.accepted && complete ? "warning" : locked ? "default" : "primary";
          return (
            <Paper key={id} variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1}>
                <Box sx={{ minWidth: 0 }}><Typography variant="h6">{definition.title}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{definition.description}</Typography></Box>
                <Chip size="small" color={color} variant="outlined" label={status} sx={{ alignSelf: { xs: "flex-start", sm: "center" } }}/>
              </Stack>
              <Stack direction="row" justifyContent="space-between" sx={{ mt: 2 }}><Typography variant="caption" color="text.secondary">Objective progress</Typography><Typography variant="caption" fontWeight={700}>{state.progress} / {definition.target}</Typography></Stack>
              <LinearProgress variant="determinate" value={Math.min(100, state.progress / definition.target * 100)} sx={{ mt: .75, height: 7 }}/>
              <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={1.25} sx={{ mt: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Reward · {reward.coins} coins · {reward.reputation} reputation{reward.qi ? ` · ${reward.qi} Qi` : ""}{reward.items ? ` · ${Object.entries(reward.items).map(([item, count]) => `${count} ${item}`).join(", ")}` : ""}</Typography>
                <Button size="small" variant={state.accepted && complete ? "contained" : "outlined"} disabled={disabled || state.claimed || locked || (state.accepted && !complete) || !atBoard} onClick={() => onResult(state.accepted ? claimQuest(save, id) : acceptQuest(save, id))}>{state.claimed ? "Reward claimed" : locked ? "Prerequisite required" : state.accepted ? complete ? "Claim reward" : "In progress" : "Accept quest"}</Button>
              </Stack>
            </Paper>
          );
        })}
      </Stack>
    </Stack>
  );
}
