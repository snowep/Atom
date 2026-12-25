"use client";

import { type ComponentProps } from "react";
import useMediaQuery from "@mui/material/useMediaQuery";
import { ExpandMoreRounded } from "@mui/icons-material";
import {
  Accordion as MuiAccordion,
  AccordionDetails as MuiAccordionDetails,
  AccordionSummary as MuiAccordionSummary,
  Box as MuiBox,
  Button,
  Paper,
  Stack as MuiStack,
  Typography as MuiTypography,
} from "@mui/material";
import { npcIdentityKnown, places, npcsAtLocation, type NpcId, type Place, type Save } from "@/jianghu/engine";
import { getNpcDisplayIdentity } from "@/jianghu/npc-display";

function Typography({ fontWeight, letterSpacing, fontSize, sx, ...props }: ComponentProps<typeof MuiTypography> & {
  fontWeight?: number;
  letterSpacing?: string;
  fontSize?: number;
}) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}), ...(letterSpacing ? { letterSpacing } : {}), ...(fontSize !== undefined ? { fontSize } : {}) }} />;
}

export function ReferenceSidebar({save,location,npcs,onTalk,onIdentify,onMap}:{save:Save;location:typeof places[Place];npcs:ReturnType<typeof npcsAtLocation>;onTalk:(person:ReturnType<typeof npcsAtLocation>[number])=>void;onIdentify:(id:NpcId,field:"name"|"occupation",truth:string)=>void;onMap:()=>void}) {
  const compact=useMediaQuery("(max-width:1199px)");
  const details=<MuiStack spacing={1.5}>
    <Paper variant="outlined" sx={{p:2,borderColor:"rgba(201,166,107,.16)",backgroundColor:"rgba(19,27,22,.82)"}}>
      <Typography variant="overline" color="primary.main">CURRENT LOCATION</Typography>
      <MuiBox component="p" sx={{m:0,fontSize:"1rem",fontWeight:750,lineHeight:1.75}}>{location.name}</MuiBox>
      <Typography variant="caption" color="text.secondary">{location.region}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{mt:1}}>{location.description}</Typography>
      <Button size="small" disabled={!!save.combat} onClick={onMap} sx={{mt:1,px:0}}>Open map</Button>
    </Paper>
    <Paper variant="outlined" sx={{p:1.75}}>
      <MuiBox sx={{display:"flex",alignItems:"baseline",gap:1}}>
        <MuiBox component="h2" sx={{m:0,fontSize:"0.68rem",fontWeight:700,letterSpacing:"0.13em",lineHeight:1.5,color:"primary.main"}}>People here</MuiBox>
        <Typography variant="caption" color="text.secondary">{npcs.length}</Typography>
      </MuiBox>
      {npcs.length===0?<Typography variant="body2" color="text.secondary" sx={{mt:1}}>No known residents are nearby.</Typography>:<MuiStack spacing={1.25} sx={{mt:1}}>
        {npcs.map(person=><MuiBox key={person.id} data-testid={"nearby-npc-" + person.id}>
          <Typography variant="body2" fontWeight={700}>{getNpcDisplayIdentity(save,person).name}</Typography>
          <Typography variant="caption" color="text.secondary">{getNpcDisplayIdentity(save,person).role}</Typography>
          <MuiStack direction="row" spacing={1} sx={{flexWrap:"wrap",alignItems:"center"}}>
            <Button size="small" disabled={!!save.combat} onClick={()=>onTalk(person)} sx={{mt:.25,px:0,minHeight:44}}>Talk</Button>
            {!npcIdentityKnown(save,person.id,"name")&&<Button size="small" disabled={!!save.combat||save.flags.includes("npc-name-attempted:"+person.id+":"+save.day)} onClick={()=>onIdentify(person.id,"name",person.name)}>Learn name</Button>}
            {!npcIdentityKnown(save,person.id,"occupation")&&<Button size="small" disabled={!!save.combat||save.flags.includes("npc-occupation-attempted:"+person.id+":"+save.day)} onClick={()=>onIdentify(person.id,"occupation",person.role)}>Learn role</Button>}
          </MuiStack>
        </MuiBox>)}
      </MuiStack>}
    </Paper>
    <Paper variant="outlined" sx={{p:1.75}}>
      <Typography variant="overline" color="primary.main">QUICK SUPPLIES</Typography>
      <MuiStack spacing={.75} sx={{mt:1}}>
        <MuiStack direction="row" sx={{justifyContent:"space-between"}}><Typography variant="body2">Healing Pills</Typography><Typography variant="body2" fontWeight={700}>{save.inventory.healingPill}</Typography></MuiStack>
        <MuiStack direction="row" sx={{justifyContent:"space-between"}}><Typography variant="body2">Qi Pills</Typography><Typography variant="body2" fontWeight={700}>{save.inventory.qiPill}</Typography></MuiStack>
        <MuiStack direction="row" sx={{justifyContent:"space-between"}}><Typography variant="body2">Coins</Typography><Typography variant="body2" fontWeight={700}>{save.coins}</Typography></MuiStack>
      </MuiStack>
    </Paper>
  </MuiStack>;
  return <MuiBox component="aside" aria-label="Nearby world details" sx={{width:{lg:"clamp(240px, 22vw, 286px)"},position:{lg:"sticky"},top:92,alignSelf:"start",mt:{xs:2,lg:0}}}>
    {compact
      ? <MuiAccordion disableGutters sx={{border:1,borderColor:"divider","&:before":{display:"none"}}}>
          <MuiAccordionSummary expandIcon={<ExpandMoreRounded/>} sx={{ minHeight: 48, height: 48, minWidth: 48, width: "100%", boxSizing: "border-box", touchAction: "manipulation", "&.Mui-expanded": { minHeight: 48, height: 48 }, "& .MuiAccordionSummary-content": { my: 1.5 }, "& .MuiAccordionSummary-content.Mui-expanded": { my: 1.5 } }}><Typography variant="overline">Nearby details</Typography></MuiAccordionSummary>
          <MuiAccordionDetails sx={{pt:0}}>{details}</MuiAccordionDetails>
        </MuiAccordion>
      : details}
  </MuiBox>;
}
