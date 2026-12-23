"use client";

import type { ComponentProps } from "react";
import { Box, Button, Chip, Paper, Stack as MuiStack, Typography } from "@mui/material";
import { places, type Place, type Save } from "@/jianghu/engine";
import JianghuArtwork from "./JianghuArtwork";
import PixelWorldMapCanvas from "./PixelWorldMapCanvas";
import { PIXEL_MAP_POSITIONS } from "@/jianghu/pixel/pixelMapAssets";
import GamePageHeader from "./GamePageHeader";

type ResponsiveValue = string | Record<string, string>;
function Stack({ alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & { alignItems?: ResponsiveValue }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(alignItems ? { alignItems } : {}) }} />;
}

const positions = PIXEL_MAP_POSITIONS;
const mapLabels: Record<Place, string> = {
  village: "Kaifeng", forest: "Zhongmu", valley: "Zhengzhou", sect: "Shaolin", shrine: "Luoyang",
  market: "Damingfu", "river-town": "Chenliu", "mountain-pass": "Songshan", "abandoned-mine": "Gongyi", "hidden-grove": "Yingtianfu",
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
        eyebrow="NORTHERN SONG · HENAN CIRCUIT"
        title="Regional Map"
        description="Historical locations and connected overland routes. The map uses Northern Song place names; internal legacy save identifiers are retained for save compatibility."
      />
      <Paper variant="outlined" sx={{ p: { xs: 1, sm: 1.5 }, overflow: "hidden" }}>
        <Box
          role="group"
          aria-label="Historical Northern Song destinations and connected travel routes"
          sx={{
            position: "relative",
            width: "100%",
            aspectRatio: "16 / 9",
            minHeight: { xs: 300, sm: 360 },
            borderRadius: 2,
            overflow: "hidden",
            backgroundColor: "background.paper",
            backgroundImage: "var(--atom-art-atlas-glow)",
          }}
        >
          <PixelWorldMapCanvas currentPlace={save.place} />
          <Box aria-hidden="true" sx={{ position: "absolute", zIndex: 1, inset: 0, pointerEvents: "none", background: "var(--atom-art-atlas-overlay)" }}>
            {routeGeometry.map((route) => (
              <Box
                key={route.id}
                sx={{
                  position: "absolute",
                  left: `${route.left}%`,
                  top: `${route.top}%`,
                  width: `${route.length}%`,
                  borderTop: "2px dashed var(--atom-art-route)",
                  filter: "drop-shadow(0 1px 2px var(--atom-art-route-shadow))",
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
                data-testid={`map-travel-${id}`}
                aria-label={active ? `${places[id].name} — current location` : `${places[id].name} — travel to destination`}
                aria-pressed={active}
                disabled={disabled || active || !reachable}
                onClick={() => onTravel(id)}
                variant={active ? "contained" : "outlined"}
                sx={{
                  position: "absolute",
                  zIndex: 2,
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
                  bgcolor: active ? "primary.main" : "var(--atom-art-marker-surface)",
                  color: active ? "primary.contrastText" : "text.primary",
                  borderColor: active ? "primary.main" : "divider",
                  "&.Mui-disabled": {
                    color: active ? "primary.contrastText" : "text.disabled",
                    borderColor: active ? "primary.main" : "divider",
                    opacity: 1,
                  },
                }}
              >
                {mapLabels[id]}
              </Button>
            );
          })}
        </Box>
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: "wrap" }}>
          <Chip size="small" color="primary" label="Current location" />
          <Chip size="small" variant="outlined" label="Connected historical route" />
          <Chip
            size="small"
            variant="outlined"
            disabled
            label="Not directly connected"
            sx={{
              color: "var(--atom-text-muted)",
              borderColor: "var(--atom-border-strong)",
              "&.Mui-disabled": { opacity: 1, color: "var(--atom-text-muted)", borderColor: "var(--atom-border-strong)" },
              "&.Mui-disabled .MuiChip-label": { color: "var(--atom-text-muted)" },
            }}
          />
        </Stack>
      </Paper>
      {save.place === "village" && (
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Typography variant="overline" color="primary.main">DONGJING · KAIFENG</Typography>
          <Typography component="h2" variant="h6" sx={{ mt: 0.25 }}>The Three Enclosures of the Capital</Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 1.5 }}>
            {[
              ["Outer City (Luo Cheng)", "The largest defensive enclosure, containing extensive residential, commercial and religious districts."],
              ["Inner City", "The central walled city within the outer enclosure."],
              ["Imperial City", "The northern palace and state precinct, enclosed within the inner city."],
            ].map(([title, detail]) => (
              <Box key={title} sx={{ flex: 1, minWidth: 0, p: 1.5, bgcolor: "action.hover", borderRadius: 1 }}>
                <Typography variant="subtitle2">{title}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{detail}</Typography>
              </Box>
            ))}
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
            Waterways through the capital included the Bian, Cai, Wuzhang and Jinshui rivers. The map is a regional schematic, not an archaeological survey.
          </Typography>
        </Paper>
      )}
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
