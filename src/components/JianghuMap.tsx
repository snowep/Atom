"use client";

import type { ComponentProps } from "react";
import { Box, Button, Chip, Paper, Stack as MuiStack, Typography } from "@mui/material";
import { places, type Place, type Save } from "@/jianghu/engine";
import JianghuArtwork from "./JianghuArtwork";
import GamePageHeader from "./GamePageHeader";

type ResponsiveValue = string | Record<string, string>;
function Stack({ alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & { alignItems?: ResponsiveValue }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(alignItems ? { alignItems } : {}) }} />;
}

const labels: Record<Place, string> = {
  village: "Willowbank", forest: "Bamboo Forest", valley: "Herb Valley", sect: "Azure Sect", shrine: "Moon Shrine",
  market: "South Market", "river-town": "River Town", "mountain-pass": "Cloudbreak Pass", "abandoned-mine": "Iron Mine", "hidden-grove": "Stillwater Grove",
};

const positions: Record<Place, { x: number; y: number }> = {
  village: { x: 48, y: 47 }, forest: { x: 21, y: 66 }, valley: { x: 49, y: 84 }, sect: { x: 63, y: 17 },
  shrine: { x: 85, y: 38 }, market: { x: 67, y: 59 }, "river-town": { x: 88, y: 81 },
  "mountain-pass": { x: 88, y: 12 }, "abandoned-mine": { x: 25, y: 19 }, "hidden-grove": { x: 8, y: 43 },
};

export default function JianghuMap({ save, onTravel, disabled = false }: { save: Save; onTravel: (place: Place) => void; disabled?: boolean }) {
  const current = places[save.place];
  const links = (Object.keys(places) as Place[]).flatMap((from) => places[from].links.filter((to) => from < to).map((to) => [from, to] as const));
  const routeGeometry = links.map(([from, to]) => {
    const start = positions[from];
    const end = positions[to];
    const dx = (end.x - start.x) * 10;
    const dy = (end.y - start.y) * 6.45;
    return {
      id: from + to,
      left: start.x,
      top: start.y,
      length: Math.hypot(dx, dy) / 10,
      angle: Math.atan2(dy, dx),
    };
  });

  return (
    <Stack spacing={2.5}>
      <GamePageHeader
        eyebrow="THE TEN REGIONS"
        title="Jianghu Map"
        description="Choose a connected destination. Routes are determined by the world map; distant locations cannot be selected directly."
      />
      <Paper variant="outlined" sx={{ p: { xs: 1, sm: 1.5 }, overflow: "hidden" }}>
        <Box
          role="group"
          aria-label="Map destinations and connected travel routes"
          sx={{
            position: "relative",
            width: "100%",
            aspectRatio: "16 / 9",
            minHeight: { xs: 300, sm: 360 },
            borderRadius: 2,
            overflow: "hidden",
            backgroundColor: "background.paper",
            backgroundImage: "radial-gradient(ellipse at 18% 18%, rgba(196,160,106,.10), transparent 24%), radial-gradient(ellipse at 78% 72%, rgba(196,160,106,.07), transparent 30%)",
          }}
        >
          <Box aria-hidden="true" sx={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(180deg, rgba(12,18,15,.08), rgba(12,18,15,.22))" }}>
            {routeGeometry.map((route) => (
              <Box
                key={route.id}
                sx={{
                  position: "absolute",
                  left: `${route.left}%`,
                  top: `${route.top}%`,
                  width: `${route.length}%`,
                  borderTop: "2px dashed rgba(247,231,190,.82)",
                  filter: "drop-shadow(0 1px 2px rgba(0,0,0,.9))",
                  transformOrigin: "0 0",
                  transform: `rotate(${route.angle}rad)`,
                }}
              />
            ))}
          </Box>
          {(Object.keys(places) as Place[]).map((id) => {
            const active = id === save.place;
            const reachable = places[save.place].links.includes(id);
            const position = positions[id];
            return (
              <Button
                key={id}
                aria-label={active ? `${labels[id]} — current location: ${places[id].name}` : `${labels[id]} — travel to ${places[id].name}`}
                aria-pressed={active}
                disabled={disabled || active || !reachable}
                onClick={() => onTravel(id)}
                variant={active ? "contained" : "outlined"}
                sx={{
                  position: "absolute",
                  left: `${position.x}%`,
                  top: `${position.y}%`,
                  transform: "translate(-50%,-50%)",
                  minWidth: 0,
                  minHeight: 44,
                  px: { xs: 0.75, sm: 1.25 },
                  py: 0.65,
                  borderRadius: 1.5,
                  whiteSpace: "nowrap",
                  fontSize: { xs: 9, sm: 11 },
                  lineHeight: 1.2,
                  bgcolor: active ? "primary.main" : "rgba(24,27,23,.9)",
                  color: active ? "primary.contrastText" : "text.primary",
                  borderColor: active ? "primary.main" : "divider",
                  "&.Mui-disabled": {
                    color: active ? "primary.contrastText" : "text.disabled",
                    borderColor: active ? "primary.main" : "divider",
                    opacity: 1,
                  },
                }}
              >
                {labels[id]}
              </Button>
            );
          })}
        </Box>
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: "wrap" }}>
          <Chip size="small" color="primary" label="Current location" />
          <Chip size="small" variant="outlined" label="Connected route" />
          <Chip
            size="small"
            variant="outlined"
            disabled
            label="Unavailable route"
            sx={{
              color: "#c1c6bd",
              borderColor: "#777f73",
              "&.Mui-disabled": { opacity: 1, color: "#c1c6bd", borderColor: "#777f73" },
              "&.Mui-disabled .MuiChip-label": { color: "#c1c6bd" },
            }}
          />
        </Stack>
      </Paper>
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }}>
          <Box sx={{ width: { xs: "100%", sm: 220 }, flex: "0 0 auto" }}>
            <JianghuArtwork place={save.place} height={116} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="overline" color="primary.main">{current.region}</Typography>
            <Typography component="h2" variant="h6" sx={{ mt: 0.25 }}>{current.name}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{current.description}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
              Travel consumes 5 stamina and advances world time by two hours.
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Stack>
  );
}
