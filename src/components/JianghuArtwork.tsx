"use client";

import { Box } from "@mui/material";
import { places, type Place } from "@/jianghu/engine";

const palettes: Record<Place, { sky: string; horizon: string; ground: string; light: string }> = {
  village: { sky: "#3b5260", horizon: "#a47a52", ground: "#3a4a3a", light: "#e2bc7d" },
  forest: { sky: "#263e3a", horizon: "#55715a", ground: "#1d3029", light: "#d8c18b" },
  valley: { sky: "#46586b", horizon: "#9aa79b", ground: "#40554a", light: "#d7d3b3" },
  sect: { sky: "#34465d", horizon: "#778b9b", ground: "#303b3a", light: "#e0c58d" },
  shrine: { sky: "#343b4b", horizon: "#8c8171", ground: "#353d35", light: "#d8d0aa" },
  market: { sky: "#654d3d", horizon: "#bb8b5b", ground: "#49372d", light: "#edc17a" },
  "river-town": { sky: "#344b5b", horizon: "#7e9a9a", ground: "#2d4545", light: "#e0c28b" },
  "mountain-pass": { sky: "#344352", horizon: "#87939b", ground: "#333d3d", light: "#d9c9a5" },
  "abandoned-mine": { sky: "#30363d", horizon: "#726e67", ground: "#292d2c", light: "#c8a36d" },
  "hidden-grove": { sky: "#2e4843", horizon: "#77907a", ground: "#263d34", light: "#d9d1a4" },
};

export default function JianghuArtwork({ place, height = 190 }: { place: Place; height?: number }) {
  const colors = palettes[place];
  return (
    <Box role="img" aria-label={`Illustration of ${places[place].name}`} sx={{ position: "relative", height, overflow: "hidden", borderRadius: 1.5, bgcolor: colors.sky }}>
      <svg viewBox="0 0 1200 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`sky-${place}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={colors.sky}/><stop offset="1" stopColor={colors.horizon}/></linearGradient>
          <linearGradient id={`land-${place}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={colors.horizon}/><stop offset="1" stopColor={colors.ground}/></linearGradient>
          <linearGradient id={`mist-${place}`}><stop stopColor="#e7d6b4" stopOpacity=".22"/><stop offset="1" stopColor="#e7d6b4" stopOpacity="0"/></linearGradient>
        </defs>
        <rect width="1200" height="360" fill={`url(#sky-${place})`}/>
        <circle cx="920" cy="82" r="42" fill={colors.light} opacity=".78"/>
        <circle cx="920" cy="82" r="62" fill={colors.light} opacity=".09"/>
        <path d="M0 230 170 92 315 214 470 70 655 226 820 112 1010 230 1120 130 1200 200V360H0Z" fill="#202a2b" opacity=".54"/>
        <path d="M0 255 180 155 330 244 500 125 690 250 860 160 1040 245 1200 165V360H0Z" fill={colors.ground} opacity=".9"/>
        <path d="M0 278 Q210 230 390 278 T760 276 T1200 260V360H0Z" fill={`url(#land-${place})`}/>
        <path d="M0 292 Q250 265 490 300 T930 292 T1200 284" fill="none" stroke={colors.light} strokeOpacity=".25" strokeWidth="3"/>
        <path d="M0 315 Q240 288 470 320 T900 310 T1200 306" fill="none" stroke="#e7d6b4" strokeOpacity=".12" strokeWidth="2"/>
        <g fill="#1a2724" opacity=".8">
          <path d="M70 270 110 166 150 270Z M120 275 162 145 204 275Z M1030 280 1075 150 1120 280Z M1090 282 1130 178 1170 282Z"/>
          <path d="M110 170 162 145 150 170Z M1075 150 1130 178 1120 182Z" fill={colors.light} opacity=".2"/>
        </g>
        {place === "village" && <g fill="#2a2823" stroke={colors.light} strokeOpacity=".28" strokeWidth="3"><path d="M300 265V195L390 142 480 195V265Z"/><path d="M280 198 390 125 500 198 470 198 390 155 310 198Z"/><path d="M520 270V215L590 175 660 215V270Z"/><path d="M505 216 590 164 675 216 650 216 590 190 530 216Z"/></g>}
        {place === "forest" && <g stroke="#172a24" strokeWidth="12" strokeLinecap="round"><path d="M270 280Q260 190 275 85 M320 280Q345 180 330 55 M900 280Q880 170 895 60 M950 280Q975 180 965 90"/><path d="M275 155 220 110 M330 135 390 80 M895 145 850 95 M965 160 1025 105" strokeWidth="7"/></g>}
        {place === "valley" && <g fill="#536c61" opacity=".9"><path d="M300 275 480 125 620 275Z"/><path d="M520 275 720 105 890 275Z"/><path d="M425 175 480 125 535 175Z" fill="#c6c6b4" opacity=".7"/></g>}
        {place === "sect" && <g fill="#242b2c" stroke={colors.light} strokeOpacity=".32" strokeWidth="3"><path d="M510 275V150H690V275Z"/><path d="M485 154 600 90 715 154 680 154 600 122 520 154Z"/><path d="M545 150V112H655V150Z"/><path d="M525 110 600 65 675 110 650 110 600 88 550 110Z"/></g>}
        {place === "shrine" && <g fill="none" stroke="#252b2a" strokeWidth="12" strokeLinecap="round"><path d="M440 275V145H760V275 M420 145H780 M455 120H745"/><path d="M470 145 600 95 730 145" strokeWidth="8"/></g>}
        {place === "market" && <g stroke="#292521" strokeWidth="4"><path d="M290 270V195H470V270Z M500 270V190H680V270Z M710 270V205H875V270Z" fill="#40362b"/><path d="M270 200 380 145 490 200Z" fill="#9b604b"/><path d="M480 195 590 140 700 195Z" fill="#6f7d66"/><path d="M690 208 790 160 890 208Z" fill="#a17b4f"/></g>}
        {place === "river-town" && <g fill="#252c2a" stroke={colors.light} strokeOpacity=".3" strokeWidth="3"><path d="M330 260Q480 295 630 260L590 300H390Z"/><path d="M480 255V150L560 210H480Z" fill="#b5a17b"/><path d="M760 270Q900 295 1030 265L995 300H800Z"/></g>}
        {place === "mountain-pass" && <g fill="none" stroke="#252b2a" strokeWidth="16"><path d="M180 280 400 120 600 280 M600 280 800 110 1030 280"/><path d="M440 265H760 M460 245H740" strokeWidth="7"/></g>}
        {place === "abandoned-mine" && <g fill="#252a29" stroke={colors.light} strokeOpacity=".25" strokeWidth="5"><path d="M420 280V205Q600 70 780 205V280Z"/><path d="M490 280V220Q600 140 710 220V280Z" fill="#101719"/><path d="M565 280V240H635V280Z" fill="#b78d57" opacity=".35"/></g>}
        {place === "hidden-grove" && <g fill="#1c332b"><path d="M350 280Q330 130 430 90Q520 145 500 280Z"/><path d="M720 280Q700 125 805 80Q900 145 875 280Z"/></g>}
        <path d="M0 285 Q180 265 360 290 T720 290 T1200 275V360H0Z" fill="#111a17" opacity=".34"/>
        <rect width="1200" height="360" fill="url(#mist-${place})"/>
      </svg>
      <Box sx={{ position: "absolute", inset: "auto 0 0", px: 2, py: 1.1, background: "linear-gradient(transparent, rgba(12,10,8,.82))" }}>
        <Box sx={{ color: "#f0dfbf", fontFamily: 'Georgia, "Times New Roman", serif', fontSize: { xs: 15, sm: 18 }, fontWeight: 700, letterSpacing: ".025em" }}>{places[place].name}</Box>
        <Box sx={{ color: "rgba(240,223,191,.72)", fontSize: 10, letterSpacing: ".16em", textTransform: "uppercase" }}>{places[place].region}</Box>
      </Box>
    </Box>
  );
}
