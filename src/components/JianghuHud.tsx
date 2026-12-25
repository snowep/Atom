"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import {
  Box as MuiBox,
  Chip,
  Container,
  LinearProgress,
  Paper,
  Stack as MuiStack,
  Typography as MuiTypography,
} from "@mui/material";
import { deriveStats, places, type Place, type Save } from "@/jianghu/engine";

type ResponsiveValue = string | Record<string, string>;
function Box({ textAlign, sx, ...props }: ComponentProps<typeof MuiBox> & { textAlign?: string }) {
  return <MuiBox {...props} sx={{ ...(sx as object), ...(textAlign ? { textAlign } : {}) }} />;
}
function Stack({ justifyContent, alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & {
  justifyContent?: ResponsiveValue;
  alignItems?: ResponsiveValue;
}) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(justifyContent ? { justifyContent } : {}), ...(alignItems ? { alignItems } : {}) }} />;
}
function Typography({ fontWeight, letterSpacing, fontSize, sx, ...props }: ComponentProps<typeof MuiTypography> & {
  fontWeight?: number;
  letterSpacing?: string;
  fontSize?: number;
}) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}), ...(letterSpacing ? { letterSpacing } : {}), ...(fontSize !== undefined ? { fontSize } : {}) }} />;
}

export function StatusBar({save,location,derived}:{save:Save;location:typeof places[Place];derived:ReturnType<typeof deriveStats>}) {
 const bars=[{label:"Health",value:save.health,max:derived.maxHealth},{label:"Stamina",value:save.stamina,max:derived.maxStamina},{label:"Qi",value:save.qi,max:derived.maxQi}];
 const time=String(save.hour).padStart(2,"0")+":"+String(save.minute).padStart(2,"0");
 return <MuiBox component="section" aria-label="Character status" sx={{position:"sticky",top:0,zIndex:10,borderBottom:1,borderColor:"rgba(201,166,107,.20)",bgcolor:"rgba(17,24,19,.96)",backgroundImage:"linear-gradient(90deg, rgba(201,166,107,.045), transparent 55%)",backdropFilter:"blur(14px)"}}>
  <Container maxWidth="xl" sx={{py:1.5}}>
   <MuiStack direction="row" sx={{flexWrap:"wrap",alignItems:"center",gap:2}}>
    <MuiStack direction="row" sx={{minWidth:145,alignItems:"baseline",gap:1}}>
     <Typography fontWeight={750}>{save.name}</Typography><Typography variant="caption" color="text.secondary">Lv {save.level}</Typography>
    </MuiStack>
    {save.combat&&<MuiBox sx={{display:"flex",alignItems:"center",gap:.75,minWidth:0,flex:{xs:"1 1 100%",sm:"0 1 auto"},px:1,py:.5,border:1,borderColor:"warning.main",borderRadius:1}}>
      <Chip size="small" color="warning" label="Combat"/>
      <MuiTypography variant="caption" sx={{minWidth:0,fontVariantNumeric:"tabular-nums"}}>{save.combat.enemy} · {save.combat.enemyHealth}/{save.combat.enemyMaxHealth} HP · Round {save.combat.round}</MuiTypography>
    </MuiBox>}
    {bars.map((bar)=><Box key={bar.label} sx={{width:{xs:"calc(33.33% - 12px)",sm:132},minWidth:76,p:1,border:"1px solid rgba(226,220,198,.08)",borderRadius:2,backgroundColor:"rgba(255,255,255,.018)"}}>
     <MuiStack direction="row" sx={{justifyContent:"space-between",gap:0.5}}>
      <Typography variant="caption" color="text.secondary">{bar.label}</Typography>
      <Typography variant="caption" sx={{fontVariantNumeric:"tabular-nums"}}>{bar.value}/{bar.max}</Typography>
     </MuiStack>
     <LinearProgress aria-label={bar.label} color={bar.label==="Health"?"error":bar.label==="Qi"?"info":"success"} variant="determinate" value={Math.max(0,Math.min(100,bar.value/Math.max(1,bar.max)*100))} sx={{height:6,borderRadius:4,mt:.65}}/>
    </Box>)}
    <Box sx={{flex:1,minWidth:180,ml:{sm:"auto"},textAlign:{xs:"left",sm:"right"}}}>
     <Typography variant="caption" color="text.secondary">Day {save.day} · {time} · {location.name}</Typography>
    </Box>
   </MuiStack>
  </Container>
 </MuiBox>;
}

export function MessageLog({save}:{save:Save}) {
 const scrollRef=useRef<HTMLDivElement>(null);
 const entries=save.journal.slice(-12);
 const latest=entries[entries.length-1];
 const latestId=latest?.id;
 const latestTitle=latest?.title;
 const latestText=latest?.text;
 const [announcement,setAnnouncement]=useState("");
 const latestIdRef=useRef<string|null>(null);
 const mountedRef=useRef(false);
 useEffect(()=>{
  if(!mountedRef.current){mountedRef.current=true;latestIdRef.current=latestId??null;return;}
  if(!latestId||latestId===latestIdRef.current)return;
  latestIdRef.current=latestId;
  setAnnouncement((latestTitle??"")+". "+(latestText??""));
 },[latestId,latestTitle,latestText]);
 useEffect(()=>{const node=scrollRef.current;if(node)node.scrollTop=node.scrollHeight;},[entries.length,latest?.id]);
 return <Paper component="section" aria-label="Recent events" variant="outlined" sx={{mb:2.5,p:{xs:1.5,md:2},borderColor:"divider"}}>
  <MuiStack direction="row" sx={{justifyContent:"space-between",alignItems:"baseline",mb:1}}>
   <Typography variant="overline" color="text.secondary">Recent events</Typography>
   <Typography variant="caption" color="text.secondary">Last {entries.length} entries</Typography>
  </MuiStack>
  <MuiBox ref={scrollRef} role="region" aria-label="Event history" aria-live="off" sx={{maxHeight:190,overflowY:"auto",pr:1,overscrollBehavior:"contain"}}>
   {entries.length===0?<Typography variant="body2" color="text.secondary">Your journey&apos;s events will appear here.</Typography>:entries.map((entry,index)=>
    <MuiStack key={entry.id+"-"+index} direction="row" sx={{py:.5,alignItems:"baseline",gap:1.25}}>
     <Typography variant="caption" color="text.secondary" sx={{minWidth:46,flexShrink:0}}>Day {entry.day}</Typography>
     <Typography variant="body2" sx={{fontWeight:600,minWidth:0}}>{entry.title}</Typography>
     <Typography variant="body2" color="text.secondary" sx={{minWidth:0,flex:1}}>{entry.text}</Typography>
    </MuiStack>
   )}
  </MuiBox>
  <MuiBox aria-live="polite" aria-atomic="true" sx={{position:"absolute",width:"1px",height:"1px",padding:0,margin:"-1px",overflow:"hidden",clip:"rect(0,0,0,0)",whiteSpace:"nowrap",border:0}}>
   {announcement}
  </MuiBox>
 </Paper>;
}
