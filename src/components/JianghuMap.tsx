"use client";

import type { ComponentProps } from "react";
import { Box, Button, Chip, Paper, Stack as MuiStack, Typography } from "@mui/material";
import { places, type Place, type Save } from "@/jianghu/engine";
import JianghuArtwork from "./JianghuArtwork";

type ResponsiveValue = string | Record<string, string>;
function Stack({ alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & { alignItems?: ResponsiveValue }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(alignItems ? { alignItems } : {}) }} />;
}

const labels: Record<Place, string> = {
  village: "Willowbank", forest: "Bamboo Forest", valley: "Herb Valley", sect: "Azure Sect", shrine: "Moon Shrine",
  market: "South Market", "river-town": "River Town", "mountain-pass": "Cloudbreak Pass", "abandoned-mine": "Iron Mine", "hidden-grove": "Stillwater Grove",
};

const positions: Record<Place, { x: number; y: number }> = {
  village: { x: 18, y: 58 }, forest: { x: 39, y: 43 }, valley: { x: 58, y: 24 }, sect: { x: 72, y: 49 },
  shrine: { x: 50, y: 72 }, market: { x: 34, y: 78 }, "river-town": { x: 82, y: 78 },
  "mountain-pass": { x: 88, y: 35 }, "abandoned-mine": { x: 73, y: 12 }, "hidden-grove": { x: 14, y: 18 },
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
      <Box><Typography variant="overline" color="primary.main">THE TEN REGIONS</Typography><Typography variant="h4" sx={{ mt: .5 }}>Jianghu Map</Typography><Typography color="text.secondary" sx={{ mt: .75 }}>Choose a connected destination. Routes are determined by the world map; distant locations cannot be selected directly.</Typography></Box>
      <Paper variant="outlined" sx={{ p: { xs: 1, sm: 2 }, overflow: "hidden" }}>
        <Box sx={{ position: "relative", width: "100%", aspectRatio: "1.55", minHeight: 300, borderRadius: 1, overflow: "hidden", background: "radial-gradient(ellipse at 50% 45%, #64715d 0%, #394b42 48%, #222b27 100%)" }}>
          <Box aria-hidden="true" sx={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            <Box sx={{
              position: "absolute",
              inset: 0,
              backgroundImage: "linear-gradient(rgba(226,208,166,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(226,208,166,.07) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}/>
            {routeGeometry.map((route) => (
              <Box
                key={route.id}
                sx={{
                  position: "absolute",
                  left: `${route.left}%`,
                  top: `${route.top}%`,
                  width: `${route.length}%`,
                  borderTop: "2px dashed rgba(215,196,154,.48)",
                  transformOrigin: "0 0",
                  transform: `rotate(${route.angle}rad)`,
                }}
              />
            ))}
            <Box sx={{
              position: "absolute",
              left: "-12%",
              top: "70%",
              width: "124%",
              height: "24%",
              borderTop: "18px solid rgba(179,197,177,.16)",
              borderRadius: "50%",
              transform: "rotate(-4deg)",
            }}/>
          </Box>    </svg>
          {(Object.keys(places) as Place[]).map((id) => {
            const active = id === save.place;
            const reachable = places[save.place].links.includes(id);
            const position = positions[id];
            return (
              <Button key={id} aria-label={`Travel to ${places[id].name}`} disabled={disabled || active || !reachable} onClick={() => onTravel(id)} variant={active ? "contained" : "outlined"} sx={{ position: "absolute", left: `${position.x}%`, top: `${position.y}%`, transform: "translate(-50%,-50%)", minWidth: 0, px: { xs: .8, sm: 1.25 }, py: .7, borderRadius: 1.5, whiteSpace: "nowrap", fontSize: { xs: 9, sm: 11 }, lineHeight: 1.2, bgcolor: active ? "primary.main" : "rgba(24,27,23,.88)", color: active ? "#21170d" : "#e8d8b7", borderColor: active ? "primary.main" : "rgba(224,205,164,.55)", "&.Mui-disabled": { color: active ? "#21170d" : "rgba(232,216,183,.38)", borderColor: "rgba(224,205,164,.18)" } }}>{labels[id]}</Button>
            );
          })}
        </Box>
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: "wrap" }}>
          <Chip size="small" color="primary" label="Current location"/>
          <Chip size="small" variant="outlined" label="Connected route"/>
          <Chip size="small" variant="outlined" label="Unavailable route"/>
        </Stack>
      </Paper>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }}>
          <Box sx={{ width: { xs: "100%", sm: 220 }, flex: "0 0 auto" }}><JianghuArtwork place={save.place} height={116}/></Box>
          <Box sx={{ flex: 1 }}><Typography variant="overline" color="primary.main">{current.region}</Typography><Typography variant="h6">{current.name}</Typography><Typography variant="body2" color="text.secondary">{current.description}</Typography><Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: .5 }}>Travel consumes 5 stamina and advances world time by two hours.</Typography></Box>
        </Stack>
      </Paper>
    </Stack>
  );
}
