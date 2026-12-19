"use client";

import { Box, Paper, Typography } from "@mui/material";
import type { Place } from "@/jianghu/engine";

const scenes: Record<Place, { title: string; subtitle: string; landmark: "village" | "bamboo" | "peaks" | "temple" | "shrine" | "market" | "river" | "pass" | "mine" | "grove"; sky: string; far: string; near: string }> = {
  village: { title: "Willowbank", subtitle: "Lanterns along the river road", landmark: "village", sky: "#24251f", far: "#465044", near: "#29372e" },
  forest: { title: "Whispering Bamboo", subtitle: "A narrow trail through the eastern wilds", landmark: "bamboo", sky: "#202923", far: "#53634b", near: "#283a2d" },
  valley: { title: "Misty Herb Valley", subtitle: "Medicine grows beneath the cliffs", landmark: "peaks", sky: "#252a2c", far: "#68716b", near: "#39473d" },
  sect: { title: "Azure Mountain Sect", subtitle: "The outer court beneath the high ridge", landmark: "temple", sky: "#24252b", far: "#59616b", near: "#343b42" },
  shrine: { title: "Ruined Moon Shrine", subtitle: "Old vows beneath a weathered moon", landmark: "shrine", sky: "#252530", far: "#5b5a68", near: "#34323d" },
  market: { title: "South Gate Market", subtitle: "A hundred trades beneath canvas awnings", landmark: "market", sky: "#30251d", far: "#66513a", near: "#493322" },
  "river-town": { title: "Lantern River Town", subtitle: "The crossing that binds the lower Jianghu", landmark: "river", sky: "#202b30", far: "#53656a", near: "#293e43" },
  "mountain-pass": { title: "Cloudbreak Pass", subtitle: "A hard road between stone and sky", landmark: "pass", sky: "#252a31", far: "#65717c", near: "#343e48" },
  "abandoned-mine": { title: "Hollow Iron Mine", subtitle: "The mountain keeps its old secrets", landmark: "mine", sky: "#282522", far: "#5a5145", near: "#332d27" },
  "hidden-grove": { title: "Stillwater Hidden Grove", subtitle: "A quiet place beyond the bamboo", landmark: "grove", sky: "#202a25", far: "#4f6451", near: "#293d30" },
};

function Landmark({ kind }: { kind: (typeof scenes)[Place]["landmark"] }) {
  if (kind === "bamboo") return <g stroke="#9a9b70" strokeWidth="5" fill="none"><path d="M90 320 112 24m-4 70 38-32m-42 104 42-28M220 320 206 5m10 92-35-30m34 116-42-25M1060 320 1032 8m20 96 38-31m-36 127 43-26M1140 320 1162 32m-12 90-34-24" /><path d="M108 85h14m-20 84h14m-5 76h14m-9-145h14m-8 96h14m-8 68h14m-18-112h14m-10 80h14" stroke="#c1b47e" strokeWidth="3" /></g>;
  if (kind === "village" || kind === "market") return <g fill="#33271d" stroke="#b29462" strokeWidth="3"><path d="M140 230 245 145l110 85v90H140zM112 230l133-105 132 105" /><path d="M440 250 530 180l92 70v70H440zM420 250l110-88 112 88" /><path d="M760 235 865 155l105 80v85H760zM735 235l130-100 132 100" />{kind === "market" && <g fill="#8b5b3c"><path d="M420 190h205l-24-36H444zM735 190h236l-28-40H765z" /><path d="M470 190v120m130-120v120m185-120v120m175-120v120" fill="none" /></g>}<path d="M210 260v60m70-60v60m210-10v40m65-40v40m250-40v40m85-40v40" fill="none" /></g>;
  if (kind === "temple" || kind === "shrine") return <g fill="#302820" stroke="#b99b69" strokeWidth="3"><path d="M410 175h380v145H410zM380 175l220-110 220 110z" /><path d="M475 220h250v100H475zM450 220l150-72 150 72z" /><path d="M560 80V30h80v50" fill="none" />{kind === "shrine" && <><circle cx="950" cy="82" r="42" fill="#c8b88c" stroke="none" /><path d="M900 300V175h100v125M885 175h130M910 175l40-45 40 45" fill="none" /></>}</g>;
  if (kind === "river") return <g fill="none" stroke="#b69a6c" strokeWidth="4"><path d="M0 250q180-40 360 0t360 0 480 0" /><path d="M120 250l80 55h180l70-55M600 245l75 48h170l70-48" /><path d="M240 305v-58m-18 0h36m570 0v-58m-18 0h36" /><path d="M80 185q60-35 120 0M900 190q70-35 140 0" /></g>;
  if (kind === "pass" || kind === "peaks") return <g fill="none" stroke="#c0ae89" strokeWidth="4"><path d="M90 280 310 55l150 150 180-175 250 250 120-135 190 135" /><path d="m270 95 40-40 40 40m250-25 60-40 60 40m280 95 40-35 40 35" /><path d="M0 300q240-75 460 0t740 0" stroke="#81917b" /></g>;
  if (kind === "mine") return <g fill="#302923" stroke="#b69b6d" strokeWidth="4"><path d="M390 320V180l210-140 210 140v140z" /><path d="M470 320V210q130-150 260 0v110" fill="#171512" /><path d="M550 320v-75h100v75" fill="none" /><path d="M180 290h180m500 0h160M280 270v50m650-50v50" /></g>;
  return <g fill="none" stroke="#9eaa7d" strokeWidth="5"><path d="M110 320V180q0-100 100-100t100 100v140M890 320V170q0-110 110-110t110 110v150" /><path d="M155 180q55-65 110 0m670 0q65-70 130 0" /><path d="M450 320V220q0-75 75-75t75 75v100" stroke="#c1ad7c" /></g>;
}

export default function LocationIllustration({ place, compact = false }: { place: Place; compact?: boolean }) {
  const scene = scenes[place];
  return (
    <Paper variant="outlined" sx={{ position: "relative", height: compact ? { xs: 116, sm: 136, md: 148 } : { xs: 164, sm: 204, md: 232 }, mb: compact ? 1.5 : 2.5, overflow: "hidden", borderColor: "rgba(194,161,107,.3)", bgcolor: scene.sky }}>
      <Box component="svg" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Illustrated scene of ${scene.title}`} sx={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <rect width="1200" height="320" fill={scene.sky} />
        <circle cx="920" cy="68" r="32" fill="#c9b98d" opacity=".78" />
        <path d="M0 195 180 105 310 180 485 70 670 188 845 90 1030 180 1200 115V320H0Z" fill={scene.far} opacity=".78" />
        <path d="M0 250 180 175 330 235 500 160 690 245 850 170 1030 245 1200 185V320H0Z" fill={scene.near} />
        <path d="M0 285q210-55 400 0t400 0 400 0v35H0Z" fill="#171612" opacity=".65" />
        <Landmark kind={scene.landmark} />
        <path d="M0 318H1200" stroke="#c4a875" strokeOpacity=".45" strokeWidth="2" />
      </Box>
      <Box sx={{ position: "absolute", inset: "auto 0 0", px: { xs: 2, sm: 2.5 }, py: compact ? 1 : 1.8, background: "linear-gradient(0deg, rgba(20,17,14,.96), rgba(20,17,14,.72) 72%, transparent)" }}>
        <Typography variant="overline" sx={{ color: "#d2b77f", letterSpacing: ".2em" }}>FIELD NOTES · {scene.subtitle}</Typography>
        <Typography variant={compact ? "h6" : "h5"} sx={{ color: "#f1e6d2", fontFamily: "Georgia, serif", fontWeight: 700 }}>{scene.title}</Typography>
      </Box>
    </Paper>
  );
}
