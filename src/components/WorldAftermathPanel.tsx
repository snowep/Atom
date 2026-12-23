"use client";

import { Alert, Box as MuiBox, Button, Paper, Stack as MuiStack, Typography as MuiTypography } from "@mui/material";
import type { Save } from "@/jianghu/engine";
import GamePageHeader from "@/components/GamePageHeader";

export default function WorldAftermathPanel({save,onMap,onStories}:{save:Save;onMap:()=>void;onStories:()=>void}) {
  const latest=save.journal.filter(entry=>entry.id.startsWith("living-world:")).slice(-8).reverse();
  return <MuiStack spacing={2.5}>
    <GamePageHeader eyebrow="LIVING-WORLD CONSEQUENCE" title="Willowbank aftermath" description="A hostile event reached the settlement. The people and stories changed according to what each living actor actually experienced."/>
    <Paper variant="outlined" sx={{p:{xs:2,md:3},borderColor:"error.main"}}>
      <MuiTypography variant="overline" color="error.main">CAMPAIGN BRANCH · VILLAGE ATTACKED</MuiTypography>
      <MuiTypography component="h2" variant="h5" sx={{mt:.5}}>The village has changed.</MuiTypography>
      <MuiTypography variant="body1" color="text.secondary" sx={{mt:1,lineHeight:1.8}}>
        A hostile actor reached Willowbank. Each resident&apos;s location, preparedness, exposure and the village&apos;s defenses shaped an independent outcome. The Chronicle records the actual losses, injuries, escapes and departures in this save.
      </MuiTypography>
      {save.livingWorld.npcStatus.lin==="dead"&&<Alert severity="error" variant="outlined" sx={{mt:1.5}}>Lin Zhaoyu died. His relationships and unfinished obligations may now change the lives and quests of people connected to him.</Alert>}
      {save.livingWorld.npcStatus.lin==="alive"&&<Alert severity="success" variant="outlined" sx={{mt:1.5}}>Lin Zhaoyu survived this event. His own route and choices remain part of the world&apos;s next decisions.</Alert>}
      {save.livingWorld.npcStatus.herbalist==="missing"&&<Alert severity="warning" variant="outlined" sx={{mt:1.5}}>Mei Qinglan is missing. Her departure followed the events recorded in the Chronicle; search the surrounding region for new information.</Alert>}
      {save.livingWorld.npcStatus.herbalist==="alive"&&<Alert severity="info" variant="outlined" sx={{mt:1.5}}>Mei Qinglan survived and remains part of Willowbank&apos;s living community.</Alert>}
      <MuiStack direction={{xs:"column",sm:"row"}} sx={{gap:1,mt:2}}>
        <Button variant="contained" onClick={onStories}>Open Ashes at Willowbank</Button>
        <Button variant="outlined" onClick={onMap}>Open world map</Button>
      </MuiStack>
    </Paper>
    {latest.length>0&&<MuiBox>
      <MuiTypography component="h2" variant="subtitle1" sx={{fontWeight:750,mb:1}}>What changed</MuiTypography>
      <MuiStack spacing={1}>
        {latest.map((entry,index)=><MuiBox key={entry.id+"-"+index} sx={{borderLeft:2,borderColor:"divider",pl:1.5,py:.4}}>
          <MuiTypography variant="caption" color="text.secondary">{entry.title} · Day {entry.day}</MuiTypography>
          <MuiTypography variant="body2" sx={{mt:.25}}>{entry.text}</MuiTypography>
        </MuiBox>)}
      </MuiStack>
    </MuiBox>}
  </MuiStack>;
}
