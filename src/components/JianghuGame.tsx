"use client";
import {useEffect,useMemo,useRef,useState,type ComponentProps} from "react";
import dynamic from "next/dynamic";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useRouter } from "next/navigation";
import {AssignmentTurnedInRounded,AutoStoriesRounded,ExploreRounded,MapRounded,MenuBookRounded,LibraryBooksRounded,MenuRounded,PersonRounded,ExpandMoreRounded} from "@mui/icons-material";
import {Accordion as MuiAccordion,AccordionDetails as MuiAccordionDetails,AccordionSummary as MuiAccordionSummary,Alert,AppBar,Avatar,BottomNavigation,BottomNavigationAction,Box as MuiBox,Button,Chip,Container,Divider,Drawer,IconButton,List,ListItem,ListItemButton,ListItemIcon,ListItemText,LinearProgress,Paper,Stack as MuiStack,Toolbar,Typography as MuiTypography} from "@mui/material";
import DiceRoll, { type DiceRollResult } from "@/components/DiceRoll";
import {acceptQuest,action,attemptSkillCheck,begin,claimQuest,combatTurn,craftItem,decide,equipEquipment,equipmentCatalog,equipmentRepairCost,repairEquipment,manualCatalog,purchaseManual,learnManual,conditionCatalog,enemyCatalog,fresh,places,purchaseEquipment,questDefinitions,questReward,restore,SAVE_KEY,startCombat,stories,consumeMedicine,createCharacter,moveInCombat,selectCombatTarget,deriveStats,worldPhase,npcsAtLocation,gatherStockRemaining,npcIdentityKnown} from "@/jianghu/engine";
import type {Attribute,EquipmentId,Item,MartialPathId,OriginId,Place,QuestId,Save,ManualId,NpcId} from "@/jianghu/engine";
import AppVersion from "@/components/AppVersion";
import AccountMenu from "@/components/AccountMenu";
import CloudSaveButton from "@/components/CloudSaveButton";
import PixelBrandMark from "@/components/PixelBrandMark";
import CampaignPanel from "@/components/CampaignPanel";
import CharacterStudio, { CharacterPortrait } from "@/components/CharacterStudio";
import CharacterCreationWizard from "@/components/CharacterCreationWizard";
import JianghuArtwork from "@/components/JianghuArtwork";
import JianghuLoadingArtwork from "@/components/JianghuLoadingArtwork";
const JianghuMap = dynamic(() => import("@/components/JianghuMap"), { loading: () => <Paper variant="outlined" sx={{ minHeight: 240, p: 2 }}><Typography color="text.secondary">Loading the Jianghu map…</Typography></Paper> });
const DungeonMasterPanel = dynamic(() => import("@/components/DungeonMasterPanel"), { loading: () => <Paper variant="outlined" sx={{ minHeight: 240, p: 2 }}><Typography color="text.secondary">Loading the world…</Typography></Paper> });
const CampaignJournalPanel = dynamic(() => import("@/components/CampaignJournalPanel"), { loading: () => <Paper variant="outlined" sx={{ minHeight: 120, p: 2 }}><Typography color="text.secondary">Loading campaign journal…</Typography></Paper> });
const JianghuCodex = dynamic(() => import("@/components/JianghuCodex"), { loading: () => <Paper variant="outlined" sx={{ minHeight: 180, p: 2 }}><Typography color="text.secondary">Loading the codex…</Typography></Paper> });
import GamePageHeader from "@/components/GamePageHeader";
import { type PlayerClassId, type ProfessionId } from "@/jianghu/player-content";
import { resolveFreeActivity } from "@/jianghu/free-activities";
import { getFactionActionsForPlace, resolveFactionAction, type FactionActionId } from "@/jianghu/faction-governance";
import type { ConversationChoiceId } from "@/jianghu/milestone-systems";
import { catchUpLivingWorld, defeatLivingThreat, engageLivingThreat, recordLivingPlayerAction, releaseLivingThreat, returnMissingNpc, type LivingWorldState } from "@/jianghu/living-world";
import { useSound } from "@/components/SoundProvider";
const ChronicleView = dynamic(() => import("@/components/ChronicleView"), { loading: () => <Paper variant="outlined" sx={{ minHeight: 180, p: 2 }}><Typography color="text.secondary">Loading the chronicle…</Typography></Paper> });
import { CombatManeuverControls, CharacterProgressionPanel, FactionGovernancePanel, NpcConversation } from "@/components/MilestonePanels";

type View="world"|"map"|"stories"|"quests"|"chronicle"|"character"|"codex";
type ResponsiveValue = string | Record<string, string>;
function Box({textAlign,sx,...props}:ComponentProps<typeof MuiBox>&{textAlign?:string}) {
 return <MuiBox {...props} sx={{...(sx as object),...(textAlign?{textAlign}:{})}} />;
}
function Stack({justifyContent,alignItems,sx,...props}:ComponentProps<typeof MuiStack>&{justifyContent?:ResponsiveValue;alignItems?:ResponsiveValue}) {
 return <MuiStack {...props} sx={{...(sx as object),...(justifyContent?{justifyContent}:{}),...(alignItems?{alignItems}:{})}} />;
}
function Typography({fontWeight,letterSpacing,fontSize,sx,...props}:ComponentProps<typeof MuiTypography>&{fontWeight?:number;letterSpacing?:string;fontSize?:number}) {
 return <MuiTypography {...props} sx={{...(sx as object),...(fontWeight!==undefined?{fontWeight}:{}),...(letterSpacing?{letterSpacing}:{}),...(fontSize!==undefined?{fontSize}:{})}} />;
}

const SAVE_UPDATED_AT_KEY=`${SAVE_KEY}:updated-at`;
const hiddenNpcNames=new Set<NpcId>(["caravan-scout","grove-hermit","mu-qing","black-veil-envoy"]);
const hiddenNpcOccupations=new Set<NpcId>(["shen-yue","abbess-lian","black-veil-envoy"]);
const itemNames:Record<Item,string>={herb:"Healing herb",spiritGrass:"Spirit grass",ore:"Iron ore",wood:"Wood",healingPill:"Healing Pill",qiPill:"Qi Pill"};
const symbols:Record<Place,string>={village:"⌂",forest:"竹",valley:"草",sect:"山",shrine:"月",market:"市","river-town":"舟","mountain-pass":"峰","abandoned-mine":"矿","hidden-grove":"林"};

function StatusBar({save,location,derived}:{save:Save;location:typeof places[Place];derived:ReturnType<typeof deriveStats>}) {
 const bars=[{label:"Health",value:save.health,max:derived.maxHealth},{label:"Stamina",value:save.stamina,max:derived.maxStamina},{label:"Qi",value:save.qi,max:derived.maxQi}];
 const time=String(save.hour).padStart(2,"0")+":"+String(save.minute).padStart(2,"0");
 return <MuiBox component="section" aria-label="Character status" sx={{position:"sticky",top:0,zIndex:10,borderBottom:1,borderColor:"divider",bgcolor:"background.paper"}}>
  <Container maxWidth="lg" sx={{py:1.25}}>
   <MuiStack direction="row" sx={{flexWrap:"wrap",alignItems:"center",gap:2}}>
    <MuiStack direction="row" sx={{minWidth:145,alignItems:"baseline",gap:1}}>
     <Typography fontWeight={750}>{save.name}</Typography><Typography variant="caption" color="text.secondary">Lv {save.level}</Typography>
    </MuiStack>
    {save.combat&&<MuiBox sx={{display:"flex",alignItems:"center",gap:.75,minWidth:0,flex:{xs:"1 1 100%",sm:"0 1 auto"},px:1,py:.5,border:1,borderColor:"warning.main",borderRadius:1}}>
      <Chip size="small" color="warning" label="Combat"/>
      <MuiTypography variant="caption" sx={{minWidth:0,fontVariantNumeric:"tabular-nums"}}>{save.combat.enemy} · {save.combat.enemyHealth}/{save.combat.enemyMaxHealth} HP · Round {save.combat.round}</MuiTypography>
    </MuiBox>}
    {bars.map((bar)=><Box key={bar.label} sx={{width:{xs:"calc(33.33% - 12px)",sm:112},minWidth:76}}>
     <MuiStack direction="row" sx={{justifyContent:"space-between",gap:0.5}}>
      <Typography variant="caption" color="text.secondary">{bar.label}</Typography>
      <Typography variant="caption" sx={{fontVariantNumeric:"tabular-nums"}}>{bar.value}/{bar.max}</Typography>
     </MuiStack>
     <LinearProgress aria-label={bar.label} variant="determinate" value={Math.max(0,Math.min(100,bar.value/Math.max(1,bar.max)*100))} sx={{height:5,borderRadius:4,mt:.35}}/>
    </Box>)}
    <Box sx={{flex:1,minWidth:180,ml:{sm:"auto"},textAlign:{xs:"left",sm:"right"}}}>
     <Typography variant="caption" color="text.secondary">Day {save.day} · {time} · {location.name}</Typography>
    </Box>
   </MuiStack>
  </Container>
 </MuiBox>;
}

function MessageLog({save}:{save:Save}) {
 const scrollRef=useRef<HTMLDivElement>(null);
 const entries=save.journal.slice(-12);
 useEffect(()=>{const node=scrollRef.current;if(node)node.scrollTop=node.scrollHeight;},[entries.length,entries[entries.length-1]?.id]);
 return <Paper component="section" aria-label="Recent events" variant="outlined" sx={{mb:2.5,p:{xs:1.5,md:2},borderColor:"divider"}}>
  <MuiStack direction="row" sx={{justifyContent:"space-between",alignItems:"baseline",mb:1}}>
   <Typography variant="overline" color="text.secondary">Recent events</Typography>
   <Typography variant="caption" color="text.secondary">Last {entries.length} entries</Typography>
  </MuiStack>
  <MuiBox ref={scrollRef} role="log" aria-live="polite" aria-relevant="additions text" aria-atomic="false" sx={{maxHeight:190,overflowY:"auto",pr:1,overscrollBehavior:"contain"}}>
   {entries.length===0?<Typography variant="body2" color="text.secondary">Your journey&apos;s events will appear here.</Typography>:entries.map((entry,index)=>
    <MuiStack key={entry.id+"-"+index} direction="row" sx={{py:.5,alignItems:"baseline",gap:1.25}}>
     <Typography variant="caption" color="text.secondary" sx={{minWidth:46,flexShrink:0}}>Day {entry.day}</Typography>
     <Typography variant="body2" sx={{fontWeight:600,minWidth:0}}>{entry.title}</Typography>
     <Typography variant="body2" color="text.secondary" sx={{minWidth:0,flex:1}}>{entry.text}</Typography>
    </MuiStack>
   )}
  </MuiBox>
 </Paper>;
}


function applyLivingWorldState(save: Save, world: LivingWorldState, previous: LivingWorldState): Save {
  const known = new Set(previous.events.map((event) => event.id));
  const newEvents = world.events.filter((event) => !known.has(event.id));
  const titles: Record<string, string> = {
    "combat.idle-damage": "Combat · unattended strike",
    "threat.advanced": "World threat advanced",
    "settlement.attacked": "Settlement attacked",
    "npc.killed": "NPC death",
    "npc.missing": "NPC missing",
    "npc.returned": "NPC returned",
    "actor.injured": "NPC injured",
    "actor.fled": "Living entity fled",
    "quest.branch-changed": "Quest branch changed",
  };
  const chronicleEvents = newEvents.filter((event) => ["combat.idle-damage","settlement.attacked","npc.killed","npc.missing","npc.returned","actor.injured","actor.killed","quest.branch-changed","actor.fled"].includes(event.kind));
  const journal = chronicleEvents.map((event) => ({
    id: "living-world:" + event.id,
    day: Math.floor(event.minute / 1440) + 1,
    title: titles[event.kind] ?? "World event",
    text: event.summary,
  }));
  const flags = [...save.flags];
  const progress = { ...save.progress };
  if (world.npcStatus.lin === "dead" && !flags.includes("lin-rescued") && progress.herbalist) {
    progress.herbalist = "loss";
    flags.push("lin-died-before-rescue");
  }
  for (const event of newEvents) {
    if (event.kind === "npc.killed") flags.push("npc-dead:" + event.targetId);
    if (event.kind === "npc.missing") flags.push("npc-missing:" + event.targetId);
    if (event.kind === "settlement.attacked") flags.push("settlement-attacked:" + event.targetId);
    if (event.kind === "quest.branch-changed") flags.push("world-quest-branch:" + event.targetId + ":" + world.questBranches[event.targetId]);
  }
  return {
    ...save,
    progress,
    livingWorld: world,
    health: world.playerHealth,
    day: Math.floor(world.worldMinute / 1440) + 1,
    hour: Math.floor((world.worldMinute % 1440) / 60),
    minute: world.worldMinute % 60,
    flags: [...new Set(flags)],
    journal: [...save.journal, ...journal].slice(-200),
  };
}


function ReferenceSidebar({save,location,npcs,onTalk,onMap}:{save:Save;location:typeof places[Place];npcs:ReturnType<typeof npcsAtLocation>;onTalk:(person:ReturnType<typeof npcsAtLocation>[number])=>void;onMap:()=>void}) {
  const compact=useMediaQuery("(max-width:1199px)");
  const details=<MuiStack spacing={1.5}>
    <Paper variant="outlined" sx={{p:1.75}}>
      <Typography variant="overline" color="primary.main">CURRENT LOCATION</Typography>
      <MuiBox component="p" sx={{m:0,fontSize:"1rem",fontWeight:750,lineHeight:1.75}}>{location.name}</MuiBox>
      <Typography variant="caption" color="text.secondary">{location.region}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{mt:1}}>{location.description}</Typography>
      <Button size="small" disabled={!!save.combat} onClick={onMap} sx={{mt:1,px:0}}>Open map</Button>
    </Paper>
    <Paper variant="outlined" sx={{p:1.75}}>
      <MuiBox sx={{display:"flex",alignItems:"baseline",gap:1}}>
        <MuiBox component="h2" sx={{m:0,fontSize:"0.68rem",fontWeight:700,letterSpacing:"0.13em",lineHeight:1.5,color:"primary.main"}}>Nearby NPCs</MuiBox>
        <Typography variant="caption" color="text.secondary">{npcs.length}</Typography>
      </MuiBox>
      {npcs.length===0?<Typography variant="body2" color="text.secondary" sx={{mt:1}}>No known residents are nearby.</Typography>:<MuiStack spacing={1.25} sx={{mt:1}}>
        {npcs.map(person=><MuiBox key={person.id}>
          <Typography variant="body2" fontWeight={700}>{hiddenNpcNames.has(person.id)&&!npcIdentityKnown(save,person.id,"name")?"Unknown traveler":person.name}</Typography>
          <Typography variant="caption" color="text.secondary">{hiddenNpcOccupations.has(person.id)&&!npcIdentityKnown(save,person.id,"occupation")?"Occupation unknown":person.role}</Typography>
          <Button size="small" disabled={!!save.combat} onClick={()=>onTalk(person)} sx={{display:"block",mt:.25,px:0,minHeight:44}}>Talk</Button>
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
  return <MuiBox component="aside" aria-label="Nearby world details" sx={{width:{lg:"clamp(220px, 22vw, 260px)"},position:{lg:"sticky"},top:88,alignSelf:"start",mt:{xs:2,lg:0}}}>
    {compact
      ? <MuiAccordion disableGutters sx={{border:1,borderColor:"divider","&:before":{display:"none"}}}>
          <MuiAccordionSummary expandIcon={<ExpandMoreRounded/>}><Typography variant="overline">Nearby details</Typography></MuiAccordionSummary>
          <MuiAccordionDetails sx={{pt:0}}>{details}</MuiAccordionDetails>
        </MuiAccordion>
      : details}
  </MuiBox>;
}
function readWallClockMs(): number { return Date.now(); }

function QuestBoard({save,onAccept,onClaim,disabled}:{save:Save;onAccept:(id:QuestId)=>void;onClaim:(id:QuestId)=>void;disabled:boolean}) {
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

function WorldAftermathPanel({save,onMap,onStories}:{save:Save;onMap:()=>void;onStories:()=>void}) {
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


export default function JianghuGame({authEnabled=false}:{authEnabled?:boolean}){const router=useRouter();const isMobile=useMediaQuery("(max-width:899px)");const {play,setAmbience}=useSound();const [save,setSave]=useState<Save>(()=>fresh()),[diceResult,setDiceResult]=useState<DiceRollResult|null>(null),[dialoguePanel,setDialoguePanel]=useState<{npcId:NpcId;npc:string;role:string;initialChoiceId?:ConversationChoiceId}|null>(null),[campaignActive,setCampaignActive]=useState(false),[ready,setReady]=useState(false),[creating,setCreating]=useState(false),[recovering,setRecovering]=useState(false),[corruptRaw,setCorruptRaw]=useState(""),[browserBackup,setBrowserBackup]=useState<Save|null>(null),[databaseUnavailable,setDatabaseUnavailable]=useState(false),[view,setView]=useState<View>("world"),[notice,setNotice]=useState("Your journey begins in Willowbank Village."),[draftName,setDraftName]=useState(""),[draftOrigin,setDraftOrigin]=useState<OriginId>("wandering-orphan"),[draftPath,setDraftPath]=useState<MartialPathId>("balanced-sword"),[draftClass,setDraftClass]=useState<PlayerClassId>("sword-disciple"),[draftProfession,setDraftProfession]=useState<ProfessionId>("herbalist"),[draftSect,setDraftSect]=useState("none"),[draftFaction,setDraftFaction]=useState("independent"),[draftAttributes,setDraftAttributes]=useState<Record<Attribute,number>>({strength:1,agility:1,constitution:1,perception:1,spirit:1,charisma:1});const importInput=useRef<HTMLInputElement>(null),recoveryInput=useRef<HTMLInputElement>(null),saveQueue=useRef<Promise<void>>(Promise.resolve());const [mobileNavOpen,setMobileNavOpen]=useState(false);
useEffect(()=>{let active=true;const load=async()=>{let databaseSave:Save|null=null,databaseUpdatedAt=0,databaseRecoveredFromBackup=false,databaseRecoveryMessage="",databaseCorruptRaw="",databaseUnavailable=false;try{const response=await fetch("/api/save",{cache:"no-store"});if(response.ok){const payload=await response.json() as {save:Save|null;updatedAt?:number;recoveredFromBackup?:boolean;recovery?:{status:string;restoredSnapshotId:string;skippedSnapshots:Array<{reason:string}>}|null};databaseSave=payload.save;databaseUpdatedAt=payload.updatedAt??0;databaseRecoveredFromBackup=payload.recoveredFromBackup===true;if(payload.recovery?.status==="recovered")databaseRecoveryMessage=`Recovered snapshot ${payload.recovery.restoredSnapshotId} after skipping ${payload.recovery.skippedSnapshots.length} invalid snapshot(s): ${[...new Set(payload.recovery.skippedSnapshots.map(item=>item.reason))].join(", ")}.`;}else if(response.status===409){const payload=await response.json() as {rawSnapshots?:unknown};databaseCorruptRaw=JSON.stringify(payload.rawSnapshots??[],null,2);}else if(response.status===503){databaseUnavailable=true;}}catch{databaseUnavailable=true;}if(!active)return;const raw=localStorage.getItem(SAVE_KEY),localSave=raw===null?null:restore(raw),localUpdatedAt=Number(localStorage.getItem(SAVE_UPDATED_AT_KEY))||0;if(databaseUnavailable){if(localSave)setBrowserBackup(localSave);setDatabaseUnavailable(true);setRecovering(true);setNotice("The local database could not be read. No save was reset or overwritten. Retry the connection or continue from a valid browser backup.");setReady(true);return;}if(databaseCorruptRaw){setCorruptRaw(JSON.stringify({databaseSnapshots:JSON.parse(databaseCorruptRaw),browserBackup:raw},null,2));if(localSave)setBrowserBackup(localSave);setRecovering(true);setReady(true);return;}const localProgressIsNewer=!!localSave&&!!databaseSave&&localUpdatedAt===0&&(localSave.day>databaseSave.day||(localSave.day===databaseSave.day&&localSave.journal.length>databaseSave.journal.length));const resumeWorld=(candidate:Save)=>{const now=Date.now();const baseline=candidate.livingWorld.lastRealTimeMs>0?candidate.livingWorld:(()=>{const minute=(candidate.day-1)*1440+candidate.hour*60+candidate.minute;return {...candidate.livingWorld,lastRealTimeMs:now,worldMinute:minute,threats:Object.fromEntries(Object.entries(candidate.livingWorld.threats).map(([id,threat])=>[id,{...threat,nextAdvanceMinute:minute+180}]))};})();const advanced=catchUpLivingWorld(baseline,now,{}, {flags:candidate.flags});return applyLivingWorldState(candidate,advanced,candidate.livingWorld);};if(localSave&&(!databaseSave||localUpdatedAt>databaseUpdatedAt||localProgressIsNewer)){setSave(resumeWorld(localSave));}else if(databaseSave){setSave(resumeWorld(databaseSave));if(databaseRecoveredFromBackup)setNotice(databaseRecoveryMessage||"The latest save snapshot was damaged. Restored the previous valid snapshot.");}else if(raw!==null){setCorruptRaw(raw);setRecovering(true);}else setCreating(true);setReady(true);};void load();return()=>{active=false;};},[]);
useEffect(()=>{if(!ready||creating||recovering)return;const payload=JSON.stringify(save);try{localStorage.setItem(SAVE_KEY,payload);localStorage.setItem(SAVE_UPDATED_AT_KEY,String(Date.now()));}catch{/* SQLite persistence will still be attempted below. */}const timer=window.setTimeout(()=>{saveQueue.current=saveQueue.current.catch(()=>undefined).then(async()=>{const response=await fetch("/api/save",{method:"PUT",headers:{"Content-Type":"application/json"},body:payload});if(!response.ok)setNotice("Local database unavailable. Your browser backup is still current.");}).catch(()=>setNotice("Local database unavailable. Your browser backup is still current."));},500);return()=>window.clearTimeout(timer);},[ready,creating,recovering,save]);

useEffect(()=>{
  if(!ready||creating||recovering)return;
  const tick=()=>setSave(current=>{
    const now=Date.now();
    let world=current.livingWorld;
    if(world.lastRealTimeMs===0){
      const minute=(current.day-1)*1440+current.hour*60+current.minute;
      world={...world,lastRealTimeMs:now,worldMinute:minute,elapsedRemainderMs:0,playerHealth:current.health,threats:Object.fromEntries(Object.entries(world.threats).map(([id,threat])=>[id,{...threat,nextAdvanceMinute:minute+180}]))};
    }
    if(current.combat&&!world.combat?.active){
      const enemy=current.combat.enemies?.find(item=>item.id===current.combat?.targetId&&item.health>0)??current.combat.enemies?.find(item=>item.health>0);
      world={...world,combat:{active:true,enemyId:enemy?.id??current.combat.enemy,enemyName:enemy?.name??current.combat.enemy,enemyDamage:Math.max(1,Math.floor((enemy?.attack??current.combat.enemyAttack)/2)),lastPlayerActionAtMs:world.lastRealTimeMs,nextIdleDamageAtMs:world.lastRealTimeMs+600000}};
    }else if(!current.combat&&world.combat)world={...world,combat:null};
    world={...world,playerHealth:current.health};
    const advanced=catchUpLivingWorld(world,now,{}, {flags:current.flags});
    if(JSON.stringify(advanced)===JSON.stringify(current.livingWorld))return current;
    return applyLivingWorldState(current,advanced,current.livingWorld);
  });
  tick();
  const interval=window.setInterval(tick,60000);
  window.addEventListener("focus",tick);
  document.addEventListener("visibilitychange",tick);
  return()=>{window.clearInterval(interval);window.removeEventListener("focus",tick);document.removeEventListener("visibilitychange",tick);};
},[ready,creating,recovering]);
const ambientScene=save.combat?"combat":save.place==="forest"||save.place==="hidden-grove"?"forest":"village";
useEffect(()=>{setAmbience(ambientScene);},[ambientScene,setAmbience]);
const derived=useMemo(()=>deriveStats(save),[save]),loc=places[save.place],presentNpcs=npcsAtLocation(save),lastWorldEvent=save.worldEvents[save.worldEvents.length-1],active=stories.filter(s=>Boolean(save.progress[s.id])&&!(s.id==="herbalist"&&save.livingWorld.questBranches["herbalist"]==="willowbank-attacked")),available=stories.filter(s=>!save.completed.includes(s.id)&&!save.progress[s.id]&&(s.id!=="herbalist"||save.livingWorld.questBranches["herbalist"]!=="willowbank-attacked")&&(s.id!=="willowbank-aftermath"||save.flags.includes("world-quest-branch:herbalist:willowbank-attacked")));
const questKeys=Object.keys(questDefinitions) as QuestId[];
const activeQuestId=questKeys.find(id=>save.quests[id].accepted&&!save.quests[id].claimed);
const availableQuestId=!activeQuestId&&(save.place==="village"||save.place==="market")?questKeys.find(id=>!save.quests[id].accepted&&!save.quests[id].claimed&&(!questDefinitions[id].prerequisite||save.quests[questDefinitions[id].prerequisite!].claimed)):undefined;
const trackedQuestId=activeQuestId??availableQuestId;
const trackedQuestState=trackedQuestId?save.quests[trackedQuestId]:null;
const trackedQuestDefinition=trackedQuestId?questDefinitions[trackedQuestId]:null;
const run=(r:{save:Save;message:string})=>{if(campaignActive){setNotice("Shared campaign is active. Use the Party panel to submit server-validated actions.");return;}if(r.save.place!==save.place){setDialoguePanel(null);play("arrive");}if(r.save.completed.length>save.completed.length)play("quest_done");const now=readWallClockMs();let world=catchUpLivingWorld(save.livingWorld,now,{}, {flags:r.save.flags});const idleDamage=Math.max(0,save.health-world.playerHealth);world.playerHealth=Math.max(0,r.save.health-idleDamage);const targetMinute=(r.save.day-1)*1440+r.save.hour*60+r.save.minute;
  const missingMinutes=Math.max(0,targetMinute-world.worldMinute);
  if(missingMinutes>0){
    const simulated={...world,lastRealTimeMs:now,combat:null};
    const syntheticMs=Math.ceil(missingMinutes*60000/3);
    world=catchUpLivingWorld(simulated,now+syntheticMs,{}, {flags:r.save.flags});
    world.lastRealTimeMs=now;
  }
  const previousBossCombat=save.combat?.enemy==="Iron-Tusk Boar King";
  const bossActor=world.actors["iron-tusk-boar-king"];
  if(r.save.combat?.enemy==="Iron-Tusk Boar King"&&bossActor?.status==="alive"){
    bossActor.health=Math.min(bossActor.health,r.save.combat.enemyHealth);
    world=engageLivingThreat(world,"iron-tusk-boar-king");
  }
  if(previousBossCombat&&!r.save.combat){
    if(r.save.flags.includes("boar-king-defeated"))world=defeatLivingThreat(world,"iron-tusk-boar-king",now);
    else{
      if(bossActor?.status==="alive")bossActor.health=Math.min(bossActor.health,save.combat!.enemyHealth);
      world=releaseLivingThreat(world,"iron-tusk-boar-king");
    }
  }if(!save.flags.includes("mei-returned")&&r.save.flags.includes("mei-returned"))world=returnMissingNpc(world,"herbalist","Mei Qinglan","disciple-training","mentor-returned",now);if(r.save.combat){const enemy=r.save.combat.enemies?.find(item=>item.id===r.save.combat?.targetId&&item.health>0)??r.save.combat.enemies?.find(item=>item.health>0);if(!world.combat?.active)world={...world,combat:{active:true,enemyId:enemy?.id??r.save.combat.enemy,enemyName:enemy?.name??r.save.combat.enemy,enemyDamage:Math.max(1,Math.floor((enemy?.attack??r.save.combat.enemyAttack)/2)),lastPlayerActionAtMs:now,nextIdleDamageAtMs:now+600000}};world=recordLivingPlayerAction(world,now);}else world={...world,combat:null};world.playerDead=world.playerHealth<=0&&!!r.save.combat;setSave(applyLivingWorldState(r.save,world,save.livingWorld));setNotice(r.message);};
const runFactionAction=(id:FactionActionId)=>{
  const result=resolveFactionAction(save,id);
  if(!result.ok){setNotice(result.message);return;}
  run(result);
  if(result.roll)setDiceResult({roll:result.roll.roll,dice:result.roll.dice,mode:result.roll.mode,label:`${id.toUpperCase()} · CHECK`,modifier:result.roll.modifier,total:result.roll.total,difficulty:result.roll.difficulty,success:result.roll.success,sequence:(diceResult?.sequence??0)+1});
};
const openNpcDialogue=(person:typeof presentNpcs[number],initialChoiceId?:ConversationChoiceId)=>{
  setDialoguePanel({
    npcId:person.id,
    npc:hiddenNpcNames.has(person.id)&&!npcIdentityKnown(save,person.id,"name")?"Unknown traveler":person.name,
    role:hiddenNpcOccupations.has(person.id)&&!npcIdentityKnown(save,person.id,"occupation")?"Occupation unknown":person.role,
    initialChoiceId,
  });
};
const identifyNpc=(id:NpcId,field:"name"|"occupation",truth:string)=>{
  const skill=field==="name"?"persuasion":"insight";
  const dc=field==="name"?12:15;
  const attemptedFlag=`npc-${field}-attempted:${id}:${save.day}`;
  if(save.flags.includes(attemptedFlag)){setNotice("You have already tried to learn this today. Build more trust and try another day.");return;}
  const result=attemptSkillCheck(save,skill,dc);
  const knownFlag=`npc-${field}-known:${id}`;
  const nextFlags=[...result.save.flags,attemptedFlag,...(result.success?[knownFlag]:[])];
  const nextSave={...result.save,flags:[...new Set(nextFlags)]};
  run({...result,save:nextSave,message:result.success?`You discover ${truth}.`:result.message});
  setDiceResult({roll:result.roll,dice:result.dice.map(die=>die.value),mode:result.mode,label:`${skill.toUpperCase()} · ${field.toUpperCase()}`,modifier:result.modifier,total:result.total,difficulty:result.difficulty,success:result.success,sequence:(diceResult?.sequence??0)+1});
};
const beginEncounter=(enemy:string|string[])=>{
  const result=startCombat(save,enemy);
  run(result);
  const enemyLabel=Array.isArray(enemy)?enemy.join(" / "):enemy;
  if("openingAttacks" in result&&result.openingAttacks?.length){
    const opening=result.openingAttacks[result.openingAttacks.length-1];
    setDiceResult({roll:opening.roll,dice:opening.dice,mode:opening.mode,label:opening.critical?"CRITICAL OPENING STRIKE":opening.enemyName.toUpperCase()+" · INITIATIVE ATTACK",modifier:opening.modifier,total:opening.total,difficulty:opening.difficulty,success:opening.success,damage:opening.damage,damageDice:opening.damageDice,sequence:(diceResult?.sequence??0)+1});
  }else if("openingAttack" in result&&result.openingAttack){
    setDiceResult({roll:result.openingAttack.roll,dice:result.openingAttack.dice,mode:result.openingAttack.mode,label:result.openingAttack.critical?"CRITICAL OPENING STRIKE":enemyLabel.toUpperCase()+" · INITIATIVE ATTACK",modifier:result.openingAttack.modifier,total:result.openingAttack.total,difficulty:result.openingAttack.difficulty,success:result.openingAttack.success,damage:result.openingAttack.damage,damageDice:result.openingAttack.damageDice,sequence:(diceResult?.sequence??0)+1});
  }
};
const runCombatDefense=(move:"guard"|"dodge"|"use-healing-pill"|"use-qi-pill")=>{
  const result=combatTurn(save,move);
  run(result);
  if("enemyAttack" in result&&result.enemyAttack){
    setDiceResult({roll:result.enemyAttack.roll,dice:result.enemyAttack.dice,mode:result.enemyAttack.mode,label:result.enemyAttack.critical?"CRITICAL ENEMY ATTACK":`${save.combat?.enemy??"ENEMY"} ATTACK`,modifier:result.enemyAttack.modifier,total:result.enemyAttack.total,difficulty:result.enemyAttack.difficulty,success:result.enemyAttack.success,damage:result.enemyAttack.damage,damageDice:result.enemyAttack.damageDice,sequence:(diceResult?.sequence??0)+1});
  }
};
const moveCombat=(direction:"toward"|"away")=>{
  const result=moveInCombat(save,5,direction);
  run(result);
  if(result.opportunityAttack){
    const attack=result.opportunityAttack;
    setDiceResult({roll:attack.roll,dice:attack.dice,mode:attack.mode,label:attack.critical?"CRITICAL OPPORTUNITY ATTACK":"OPPORTUNITY ATTACK",modifier:attack.modifier,total:attack.total,difficulty:attack.difficulty,success:attack.success,damage:attack.damage,damageDice:attack.damageDice,sequence:(diceResult?.sequence??0)+1});
  }
};
const chooseStory=(storyId:string,choiceId:string)=>{
  const result=decide(save,storyId,choiceId);
  run(result);
  if(result.roll!==undefined&&result.dice&&result.modifier!==undefined&&result.total!==undefined&&result.difficulty!==undefined&&result.success!==undefined){
    setDiceResult({
      roll:result.roll,
      dice:result.dice.map(die=>die.value),
      mode:result.mode??"normal",
      label:(result.skill??"skill").replaceAll("-"," ").toUpperCase(),
      modifier:result.modifier,
      total:result.total,
      difficulty:result.difficulty,
      success:result.success,
      sequence:(diceResult?.sequence??0)+1,
    });
  }
};
const reset=()=>{if(confirm("Erase this local journey and create a new character?")){localStorage.removeItem(SAVE_KEY);localStorage.removeItem(SAVE_UPDATED_AT_KEY);void fetch("/api/save",{method:"DELETE"}).catch(()=>undefined);setDraftName("");setDraftOrigin("wandering-orphan");setDraftPath("balanced-sword");setDraftClass("sword-disciple");setDraftProfession("herbalist");setDraftSect("none");setDraftFaction("independent");setDraftAttributes({strength:1,agility:1,constitution:1,perception:1,spirit:1,charisma:1});setCreating(true);setRecovering(false);setCorruptRaw("");setCampaignActive(false);setView("world");setNotice("Create your new character.");}};
if(!ready)return <Box role="status" aria-live="polite" aria-label="Restoring your journey" sx={{minHeight:"100dvh",display:"grid",placeItems:"center",p:3,background:"radial-gradient(ellipse at 50% 20%, rgba(74,105,94,.16), transparent 58%)"}}><Container maxWidth="md"><Paper variant="outlined" sx={{p:{xs:2,sm:3},display:"flex",flexDirection:"column",alignItems:"center",gap:2,backgroundColor:"rgba(18,25,22,.94)",borderColor:"rgba(210,195,158,.18)"}}><Typography variant="overline" color="primary.main" sx={{letterSpacing:".2em"}}>JIANGHU · A LIVING WORLD</Typography><JianghuLoadingArtwork/><Typography variant="h5" sx={{mt:.5,textAlign:"center"}}>Restoring your journey…</Typography><Typography variant="body2" color="text.secondary" sx={{textAlign:"center"}}>The rivers flow. The world waits where you left it.</Typography><LinearProgress aria-label="Restoring saved journey" sx={{width:"min(100%, 320px)",height:3,borderRadius:3}}/></Paper></Container></Box>;
if(recovering){return <Box sx={{minHeight:"100dvh",py:{xs:3,md:7},backgroundColor:"background.default"}}><Container maxWidth="md"><Paper variant="outlined" sx={{p:{xs:2.5,md:4}}}><Typography variant="overline" color="error.main" letterSpacing=".16em">SAVE RECOVERY</Typography><Typography variant="h3" sx={{mt:1,fontSize:{xs:30,md:40}}}>{databaseUnavailable?"Local database unavailable":"Your local save could not be read"}</Typography><Typography color="text.secondary" sx={{mt:1,lineHeight:1.8}}>{databaseUnavailable?"The database could not be read. Atom has not reset or overwritten your character. Retry the connection or continue from a valid browser backup.":"The saved data is invalid or uses an unsupported version. Your original data has been preserved and will not be overwritten. Export a copy before resetting, or import a valid backup."}</Typography><Alert severity="warning" variant="outlined" sx={{mt:2}}>Do not clear browser storage until you have exported any data you may need.</Alert><Stack spacing={1.5} sx={{mt:3}}>{corruptRaw!==""&&<Button variant="contained" onClick={()=>{const blob=new Blob([corruptRaw],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="jianghu-corrupt-save-backup.json";link.click();URL.revokeObjectURL(url);}}>Download raw save backup</Button>}{databaseUnavailable&&<Button variant="outlined" onClick={async()=>{try{const response=await fetch("/api/save",{cache:"no-store"});if(!response.ok){setNotice("The local database is still unavailable. Your data has not been changed.");return;}const payload=await response.json() as {save:Save|null};setDatabaseUnavailable(false);setRecovering(false);if(payload.save){setSave(payload.save);setNotice("Database connection restored. Your saved journey has been loaded.");}else if(browserBackup){setSave(browserBackup);setNotice("No SQLite save was found. Continuing from the valid browser backup.");}else setCreating(true);}catch{setNotice("The local database is still unavailable. Your data has not been changed.");}}}>Retry database connection</Button>}<Button variant="outlined" onClick={()=>recoveryInput.current?.click()}>Import a valid backup</Button>{browserBackup&&<Button variant="contained" onClick={()=>{setSave(browserBackup);setRecovering(false);setDatabaseUnavailable(false);setNotice("Restored the valid browser backup. The damaged SQLite snapshot bundle remains available for export.");}}>Restore valid browser backup</Button>}<input ref={recoveryInput} hidden type="file" accept="application/json,.json" onChange={async event=>{const file=event.target.files?.[0];if(file){const restored=restore(await file.text());if(restored){setSave(restored);setRecovering(false);setDatabaseUnavailable(false);setCorruptRaw("");setNotice("Backup restored successfully.");}else setNotice("The selected file is not a valid supported save.");}event.target.value="";}}/>{!databaseUnavailable&&<Button color="inherit" variant="outlined" onClick={()=>{if(confirm("Discard the unreadable local save and create a new character?")){localStorage.removeItem(SAVE_KEY);localStorage.removeItem(SAVE_UPDATED_AT_KEY);void fetch("/api/save",{method:"DELETE"}).catch(()=>undefined);setCorruptRaw("");setRecovering(false);setDraftName("");setDraftOrigin("wandering-orphan");setDraftPath("balanced-sword");setDraftAttributes({strength:1,agility:1,constitution:1,perception:1,spirit:1,charisma:1});setCreating(true);}}}>Discard unreadable save and create new character</Button>}</Stack><Alert severity="info" variant="outlined" sx={{mt:2}}>{notice}</Alert></Paper></Container></Box>}if(save.flags.includes("character-permanently-dead")&&!creating){return <Box sx={{minHeight:"100dvh",py:{xs:3,md:7},backgroundColor:"background.default"}}><Container maxWidth="md"><Paper variant="outlined" sx={{p:{xs:2.5,md:4}}}><Typography variant="overline" color="error.main" letterSpacing=".16em">CHRONICLE · FINAL ENTRY</Typography><Typography variant="h3" sx={{mt:1,fontSize:{xs:30,md:40}}}>This journey has ended.</Typography><Typography color="text.secondary" sx={{mt:1,lineHeight:1.8}}>Three failed death saving throws ended {save.name}’s journey permanently. This character can no longer take actions. Export the memorial save before beginning another journey.</Typography><Alert severity="error" variant="outlined" sx={{mt:2}}>Character permanently deceased · {save.name}</Alert><Stack direction={{xs:"column",sm:"row"}} spacing={1.5} sx={{mt:3}}><Button variant="outlined" onClick={()=>{const blob=new Blob([JSON.stringify(save,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="jianghu-memorial-save.json";link.click();URL.revokeObjectURL(url);}}>Export memorial save</Button><Button variant="contained" onClick={reset}>Begin a new journey</Button></Stack></Paper></Container></Box>}if(creating){return <CharacterCreationWizard
draftName={draftName} setDraftName={setDraftName}
draftOrigin={draftOrigin} setDraftOrigin={setDraftOrigin}
draftPath={draftPath} setDraftPath={setDraftPath}
draftClass={draftClass} setDraftClass={setDraftClass}
draftProfession={draftProfession} setDraftProfession={setDraftProfession}
draftSect={draftSect} setDraftSect={setDraftSect}
draftFaction={draftFaction} setDraftFaction={setDraftFaction}
draftAttributes={draftAttributes} setDraftAttributes={setDraftAttributes}
onCreate={()=>{const result=createCharacter({name:draftName,origin:draftOrigin,martialPath:draftPath,attributes:draftAttributes,classId:draftClass,professionIds:[draftProfession],sectId:draftSect==="none"?null:draftSect,factionId:draftFaction});if(result.ok){setSave(result.save);setCreating(false);setNotice(result.message);}else setNotice(result.message);}}
/>}
return <Box sx={{minHeight:"100dvh",backgroundColor:"background.default",overflowX:"clip"}}>
<AppBar position="static" elevation={0} color="transparent" sx={{borderBottom:1,borderColor:"divider",bgcolor:"background.paper"}}><Toolbar sx={{maxWidth:1440,width:"100%",mx:"auto",px:{xs:2,md:3},gap:1,flexWrap:{xs:"wrap",sm:"nowrap"},py:{xs:1,sm:0},minHeight:{xs:"auto",sm:64}}}><IconButton color="inherit" edge="start" aria-label="Open navigation" onClick={()=>setMobileNavOpen(true)} sx={{mr:1,width:44,height:44,display:{xs:"inline-flex",md:"none"}}}><MenuRounded aria-hidden="true" fontSize="small" /></IconButton><Avatar variant="rounded" sx={{mr:1.5,bgcolor:"rgba(197,211,173,.14)",color:"primary.main"}}><PixelBrandMark size={40}/></Avatar><Box><Typography fontWeight={800} letterSpacing=".17em" fontSize={14}>JIANGHU</Typography><Typography variant="caption" color="text.secondary">A LIVING MARTIAL WORLD</Typography></Box><Box sx={{flex:1,display:{xs:"none",sm:"block"}}}/><Button color="inherit" size="small" onClick={()=>router.push("/settings/ai-brain")} sx={{mr:1}}>AI Brain</Button><AccountMenu enabled={authEnabled}/></Toolbar></AppBar>
<MuiBox sx={{display:"flex",flexDirection:"row",flex:1,minHeight:"calc(100dvh - 64px)"}}><Drawer variant={isMobile?"temporary":"permanent"} open={!isMobile||mobileNavOpen} onClose={()=>setMobileNavOpen(false)} ModalProps={{keepMounted:true}} sx={{width:248,flexShrink:0,display:{xs:"block",md:"block"},"& .MuiDrawer-paper":{width:248,boxSizing:"border-box",position:isMobile?"fixed":"sticky",top:isMobile?0:64,height:isMobile?"100dvh":"calc(100dvh - 64px)",borderRight:1,borderColor:"divider",backgroundColor:"background.paper",backgroundImage:"none",overflowY:"auto"}}}><MuiBox sx={{px:2,py:2.25}}><MuiTypography variant="overline" color="text.secondary">ADVENTURE</MuiTypography><List disablePadding sx={{mt:1}}>{([{id:"world",label:"World",icon:ExploreRounded,tone:"#d6a45d"},{id:"map",label:"World map",icon:MapRounded,tone:"#83a9bd"},{id:"stories",label:"Stories",icon:MenuBookRounded,tone:"#c99a72"},{id:"quests",label:"Quest journal",icon:AssignmentTurnedInRounded,tone:"#c77d68"},{id:"chronicle",label:"Chronicle",icon:AutoStoriesRounded,tone:"#a99acb"},{id:"codex",label:"Jianghu Codex",icon:LibraryBooksRounded,tone:"#7fa89b"}] as const).map(item=><ListItem key={item.id} disablePadding><ListItemButton selected={view===item.id} onClick={()=>{setView(item.id);setMobileNavOpen(false);}} disabled={!!save.combat&&item.id!=="world"} sx={{borderRadius:1.5,minHeight:48,mb:.35,px:1.25,border:"1px solid transparent",borderLeft:"3px solid",borderLeftColor:view===item.id?"primary.main":"transparent",backgroundColor:view===item.id?"rgba(196,160,106,.10)":"transparent","&.Mui-selected":{color:"primary.light"},"&.Mui-selected:hover":{backgroundColor:"rgba(196,160,106,.16)"},"&:hover":{backgroundColor:"rgba(255,255,255,.035)"}}}><ListItemIcon sx={{minWidth:44}}><Avatar variant="rounded" sx={{width:34,height:34,borderRadius:1.5,fontSize:18,bgcolor:"rgba(196,160,106,.10)",border:"1px solid",borderColor:"rgba(196,160,106,.24)",color:"primary.light"}}><item.icon aria-hidden="true" sx={{fontSize:19}} /></Avatar></ListItemIcon><ListItemText primary={<MuiTypography component="span" sx={{ fontSize: 14, fontWeight: view === item.id ? 750 : 550 }}>{item.label}</MuiTypography>}/></ListItemButton></ListItem>)}</List><Divider sx={{my:2}}/><MuiTypography variant="overline" color="text.secondary">CHARACTER</MuiTypography><List disablePadding sx={{mt:1}}><ListItem disablePadding><ListItemButton selected={view==="character"} onClick={()=>{setView("character");setMobileNavOpen(false);}} disabled={!!save.combat} sx={{borderRadius:1.5,minHeight:44,mb:.5,px:1.5,"&.Mui-selected":{backgroundColor:"rgba(215,155,75,.14)",color:"primary.light"},"&.Mui-selected:hover":{backgroundColor:"rgba(215,155,75,.2)"}}}><ListItemIcon sx={{minWidth:44}}><Avatar variant="rounded" sx={{width:34,height:34,borderRadius:1.5,fontSize:18,bgcolor:"rgba(169,154,205,.13)",border:"1px solid rgba(169,154,205,.38)"}}><PersonRounded aria-hidden="true" sx={{fontSize:19}} /></Avatar></ListItemIcon><ListItemText primary={<MuiTypography component="span" sx={{ fontSize: 14, fontWeight: view === "character" ? 700 : 550 }}>Character</MuiTypography>}/></ListItemButton></ListItem></List><Divider sx={{my:2}}/><MuiTypography variant="overline" color="text.secondary">CURRENT CHARACTER</MuiTypography><MuiBox sx={{display:"flex",alignItems:"center",gap:1.25,mt:1,p:1.25,border:1,borderColor:"divider",borderRadius:1.5,backgroundColor:"rgba(151,173,193,.04)"}}><CharacterPortrait save={save} size={42}/><MuiBox sx={{minWidth:0}}><MuiTypography variant="body2" sx={{ fontWeight: 700 }} noWrap>{save.name}</MuiTypography><MuiTypography variant="caption" color="text.secondary" noWrap>{save.realm} · Level {save.level}</MuiTypography></MuiBox></MuiBox><Divider sx={{my:2}}/><MuiAccordion disableGutters elevation={0} sx={{backgroundColor:"transparent",border:"1px solid",borderColor:"divider",borderRadius:"10px !important","&:before":{display:"none"},"&.Mui-expanded":{m:0}}}><MuiAccordionSummary id="atom-tools-header" aria-controls="atom-tools-content" expandIcon={<ExpandMoreRounded/>} sx={{px:1.25,minHeight:44,"& .MuiAccordionSummary-content":{my:1}}}><MuiTypography variant="overline" color="text.secondary">Tools & account</MuiTypography></MuiAccordionSummary><MuiAccordionDetails id="atom-tools-content" sx={{px:1.25,pt:0}}><MuiStack spacing={1.25}><CloudSaveButton enabled={authEnabled&&!campaignActive} save={save}/><CampaignPanel enabled={authEnabled} save={save} onSaveChange={setSave} onActiveChange={setCampaignActive}/><AppVersion/><Divider sx={{my:.5}}/><MuiTypography variant="overline" color="text.secondary">Local save</MuiTypography><MuiTypography variant="caption" color="text.secondary">Saved on this PC · Browser backup available</MuiTypography><MuiStack direction="row" spacing={1}><Button fullWidth size="small" variant="outlined" onClick={()=>{const blob=new Blob([JSON.stringify(save,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="jianghu-save.json";link.click();URL.revokeObjectURL(url);}}>Export save</Button><Button fullWidth size="small" variant="outlined" onClick={()=>importInput.current?.click()}>Import save</Button><input ref={importInput} hidden type="file" accept="application/json,.json" onChange={async event=>{const file=event.target.files?.[0];if(file){const restored=restore(await file.text());if(restored){setSave(restored);setNotice("Save imported successfully.");}else setNotice("That save file is invalid or unsupported.");}event.target.value="";}}/></MuiStack><Button fullWidth color="inherit" variant="outlined" size="small" onClick={reset}>Reset local journey</Button></MuiStack></MuiAccordionDetails></MuiAccordion></MuiBox></Drawer><MuiBox sx={{minWidth:0,flex:1,display:"flex",flexDirection:"column"}}><StatusBar save={save} location={loc} derived={derived}/><Container className="atom-streaming-shell" maxWidth="xl" sx={{pt:{xs:2,md:3.5},pb:2,minWidth:0,flex:1,width:"100%"}}><MuiBox sx={{display:"grid",gridTemplateColumns:{lg:"minmax(0,1fr) clamp(220px, 22vw, 260px)"},gap:3,alignItems:"start"}}><MuiBox sx={{minWidth:0}}><Box sx={{maxWidth:view==="map"||view==="character"?"1200px":"78ch",mx:"auto",width:"100%"}}>
{false&&view==="world"&&<Paper className="atom-featured" variant="outlined" sx={{p:{xs:2.5,md:3.5},mb:2.5,borderColor:"divider",borderLeft:3,borderLeftColor:"primary.main",backgroundColor:"background.paper"}}><JianghuArtwork place={save.place} height={190}/><Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" spacing={2} alignItems={{sm:"flex-end"}}><Box><Typography variant="overline" color="primary.main" letterSpacing=".18em">{loc.region} · DAY {save.day}</Typography><Typography variant="h2" sx={{mt:1,fontSize:{xs:34,md:48}}}>{loc.name}</Typography><Typography color="text.secondary" sx={{mt:1.5,lineHeight:1.8}}>{loc.description}</Typography></Box><Stack direction="row" spacing={1.5} alignItems="center"><CharacterPortrait save={save} size={52}/><Box><Typography fontWeight={700}>{save.name}</Typography><Typography variant="caption" color="text.secondary">{save.realm} · Level {save.level}</Typography></Box></Stack></Stack></Paper>}
{view==="world"&&trackedQuestId&&trackedQuestState&&trackedQuestDefinition&&<Paper variant="outlined" sx={{p:{xs:2.5,md:3},mb:2.5,borderColor:trackedQuestState.accepted&&trackedQuestState.progress>=trackedQuestDefinition.target?"success.main":"rgba(196,160,106,.48)",backgroundColor:"rgba(196,160,106,.045)"}}><Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{sm:"center"}} spacing={1.5}><Box sx={{minWidth:0,flex:1}}><Typography variant="overline" color="primary.main">{trackedQuestState.accepted?"ACTIVE REQUEST":"AVAILABLE REQUEST"}</Typography><Typography variant="h6" fontWeight={800}>{trackedQuestDefinition.title}</Typography><Typography variant="body2" color="text.secondary" sx={{mt:.5}}>{trackedQuestDefinition.description}</Typography><Typography variant="caption" color="text.secondary" sx={{display:"block",mt:1}}>{trackedQuestState.accepted?trackedQuestState.progress+"/"+trackedQuestDefinition.target+" objectives complete":"Accept this request before its actions count toward progress."} · Reward {trackedQuestDefinition.reward.coins} coins + {trackedQuestDefinition.reward.reputation} reputation</Typography>{trackedQuestState.accepted&&<LinearProgress aria-label="Tracked quest progress" variant="determinate" value={Math.min(100,trackedQuestState.progress/trackedQuestDefinition.target*100)} sx={{mt:1.25,height:7,borderRadius:4}}/>}</Box><Button variant="contained" disabled={campaignActive} onClick={()=>{if(!trackedQuestState.accepted)run(acceptQuest(save,trackedQuestId));else if(trackedQuestState.progress>=trackedQuestDefinition.target)run(claimQuest(save,trackedQuestId));else if(trackedQuestId==="herbalist-supply"&&loc.resources.includes("herb"))run(action(save,{type:"gather",item:"herb"}));else if(trackedQuestId==="herbalist-supply")setView("map");else setView("quests");}}>{!trackedQuestState.accepted?"Accept request":trackedQuestState.progress>=trackedQuestDefinition.target?"Claim tracked reward":trackedQuestId==="herbalist-supply"?(loc.resources.includes("herb")?"Gather required herb":"Find herbs on map"):"Open quest objectives"}</Button></Stack><Typography variant="caption" color="text.secondary" sx={{display:"block",mt:1.25}}>Optional activities do not advance unrelated requests. Completed requests remain ready until you claim their reward here.</Typography></Paper>}
{(save.combat||(view==="world"&&["forest","sect","shrine","valley","river-town","mountain-pass","abandoned-mine","hidden-grove"].includes(save.place)))&&<Paper variant="outlined" sx={{p:2.5,mb:2.5,borderColor:save.combat?"rgba(211,115,95,.45)":"divider"}}>{save.combat?<Stack spacing={1.5}><Stack direction="row" sx={{justifyContent:"space-between"}} alignItems="center"><Typography variant="h6" fontWeight={750}>Combat · Round {save.combat.round}</Typography><Chip color="warning" size="small" label="IN ENCOUNTER"/></Stack><Typography>{save.combat.enemy}</Typography>{save.combat.enemies&&save.combat.enemies.length>1&&<Stack direction="row" spacing={1} sx={{flexWrap:"wrap"}}>{save.combat.enemies.map(enemy=><Button key={enemy.id} size="small" disabled={enemy.health<=0} variant={save.combat?.targetId===enemy.id?"contained":"outlined"} color={enemy.health<=0?"inherit":"primary"} aria-label={"Target "+enemy.name+" "+enemy.id} aria-pressed={save.combat?.targetId===enemy.id} onClick={()=>run(selectCombatTarget(save,enemy.id))}>{enemy.name} · {enemy.health}/{enemy.maxHealth}</Button>)}</Stack>}<Typography variant="caption" color="text.secondary">Intent · {conditionCatalog[enemyCatalog[save.combat.enemy]?.condition??"exposed"].name} · DC {enemyCatalog[save.combat.enemy]?.conditionDc??12} {enemyCatalog[save.combat.enemy]?.conditionAbility??"dexterity"} save every {enemyCatalog[save.combat.enemy]?.conditionEvery??3} rounds. Guard adds +2 to the save.</Typography><Typography variant="caption" color="text.secondary">Initiative · {save.combat.initiativeOrder?.map((actor,index)=>(index===0?"First: ":"Then: ")+(actor==="player"?save.name:(save.combat?.enemies?.find(enemy=>enemy.id===actor)?.name??save.combat?.enemy))).join(" → ")??"Order unavailable for this older encounter"}</Typography><Typography variant="caption" color="text.secondary">Position · {save.combat.distanceFt??5} ft from opponent · {save.combat.movementRemaining??30} ft movement remaining · Melee reach 5 ft.</Typography><LinearProgress aria-label="Enemy health" color="error" variant="determinate" value={save.combat.enemyHealth/save.combat.enemyMaxHealth*100}/><Typography variant="caption" color="text.secondary">{save.combat.enemyHealth}/{save.combat.enemyMaxHealth} health</Typography>{save.combat.playerEffects.length>0&&<Stack direction="row" spacing={1}>{save.combat.playerEffects.map(effect=><Chip key={effect.id} size="small" color={effect.damage>0?"error":"warning"} title={conditionCatalog[effect.id].description} label={conditionCatalog[effect.id].name+" · "+effect.remaining+" turns"}/>)}</Stack>}{save.health<=0?<Stack spacing={1}><Typography color="error" fontWeight={700}>Dying · {save.combat.deathSaves?.successes??0}/3 successes · {save.combat.deathSaves?.failures??0}/3 failures</Typography><Button color="error" variant="contained" onClick={()=>{const result=combatTurn(save,"death-save");run(result);if("deathSave" in result&&result.deathSave){setDiceResult({roll:result.deathSave.roll,dice:[result.deathSave.roll],mode:"normal",label:"DEATH SAVE",modifier:0,total:result.deathSave.roll,difficulty:10,success:result.deathSave.status==="stable"||result.deathSave.status==="conscious",sequence:(diceResult?.sequence??0)+1});}}}>Roll death save</Button></Stack>:<Stack direction="row" spacing={1} sx={{flexWrap:"wrap"}}><Button variant="outlined" disabled={(save.combat.movementRemaining??30)<5||(save.combat.distanceFt??5)<=5} onClick={()=>moveCombat("toward")}>Advance 5 ft</Button><Button variant="outlined" disabled={(save.combat.movementRemaining??30)<5} onClick={()=>moveCombat("away")}>Step back 5 ft</Button><Button variant="contained" disabled={(save.combat.distanceFt??5)>5} onClick={()=>{const result=combatTurn(save,"attack");run(result);if("attack" in result&&result.attack){setDiceResult({roll:result.attack.roll,dice:result.attack.dice,mode:result.attack.mode,label:result.attack.critical?"CRITICAL ATTACK":"ATTACK ROLL",modifier:result.attack.modifier,total:result.attack.total,difficulty:result.attack.difficulty,success:result.attack.success,damage:result.attack.damage,damageDice:result.attack.damageRolls,sequence:(diceResult?.sequence??0)+1});}}}>Attack · 6 stamina</Button><Button color="secondary" variant="contained" disabled={!save.techniques.includes(save.activeTechnique)||(save.combat.distanceFt??5)>5} onClick={()=>{const result=combatTurn(save,"technique");run(result);if("attack" in result&&result.attack){setDiceResult({roll:result.attack.roll,dice:result.attack.dice,mode:result.attack.mode,label:result.attack.critical?"CRITICAL TECHNIQUE":"TECHNIQUE ATTACK",modifier:result.attack.modifier,total:result.attack.total,difficulty:result.attack.difficulty,success:result.attack.success,damage:result.attack.damage,damageDice:result.attack.damageRolls,sequence:(diceResult?.sequence??0)+1});}}}>Use {save.activeTechnique} · Technique</Button><Button variant="outlined" onClick={()=>runCombatDefense("guard")}>Guard</Button><Button variant="outlined" onClick={()=>runCombatDefense("dodge")}>Dodge</Button>{save.inventory.healingPill>0&&<Button variant="outlined" color="success" onClick={()=>runCombatDefense("use-healing-pill")}>Use Healing Pill · {save.inventory.healingPill}</Button>}{save.inventory.qiPill>0&&<Button variant="outlined" color="info" onClick={()=>runCombatDefense("use-qi-pill")}>Use Qi Pill · {save.inventory.qiPill}</Button>}<Button color="inherit" variant="outlined" onClick={()=>run(combatTurn(save,"flee"))}>Retreat</Button></Stack>}</Stack>:<Stack direction="row" sx={{justifyContent:"space-between"}} alignItems="center" spacing={2}><Box><Typography fontWeight={700}>{save.place==="forest"?"Bamboo bandit activity":save.place==="sect"?"Outer court sparring":save.place==="shrine"?"A presence stirs in the shrine":save.place==="river-town"?"Trouble at the ferry crossing":save.place==="mountain-pass"?"Predators on the mountain road":save.place==="abandoned-mine"?"Raiders search the old mine":save.place==="hidden-grove"?"A guardian watches the grove":"Wildlife moves through the valley"}</Typography><Typography variant="caption" color="text.secondary">{save.place==="forest"?"A bandit has been seen along the trail.":save.place==="sect"?"Test your fundamentals against an outer disciple.":save.place==="shrine"?"An old guardian stirs beneath the broken eaves.":save.place==="river-town"?"River thugs are demanding payment from passing boats.":save.place==="mountain-pass"?"A hungry wolf pack blocks the switchback.":save.place==="abandoned-mine"?"A mine raider guards the lower gallery.":save.place==="hidden-grove"?"A warden stirs among the stillwater stones.":"A wild boar guards the herb fields."}</Typography></Box><Button variant="outlined" onClick={()=>beginEncounter(save.place==="forest"?"Bamboo Bandit":save.place==="sect"?"Outer Disciple":save.place==="shrine"?"Shrine Wraith":save.place==="river-town"?"River Thug":save.place==="mountain-pass"?"Mountain Wolf":save.place==="abandoned-mine"?"Mine Raider":save.place==="hidden-grove"?"Grove Warden":"Wild Boar")}>Begin encounter</Button>{save.place==="forest"&&<Button color="warning" variant="outlined" onClick={()=>beginEncounter(["Bamboo Bandit","Bamboo Bandit"])}>Challenge bandit patrol</Button>}</Stack>}</Paper>}{save.combat&&<CombatManeuverControls save={save} onAction={run} disabled={campaignActive}/>}<Paper variant="outlined" sx={{borderColor:"divider",overflow:"hidden"}}><Box sx={{p:{xs:2,md:3}}}>

{view==="world"&&save.livingWorld.questBranches["herbalist"]==="willowbank-attacked"&&<WorldAftermathPanel save={save} onMap={()=>setView("map")} onStories={()=>{run(begin(save,"willowbank-aftermath"));setView("stories");}}/>}{view==="world"&&save.livingWorld.questBranches["herbalist"]!=="willowbank-attacked"&&<DungeonMasterPanel save={save} onSaveChange={next=>run({save:next,message:"The world state has been updated."})} disabled={campaignActive} onOpenMap={()=>setView("map")}/>}
{view==="codex"&&<JianghuCodex save={save}/>}{view==="map"&&<JianghuMap save={save} disabled={campaignActive||!!save.combat} onTravel={place=>run(action(save,{type:"travel",place}))}/>}{view==="character"&&<Stack spacing={2.5}><CharacterStudio save={save} onSaveChange={next=>run({save:next,message:"Your character record has been updated."})} disabled={campaignActive}/><CharacterProgressionPanel save={save} onAction={run} disabled={campaignActive}/><FactionGovernancePanel save={save}/></Stack>}{view==="stories"&&<Stack spacing={2.5}><GamePageHeader eyebrow="THE CURRENT CAMPAIGN" title={save.livingWorld.questBranches["herbalist"]==="willowbank-attacked"?"Willowbank Aftermath":"The Missing Herbalist"} description={save.livingWorld.questBranches["herbalist"]==="willowbank-attacked"?"A hostile event changed the settlement. Read the recorded outcomes and choose how to respond to the people who remain.":"One rescue. One dangerous path. Your decisions, checks, and consequences persist in the same world."}/>{diceResult&&<DiceRoll result={diceResult}/>}<Alert severity="info" variant="outlined">Dice are rolled only when a consequential choice requires a check. Atom automatically applies normal rolls, advantage or disadvantage from preparation and current condition.</Alert>{save.livingWorld.questBranches["herbalist"]==="willowbank-attacked"&&<Paper variant="outlined" sx={{p:{xs:2,md:3},borderColor:"error.main",mb:2}}><Typography variant="overline" color="error.main">CAMPAIGN BRANCH · WILLOWBANK ATTACKED</Typography><Typography variant="h5" sx={{mt:.5}}>The village did not wait for you</Typography><Typography color="text.secondary" sx={{mt:1,lineHeight:1.8}}>A hostile actor reached Willowbank. Each resident experienced the event according to their location, preparedness, exposure and the settlement&apos;s defenses. The Chronicle records who was injured, who fled, who is missing and who died. This story follows those saved world facts; no particular casualty is assumed.</Typography>{save.livingWorld.npcStatus.lin==="dead"&&<Alert severity="error" variant="outlined" sx={{mt:1.5}}>Lin Zhaoyu died. Any lead or quest that depended on him must now use another witness or an alternate outcome.</Alert>}{save.livingWorld.npcStatus.herbalist==="missing"&&<Alert severity="warning" variant="outlined" sx={{mt:1.5}}>Mei Qinglan is missing from Willowbank. Her healing services and the disciple-training route are now affected.</Alert>}<Stack direction="row" spacing={1} sx={{mt:2,flexWrap:"wrap"}}><Button variant="contained" onClick={()=>setView(save.place==="village"?"world":"map")}>{save.place==="village"?"Return to the village":"Open the map"}</Button>{save.place==="village"&&presentNpcs.map(person=><Button key={person.id} variant="outlined" onClick={()=>openNpcDialogue(person)}>Speak with {person.name}</Button>)}</Stack></Paper>}{active.filter(st=>!(st.id==="herbalist"&&save.livingWorld.questBranches["herbalist"]==="willowbank-attacked")).map(st=>{const node=st.nodes.find(n=>n.id===save.progress[st.id]);if(!node)return null;return <Paper key={st.id} variant="outlined" sx={{p:{xs:2.5,md:4},borderColor:"rgba(196,160,106,.5)",backgroundColor:"rgba(196,160,106,.035)",boxShadow:"0 12px 36px rgba(0,0,0,.16)"}}><JianghuArtwork place={node.requiredPlace??st.place} height={148}/><Chip size="small" color="success" label="IN PROGRESS" sx={{mt:1.5,mb:1.5}}/><Typography variant="h6" fontWeight={750}>{st.title}</Typography><Typography variant="overline" color="text.secondary">{node.title}</Typography>{node.requiredPlace&&<Typography variant="caption" color="text.secondary" sx={{display:"block",mt:.5}}>Stage location · {places[node.requiredPlace].name}</Typography>}<Paper variant="outlined" sx={{mt:2.25,p:{xs:2.5,md:3.5},minHeight:150,borderColor:"rgba(196,160,106,.42)",background:"linear-gradient(135deg, rgba(196,160,106,.075), rgba(196,160,106,.015))"}}><Typography variant="overline" color="primary.main" letterSpacing=".14em">SCENE</Typography><Typography variant="body1" sx={{mt:.8,fontSize:{xs:16,md:18},lineHeight:2}}>{node.text}</Typography></Paper>{node.requiredPlace&&save.place!==node.requiredPlace&&<Alert severity="info" variant="outlined" sx={{mt:2}}>This stage takes place in {places[node.requiredPlace].name}. Travel there before choosing how to proceed. Current location: {places[save.place].name}.</Alert>}<Stack spacing={1.25} sx={{mt:2.5}}>{node.choices.map(c=><Button key={c.id} disabled={campaignActive||!!node.requiredPlace&&save.place!==node.requiredPlace} variant="outlined" color="inherit" onClick={()=>chooseStory(st.id,c.id)} sx={{justifyContent:"flex-start",textAlign:"left",py:1.7,px:2,borderColor:"divider",backgroundColor:"rgba(255,255,255,.012)","&:hover":{borderColor:"primary.main",backgroundColor:"rgba(196,160,106,.07)"}}}><Box><Typography fontWeight={700}>{c.label}</Typography><Typography variant="caption" color="text.secondary">{c.detail}</Typography>{c.check&&<Chip size="small" color="info" variant="outlined" label={c.check.skill.toUpperCase()+" CHECK · DC "+c.check.difficultyClass} sx={{mt:0.75}}/>}</Box></Button>)}</Stack></Paper>})}{available.map(st=>{const missingAll=st.requiresFlags?.some(flag=>!save.flags.includes(flag))??false,missingAny=!!st.requiresAnyFlags?.length&&!st.requiresAnyFlags.some(flag=>save.flags.includes(flag)),missingStory=st.requiresCompleted?.some(id=>!save.completed.includes(id))??false,locked=missingAll||missingAny||missingStory;return <Paper key={st.id} variant="outlined" sx={{p:2.5,opacity:locked?0.82:1}}><JianghuArtwork place={st.place} height={100}/><Typography variant="overline" color="primary.main" sx={{display:"block",mt:1.5}}>{st.tag}</Typography><Typography variant="h6" fontWeight={750}>{st.title}</Typography><Typography color="text.secondary" sx={{mt:1}}>{st.description}</Typography><Typography variant="caption" color="text.secondary" sx={{mt:1,display:"block"}}>Begins at {places[st.place].name}</Typography>{locked&&<Typography variant="caption" color="warning.main" sx={{mt:1,display:"block"}}>Locked · {st.prerequisiteText??"Complete its prerequisites first."}</Typography>}<Button sx={{mt:2}} variant="contained" disabled={save.place!==st.place||locked} onClick={()=>run(begin(save,st.id))}>{locked?"Locked":save.place===st.place?"Begin story":`Travel to ${places[st.place].name}`}</Button></Paper>})}{save.completed.length>0&&<Alert severity="success" variant="outlined">Completed: {save.completed.map(id=>stories.find(s=>s.id===id)?.title).join(" · ")}</Alert>}</Stack>}
{view==="quests"&&<MuiStack spacing={2.5}>
  {save.livingWorld.questBranches["disciple-training"]==="mentor-absent"&&<Alert severity="warning" variant="outlined">The disciple-training route has changed. Mei Qinglan is missing after leaving to search for Lin Zhaoyu; the original mentor-led path is no longer available.</Alert>}
  {save.livingWorld.questBranches["disciple-training"]==="mentor-returned"&&<Alert severity="success" variant="outlined">Mei Qinglan has returned to Willowbank. The mentor-led disciple-training path can resume, although the village attack remains part of its history.</Alert>}
  <QuestBoard save={save} disabled={campaignActive} onAccept={id=>run(acceptQuest(save,id))} onClaim={id=>run(claimQuest(save,id))}/>
  <CampaignJournalPanel save={save}/>
</MuiStack>}{view==="chronicle"&&<ChronicleView save={save}/> }
</Box></Paper></Box></MuiBox><ReferenceSidebar save={save} location={loc} npcs={presentNpcs} onTalk={openNpcDialogue} onMap={()=>setView("map")}/></MuiBox><MessageLog save={save}/><Alert severity="info" variant="outlined" sx={{mt:2,mb:3,borderRadius:1}}>{notice}</Alert>{corruptRaw!==""&&!recovering&&<Button variant="outlined" color="warning" sx={{mb:3}} onClick={()=>{const blob=new Blob([corruptRaw],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="jianghu-damaged-database-snapshots.json";link.click();URL.revokeObjectURL(url);}}>Download damaged database snapshot backup</Button>}</Container>{isMobile&&<BottomNavigation aria-label="Mobile primary navigation" showLabels value={view} onChange={(_,next)=>setView(next as View)} sx={{position:"sticky",bottom:0,zIndex:20,borderTop:1,borderColor:"divider",bgcolor:"background.paper",height:64,"& .MuiBottomNavigationAction-root":{minWidth:0,px:0.25},"& .MuiBottomNavigationAction-label":{fontSize:".62rem"},"& .Mui-selected .MuiBottomNavigationAction-label":{fontSize:".62rem"}}}><BottomNavigationAction value="world" label="World" aria-label="Bottom tab: World" icon={<ExploreRounded/>}/><BottomNavigationAction value="map" label="Map" aria-label="Bottom tab: Map" icon={<MapRounded/>} disabled={!!save.combat}/><BottomNavigationAction value="stories" label="Stories" aria-label="Bottom tab: Stories" icon={<MenuBookRounded/>} disabled={!!save.combat}/><BottomNavigationAction value="quests" label="Quests" aria-label="Bottom tab: Quests" icon={<AssignmentTurnedInRounded/>} disabled={!!save.combat}/><BottomNavigationAction value="chronicle" label="Chronicle" aria-label="Bottom tab: Chronicle" icon={<AutoStoriesRounded/>} disabled={!!save.combat}/><BottomNavigationAction value="codex" label="Codex" aria-label="Bottom tab: Codex" icon={<LibraryBooksRounded/>} disabled={!!save.combat}/><BottomNavigationAction value="character" label="Character" aria-label="Bottom tab: Character" icon={<PersonRounded/>} disabled={!!save.combat}/></BottomNavigation>}</MuiBox></MuiBox></Box>;
}