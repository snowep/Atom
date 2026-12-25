"use client";

import { Alert, Box, Button, Chip, Paper, Stack, Typography as MuiTypography } from "@mui/material";
import type { ComponentProps } from "react";
import DiceRoll, { type DiceRollResult } from "@/components/DiceRoll";
import JianghuArtwork from "@/components/JianghuArtwork";
import { getNpcDisplayIdentity } from "@/jianghu/npc-display";
import GamePageHeader from "@/components/GamePageHeader";
import { npcsAtLocation, places, stories, type Save } from "@/jianghu/engine";

function Typography({ fontWeight, letterSpacing, fontSize, sx, ...props }: ComponentProps<typeof MuiTypography> & {
  fontWeight?: number;
  letterSpacing?: string;
  fontSize?: number;
}) {
  return <MuiTypography {...props} sx={{
    ...(sx as object),
    ...(fontWeight !== undefined ? { fontWeight } : {}),
    ...(letterSpacing ? { letterSpacing } : {}),
    ...(fontSize !== undefined ? { fontSize } : {}),
  }} />;
}

type Story = (typeof stories)[number];
type Npc = ReturnType<typeof npcsAtLocation>[number];

type Props = {
  save: Save;
  diceResult: DiceRollResult | null;
  active: Story[];
  available: Story[];
  presentNpcs: Npc[];
  campaignActive: boolean;
  onReturnToWorld: () => void;
  onOpenMap: () => void;
  onTalk: (person: Npc) => void;
  onChooseStory: (storyId: string, choiceId: string) => void;
  onBeginStory: (storyId: string) => void;
};

export default function StoryCampaignView({ save, diceResult, active, available, presentNpcs, campaignActive, onReturnToWorld, onOpenMap, onTalk, onChooseStory, onBeginStory }: Props) {
  return (
    <Stack spacing={2.5}><GamePageHeader eyebrow="THE CURRENT CAMPAIGN" title={save.livingWorld.questBranches["herbalist"]==="willowbank-attacked"?"Willowbank Aftermath":"The Missing Herbalist"} description={save.livingWorld.questBranches["herbalist"]==="willowbank-attacked"?"A hostile event changed the settlement. Read the recorded outcomes and choose how to respond to the people who remain.":"One rescue. One dangerous path. Your decisions, checks, and consequences persist in the same world."}/>{diceResult&&<DiceRoll result={diceResult}/>}<Alert severity="info" variant="outlined">Dice are rolled only when a consequential choice requires a check. Atom automatically applies normal rolls, advantage or disadvantage from preparation and current condition.</Alert>{save.livingWorld.questBranches["herbalist"]==="willowbank-attacked"&&<Paper variant="outlined" sx={{p:{xs:2,md:3},borderColor:"error.main",mb:2}}><Typography variant="overline" color="error.main">CAMPAIGN BRANCH · WILLOWBANK ATTACKED</Typography><Typography variant="h5" sx={{mt:.5}}>The village did not wait for you</Typography><Typography color="text.secondary" sx={{mt:1,lineHeight:1.8}}>A hostile actor reached Willowbank. Each resident experienced the event according to their location, preparedness, exposure and the settlement&apos;s defenses. The Chronicle records who was injured, who fled, who is missing and who died. This story follows those saved world facts; no particular casualty is assumed.</Typography>{save.livingWorld.npcStatus.lin==="dead"&&<Alert severity="error" variant="outlined" sx={{mt:1.5}}>Lin Zhaoyu died. Any lead or quest that depended on him must now use another witness or an alternate outcome.</Alert>}{save.livingWorld.npcStatus.herbalist==="missing"&&<Alert severity="warning" variant="outlined" sx={{mt:1.5}}>Mei Qinglan is missing from Willowbank. Her healing services and the disciple-training route are now affected.</Alert>}<Stack direction="row" spacing={1} sx={{mt:2,flexWrap:"wrap"}}><Button variant="contained" onClick={()=>save.place==="village"?onReturnToWorld():onOpenMap()}>{save.place==="village"?"Return to the village":"Open the map"}</Button>{save.place==="village"&&presentNpcs.map(person=><Button key={person.id} variant="outlined" onClick={()=>onTalk(person)}>Speak with {getNpcDisplayIdentity(save,person).name}</Button>)}</Stack></Paper>}{active.filter(st=>!(st.id==="herbalist"&&save.livingWorld.questBranches["herbalist"]==="willowbank-attacked")).map(st=>{const node=st.nodes.find(n=>n.id===save.progress[st.id]);if(!node)return null;return <Paper key={st.id} variant="outlined" sx={{p:{xs:2.5,md:4},borderColor:"rgba(196,160,106,.5)",backgroundColor:"rgba(196,160,106,.035)",boxShadow:"0 12px 36px rgba(0,0,0,.16)"}}><JianghuArtwork place={node.requiredPlace??st.place} height={148}/><Chip size="small" color="success" label="IN PROGRESS" sx={{mt:1.5,mb:1.5}}/><Typography variant="h6" fontWeight={750}>{st.title}</Typography><Typography variant="overline" color="text.secondary">{node.title}</Typography>{node.requiredPlace&&<Typography variant="caption" color="text.secondary" sx={{display:"block",mt:.5}}>Stage location · {places[node.requiredPlace].name}</Typography>}<Paper variant="outlined" sx={{mt:2.25,p:{xs:2.5,md:3.5},minHeight:150,borderColor:"rgba(196,160,106,.42)",background:"linear-gradient(135deg, rgba(196,160,106,.075), rgba(196,160,106,.015))"}}><Typography variant="overline" color="primary.main" letterSpacing=".14em">SCENE</Typography><Typography variant="body1" sx={{mt:.8,fontSize:{xs:16,md:18},lineHeight:2}}>{node.text}</Typography></Paper>{node.requiredPlace&&save.place!==node.requiredPlace&&<Alert severity="info" variant="outlined" sx={{mt:2}}>This stage takes place in {places[node.requiredPlace].name}. Travel there before choosing how to proceed. Current location: {places[save.place].name}.</Alert>}<Stack spacing={1.25} sx={{mt:2.5}}>{node.choices.map(c=><Button key={c.id} disabled={campaignActive||!!node.requiredPlace&&save.place!==node.requiredPlace} variant="outlined" color="inherit" onClick={()=>onChooseStory(st.id,c.id)} sx={{justifyContent:"flex-start",textAlign:"left",py:1.7,px:2,borderColor:"divider",backgroundColor:"rgba(255,255,255,.012)","&:hover":{borderColor:"primary.main",backgroundColor:"rgba(196,160,106,.07)"}}}><Box><Typography fontWeight={700}>{c.label}</Typography><Typography variant="caption" color="text.secondary">{c.detail}</Typography>{c.check&&<Chip size="small" color="info" variant="outlined" label={c.check.skill.toUpperCase()+" CHECK · DC "+c.check.difficultyClass} sx={{mt:0.75}}/>}</Box></Button>)}</Stack></Paper>})}{available.map(st=>{const missingAll=st.requiresFlags?.some(flag=>!save.flags.includes(flag))??false,missingAny=!!st.requiresAnyFlags?.length&&!st.requiresAnyFlags.some(flag=>save.flags.includes(flag)),missingStory=st.requiresCompleted?.some(id=>!save.completed.includes(id))??false,locked=missingAll||missingAny||missingStory;return <Paper key={st.id} variant="outlined" sx={{p:2.5,opacity:locked?0.82:1}}><JianghuArtwork place={st.place} height={100}/><Typography variant="overline" color="primary.main" sx={{display:"block",mt:1.5}}>{st.tag}</Typography><Typography variant="h6" fontWeight={750}>{st.title}</Typography><Typography color="text.secondary" sx={{mt:1}}>{st.description}</Typography><Typography variant="caption" color="text.secondary" sx={{mt:1,display:"block"}}>Begins at {places[st.place].name}</Typography>{locked&&<Typography variant="caption" color="warning.main" sx={{mt:1,display:"block"}}>Locked · {st.prerequisiteText??"Complete its prerequisites first."}</Typography>}<Button sx={{mt:2}} variant="contained" disabled={save.place!==st.place||locked} onClick={()=>onBeginStory(st.id)}>{locked?"Locked":save.place===st.place?"Begin story":`Travel to ${places[st.place].name}`}</Button></Paper>})}{save.completed.length>0&&<Alert severity="success" variant="outlined">Completed: {save.completed.map(id=>stories.find(s=>s.id===id)?.title).join(" · ")}</Alert>}</Stack>
  );
}
