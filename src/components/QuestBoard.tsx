"use client";

import { Box as MuiBox, Button, Chip, LinearProgress, Paper, Stack as MuiStack, Typography as MuiTypography } from "@mui/material";
import { questDefinitions, questReward, type QuestId, type Save } from "@/jianghu/engine";
import GamePageHeader from "@/components/GamePageHeader";

export default function QuestBoard({save,onAccept,onClaim,disabled}:{save:Save;onAccept:(id:QuestId)=>void;onClaim:(id:QuestId)=>void;disabled:boolean}) {
  const questIds=Object.keys(questDefinitions) as QuestId[];
  const canAcceptHere=save.place==="village"||save.place==="market";
  return <MuiStack spacing={1.5}>
    <GamePageHeader eyebrow="LOCAL CONTRACTS" title="Quest board" description="Accept work from the village or market, track its objectives, and claim rewards when the work is complete."/>
    {questIds.map(id=>{
      const definition=questDefinitions[id];
      const state=save.quests[id];
      const prerequisite=definition.prerequisite;
      const prerequisiteMet=!prerequisite||save.quests[prerequisite].claimed;
      const reward=questReward(save,id);
      const percent=Math.max(0,Math.min(100,state.progress/Math.max(1,definition.target)*100));
      const completed=state.claimed;
      const readyToClaim=state.accepted&&!completed&&state.progress>=definition.target;
      const status=completed?"Reward claimed":state.accepted?(readyToClaim?"Ready to claim":"In progress"):prerequisiteMet?"Available":"Locked";
      const statusColor=completed?"success":readyToClaim?"success":state.accepted?"primary":prerequisiteMet?"default":"warning";
      const rewardItems=Object.entries(reward.items??{}).map(([item,amount])=>String(amount)+" "+item.replaceAll("-"," "));
      return <Paper key={id} data-testid={`quest-${id}`} component="article" variant="outlined" sx={{p:{xs:2,sm:2.5},minWidth:0}}>
        <MuiStack direction={{xs:"column",sm:"row"}} sx={{justifyContent:"space-between",alignItems:{sm:"flex-start"},gap:1}}>
          <MuiBox sx={{minWidth:0}}>
            <MuiTypography component="h2" variant="h6" sx={{fontWeight:750}}>{definition.title}</MuiTypography>
            <MuiTypography variant="body2" color="text.secondary" sx={{mt:.4}}>{definition.description}</MuiTypography>
          </MuiBox>
          <Chip size="small" variant="outlined" color={statusColor} label={status}/>
        </MuiStack>
        <MuiStack direction="row" sx={{justifyContent:"space-between",mt:1.75,mb:.65}}>
          <MuiTypography variant="caption" color="text.secondary">Objective progress</MuiTypography>
          <MuiTypography variant="caption" sx={{fontWeight:700,fontVariantNumeric:"tabular-nums"}}>{state.progress}/{definition.target}</MuiTypography>
        </MuiStack>
        <LinearProgress aria-label={definition.title+" progress"} variant="determinate" value={percent}/>
        <MuiStack direction={{xs:"column",sm:"row"}} sx={{justifyContent:"space-between",alignItems:{sm:"center"},gap:1.25,mt:1.5}}>
          <MuiTypography variant="caption" color="text.secondary">
            Reward · {reward.coins} coins · {reward.reputation} reputation{reward.qi?" · "+reward.qi+" Qi":""}{rewardItems.length?" · "+rewardItems.join(", "):""}
          </MuiTypography>
          {completed
            ? <Button size="small" disabled variant="outlined">Completed</Button>
            : readyToClaim
              ? <Button size="small" variant="contained" disabled={disabled} onClick={()=>onClaim(id)}>Claim reward</Button>
              : state.accepted
                ? <Button size="small" disabled variant="outlined">Objectives remaining</Button>
                : <Button size="small" variant="outlined" disabled={disabled||!prerequisiteMet||!canAcceptHere} onClick={()=>onAccept(id)}>Accept quest</Button>}
        </MuiStack>
        {!state.accepted&&!completed&&!prerequisiteMet&&prerequisite&&<MuiTypography variant="caption" color="warning.main" sx={{display:"block",mt:1}}>Requires completed quest: {questDefinitions[prerequisite].title}.</MuiTypography>}
        {!state.accepted&&!completed&&prerequisiteMet&&!canAcceptHere&&<MuiTypography variant="caption" color="text.secondary" sx={{display:"block",mt:1}}>Visit Willowbank Village or South Gate Market to accept this contract.</MuiTypography>}
      </Paper>;
    })}
  </MuiStack>;
}
