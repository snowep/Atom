"use client";

import { useMemo, useState, type ComponentProps } from "react";
import { Alert, Box, Button, Chip, Divider, Grid, LinearProgress, Paper, Stack as MuiStack, TextField, Typography as MuiTypography } from "@mui/material";
import { ExploreRounded, MapRounded } from "@mui/icons-material";
import DiceRoll, { type DiceRollResult } from "@/components/DiceRoll";
import JianghuArtwork from "@/components/JianghuArtwork";
import MarketServicesPanel from "@/components/MarketServicesPanel";
import { NpcConversation } from "@/components/MilestonePanels";
import {
  action, attemptSkillCheck, begin, combatTurn, decide, moveInCombat, npcCatalog,
  places, stories, startCombat, type NpcId, type Place, type Save,
} from "@/jianghu/engine";
import { buildDungeonMasterScene, type DungeonMasterNpc } from "@/jianghu/dungeon-master";
import { parseDungeonMasterCommand, type DungeonMasterIntent } from "@/jianghu/dungeon-master-command";

type ResponsiveValue = string | Record<string, string>;

function Stack({
  justifyContent,
  alignItems,
  flexWrap,
  gap,
  mt,
  sx,
  ...props
}: ComponentProps<typeof MuiStack> & {
  justifyContent?: ResponsiveValue;
  alignItems?: ResponsiveValue;
  flexWrap?: ResponsiveValue;
  gap?: number | string;
  mt?: number | string;
}) {
  return <MuiStack {...props} sx={{
    ...(sx as object),
    ...(justifyContent ? { justifyContent } : {}),
    ...(alignItems ? { alignItems } : {}),
    ...(flexWrap ? { flexWrap } : {}),
    ...(gap !== undefined ? { gap } : {}),
    ...(mt !== undefined ? { mt } : {}),
  }} />;
}

function Typography({ fontWeight, sx, ...props }: ComponentProps<typeof MuiTypography> & { fontWeight?: number }) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}) }} />;
}

type DialogueTarget = { npcId: NpcId; name: string; occupation: string; initialMessage?: string };
type Result = { save: Save; message: string; ok?: boolean };

const MAP_POSITIONS: Record<Place, { x: number; y: number; short: string }> = {
  village: { x: 47, y: 48, short: "Willowbank" },
  forest: { x: 22, y: 68, short: "Bamboo" },
  valley: { x: 49, y: 86, short: "Herb Valley" },
  sect: { x: 64, y: 18, short: "Azure Sect" },
  shrine: { x: 84, y: 39, short: "Moon Shrine" },
  market: { x: 68, y: 60, short: "South Market" },
  "river-town": { x: 88, y: 82, short: "River Town" },
  "mountain-pass": { x: 89, y: 12, short: "Cloudbreak" },
  "abandoned-mine": { x: 26, y: 20, short: "Iron Mine" },
  "hidden-grove": { x: 8, y: 44, short: "Stillwater" },
};

function npcDisplay(person: DungeonMasterNpc) {
  return { name: person.name, occupation: person.occupation, faction: person.faction.replaceAll("-", " ") };
}

function buildRoll(
  result: {
    roll: number;
    dice: Array<number | { value: number }>;
    mode?: "normal" | "advantage" | "disadvantage";
    modifier: number;
    total: number;
    difficulty: number;
    success: boolean;
    damage?: number;
    damageDice?: number[];
    critical?: boolean;
    sequence: number;
  },
  label: string,
): DiceRollResult {
  return {
    roll: result.roll,
    dice: result.dice.map((die) => typeof die === "number" ? die : die.value),
    mode: result.mode ?? "normal",
    label,
    modifier: result.modifier,
    total: result.total,
    difficulty: result.difficulty,
    success: result.success,
    damage: result.damage,
    damageDice: result.damageDice,
    sequence: result.sequence,
  };
}

export default function DungeonMasterPanel({
  save,
  onSaveChange,
  disabled = false,
  onOpenMap,
}: {
  save: Save;
  onSaveChange: (next: Save) => void;
  disabled?: boolean;
  onOpenMap: () => void;
}) {
  const [command, setCommand] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackError, setFeedbackError] = useState(false);
  const [diceResult, setDiceResult] = useState<DiceRollResult | null>(null);
  const [dialogue, setDialogue] = useState<DialogueTarget | null>(null);
  const scene = useMemo(() => buildDungeonMasterScene(save), [save]);
  const currentStory = stories.find((story) => story.id === "herbalist");
  const currentNode = currentStory?.nodes.find((node) => node.id === save.progress.herbalist);
  const applyResult = (result: Result) => {
    if (disabled) return;
    if (result.ok === false) {
      setFeedback(result.message);
      setFeedbackError(true);
      return;
    }

    onSaveChange(result.save);
    setFeedback(result.message);
    setFeedbackError(false);
  };

  const showSkillRoll = (result: {
    roll?: number;
    dice?: Array<number | { value: number }>;
    mode?: "normal" | "advantage" | "disadvantage";
    modifier?: number;
    total?: number;
    difficulty?: number;
    success?: boolean;
    critical?: "none" | "natural-20" | "natural-1";
  }, label?: string) => {
    if (result.roll === undefined || !result.dice || result.modifier === undefined
      || result.total === undefined || result.difficulty === undefined || result.success === undefined) return;
    setDiceResult(buildRoll({
      roll: result.roll,
      dice: result.dice,
      mode: result.mode,
      modifier: result.modifier,
      total: result.total,
      difficulty: result.difficulty,
      success: result.success,
      sequence: (diceResult?.sequence ?? 0) + 1,
    }, label ?? "D20 SKILL CHECK"));
  };

  const openDialogue = (person: DungeonMasterNpc, initialMessage?: string) => {
    const canonical = npcCatalog[person.id];
    setDialogue({
      npcId: person.id,
      name: person.knownName ? canonical.name : "Unknown traveler",
      occupation: person.knownOccupation ? canonical.role : "Occupation unknown",
      initialMessage,
    });
  };

  const identifyNpc = (person: DungeonMasterNpc, field: "name" | "occupation") => {
    if (disabled) return;
    const skill = field === "name" ? "persuasion" : "insight";
    const difficulty = field === "name" ? 12 : 15;
    const attemptedFlag = "npc-" + field + "-attempted:" + person.id + ":" + save.day;
    if (save.flags.includes(attemptedFlag)) {
      setFeedback("You have already tried to learn this today. Build more trust and try another day.");
      setFeedbackError(true);
      return;
    }
    const result = attemptSkillCheck(save, skill, difficulty);
    const knownFlag = "npc-" + field + "-known:" + person.id;
    const nextSave = {
      ...result.save,
      flags: [...new Set([...result.save.flags, attemptedFlag, ...(result.success ? [knownFlag] : [])])],
    };
    const truth = field === "name" ? npcCatalog[person.id].name : npcCatalog[person.id].role;
    applyResult({ ...result, save: nextSave, message: result.success ? "You discover " + truth + "." : result.message });
    showSkillRoll(result, skill.toUpperCase() + " · " + field.toUpperCase());
  };

  const runCombat = (move: "attack" | "technique" | "guard" | "dodge" | "use-healing-pill" | "use-qi-pill" | "flee" | "death-save") => {
    if (disabled) return;
    const result = combatTurn(save, move);
    applyResult(result);
    if ("attack" in result && result.attack) {
      setDiceResult(buildRoll({
        roll: result.attack.roll,
        dice: result.attack.dice,
        mode: result.attack.mode,
        modifier: result.attack.modifier,
        total: result.attack.total,
        difficulty: result.attack.difficulty,
        success: result.attack.success,
        damage: result.attack.damage,
        damageDice: result.attack.damageRolls,
        critical: result.attack.critical,
        sequence: (diceResult?.sequence ?? 0) + 1,
      }, move === "technique" ? "MARTIAL TECHNIQUE" : "ATTACK ROLL"));
    } else if ("enemyAttack" in result && result.enemyAttack) {
      setDiceResult(buildRoll({
        roll: result.enemyAttack.roll,
        dice: result.enemyAttack.dice,
        mode: result.enemyAttack.mode,
        modifier: result.enemyAttack.modifier,
        total: result.enemyAttack.total,
        difficulty: result.enemyAttack.difficulty,
        success: result.enemyAttack.success,
        damage: result.enemyAttack.damage,
        damageDice: result.enemyAttack.damageDice,
        critical: result.enemyAttack.critical,
        sequence: (diceResult?.sequence ?? 0) + 1,
      }, "ENEMY RESPONSE"));
    } else if ("deathSave" in result && result.deathSave) {
      setDiceResult({
        roll: result.deathSave.roll,
        dice: [result.deathSave.roll],
        mode: "normal",
        label: "DEATH SAVING THROW",
        modifier: 0,
        total: result.deathSave.roll,
        difficulty: 10,
        success: result.deathSave.status === "stable" || result.deathSave.status === "conscious",
        sequence: (diceResult?.sequence ?? 0) + 1,
      });
    }
    if ("conditionSave" in result && result.conditionSave) {
      const savingThrow = result.conditionSave;
      setDiceResult({
        roll: savingThrow.roll,
        dice: [savingThrow.roll],
        mode: "normal",
        label: savingThrow.ability.toUpperCase() + " SAVING THROW",
        modifier: savingThrow.modifier,
        total: savingThrow.total,
        difficulty: savingThrow.difficulty,
        success: savingThrow.success,
        sequence: (diceResult?.sequence ?? 0) + 1,
      });
    }
  };

  const runCombatMove = (direction: "toward" | "away") => {
    if (disabled) return;
    const result = moveInCombat(save, 5, direction);
    applyResult(result);
    if (result.opportunityAttack) {
      const attack = result.opportunityAttack;
      setDiceResult(buildRoll({
        roll: attack.roll,
        dice: attack.dice,
        mode: attack.mode,
        modifier: attack.modifier,
        total: attack.total,
        difficulty: attack.difficulty,
        success: attack.success,
        damage: attack.damage,
        damageDice: attack.damageDice,
        critical: attack.critical,
        sequence: (diceResult?.sequence ?? 0) + 1,
      }, "OPPORTUNITY ATTACK"));
    }
  };

  const chooseStory = (choiceId: string) => {
    if (disabled) return;
    if (choiceId === "ask" && save.progress.herbalist === "start") {
      const grandmother = scene.visibleNpcs.find((person) => person.id === "grandmother");
      if (grandmother) {
        openDialogue(grandmother, "Where did Lin go? Can you tell me his last route?");
        setFeedback("You ask Lin Yueqin about the apprentice’s last known route.");
        setFeedbackError(false);
        return;
      }
    }
    const result = decide(save, "herbalist", choiceId);
    if (!result.ok) {
      applyResult(result);
      return;
    }
    showSkillRoll(result, result.skill?.replaceAll("-", " ").toUpperCase() ?? "D20 CHECK");
    if (choiceId === "engage") {
      const encounter = startCombat(result.save, "Iron-Tusk Boar King");
      applyResult(encounter);
      if ("openingAttack" in encounter && encounter.openingAttack) {
        const opening = encounter.openingAttack;
        setDiceResult(buildRoll({
          roll: opening.roll,
          dice: opening.dice,
          mode: opening.mode,
          modifier: opening.modifier,
          total: opening.total,
          difficulty: opening.difficulty,
          success: opening.success,
          damage: opening.damage,
          damageDice: opening.damageDice,
          critical: opening.critical,
          sequence: (diceResult?.sequence ?? 0) + 1,
        }, "BOAR KING · INITIATIVE STRIKE"));
      }
    } else {
      applyResult(result);
    }
  };

  const dispatch = (intent: DungeonMasterIntent) => {
    if (disabled) {
      setFeedback("Shared campaign mode is active. Submit actions through the Party panel.");
      setFeedbackError(true);
      return;
    }
    switch (intent.type) {
      case "look":
        onSaveChange({
          ...save,
          journal: [...save.journal, {
            id: "look-" + save.day + "-" + save.hour + "-" + save.minute + "-" + save.journal.length,
            day: save.day,
            title: "Looked around",
            text: scene.sceneText,
          }].slice(-200),
        });
        setFeedback(scene.sceneText);
        setFeedbackError(false);
        return;
      case "map":
        onOpenMap();
        return;
      case "begin-campaign":
        if (save.progress.herbalist || save.completed.includes("herbalist")) {
          setFeedback("The Missing Herbalist campaign is already active or completed.");
          setFeedbackError(false);
          return;
        }
        applyResult(begin(save, "herbalist"));
        return;
      case "travel":
        applyResult(action(save, { type: "travel", place: intent.place }));
        return;
      case "talk": {
        const person = scene.visibleNpcs.find((entry) => entry.id === intent.npcId);
        if (!person) {
          setFeedback(npcCatalog[intent.npcId].name + " is not available at " + places[save.place].name + " at this time. Check the NPC's schedule or travel to their home.");
          setFeedbackError(true);
          return;
        }
        openDialogue(person, intent.message);
        setFeedback(intent.message ? "You begin speaking. The NPC will answer using current knowledge and relationship memory." : "You approach " + person.name + ".");
        setFeedbackError(false);
        return;
      }
      case "story-choice":
        chooseStory(intent.choiceId);
        return;
      case "gather":
        applyResult(action(save, { type: "gather", item: intent.item }));
        return;
      case "cultivate":
      case "train":
      case "rest":
        applyResult(action(save, { type: intent.type }));
        return;
      case "combat":
        runCombat(intent.move);
        return;
      case "combat-move":
        runCombatMove(intent.direction);
        return;
    }
  };

  const submitCommand = () => {
    if (disabled || !command.trim()) return;
    const parsed = parseDungeonMasterCommand(save, command);
    if (parsed.status === "unmatched" || parsed.status === "unavailable-npc") {
      setFeedback(parsed.message);
      setFeedbackError(true);
    } else if (parsed.status === "ambiguous-npc") {
      const names = parsed.npcIds.map((id) => npcCatalog[id].name).join(", ");
      setFeedback(parsed.message + " Present: " + names + ".");
      setFeedbackError(true);
    } else {
      dispatch(parsed.intent);
    }
    setCommand("");
  };

  const suggestions = save.combat
    ? ["Attack", "Guard", "Dodge", "Use a martial technique", "Step back 5 feet"]
    : !save.progress.herbalist && !save.completed.includes("herbalist")
      ? ["Look around", "Begin campaign", "Ask Lin Yueqin where Lin went", "Show map"]
      : save.progress.herbalist === "start"
        ? ["Ask Lin Yueqin where Lin went", "Search the forest", "Show map"]
        : save.progress.herbalist === "trail"
          ? ["Travel to the bamboo forest", "Read the tracks carefully", "Rush after the footprints"]
          : save.progress.herbalist === "trail-lost"
            ? ["Follow the red thread", "Return to Willowbank"]
            : save.progress.herbalist === "shrine"
              ? ["Draw the beast away from Lin", "Bind Lin's ankle", "Withdraw and seek help"]
              : save.progress.herbalist === "boss" || save.progress.herbalist === "ending-treated" || save.progress.herbalist === "ending-wounded"
                ? ["Fight the Iron-Tusk Boar King", "Guard", "Use a healing pill"]
                : save.progress.herbalist === "ending-safe"
                  ? save.place === "shrine"
                    ? ["Travel to the bamboo forest", "Look around"]
                    : save.place === "forest"
                      ? ["Travel to Willowbank Village", "Let Lin tell them what happened"]
                      : save.place === "village"
                        ? ["Let Lin tell them what happened"]
                        : ["Show map", "Look around"]
                  : ["Look around", "Show map", "Check my status"];

  const currentProgressPercent = Math.round(scene.objectiveProgress / Math.max(1, scene.objectiveSteps.length) * 100);
  const availableRoutes = new Set(scene.connectedPlaces.map((place) => place.id));

  return (
    <Stack spacing={2.5}>
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <JianghuArtwork place={save.place} height={190} />
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "flex-end" }} spacing={1.5}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="overline" color="primary.main">{scene.region} · {scene.timeLabel}</Typography>
              <MuiTypography component="h1" variant="h3" sx={{ mt: 0.5, fontSize: { xs: 30, md: 42 } }}>{scene.locationName}</MuiTypography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{places[save.place].description}</Typography>
            </Box>
            <Chip icon={<ExploreRounded />} color="primary" variant="outlined" label="You are here" />
          </Stack>
          <Divider sx={{ my: 2 }} />
          <Typography variant="overline" color="text.secondary">THE DUNGEON MASTER</Typography>
          <Typography variant="body1" sx={{ whiteSpace: "pre-line", lineHeight: 1.9, fontSize: { xs: 17, md: 19 }, maxWidth: "65ch", mx: "auto" }}>
            {scene.sceneText}
          </Typography>
          {scene.combatNarrative && <Alert severity="warning" variant="outlined" sx={{ mt: 2 }}>{scene.combatNarrative}</Alert>}
          {!scene.campaignStarted && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mt: 2 }}>
              <Button variant="contained" disabled={disabled} onClick={() => dispatch({ type: "begin-campaign" })}>Begin the Missing Herbalist</Button>
              <Button variant="outlined" color="inherit" disabled={disabled} onClick={() => dispatch({ type: "look" })}>Look around first</Button>
            </Stack>
          )}
          {scene.campaignCompleted && <Chip color="success" label="Campaign completed · Lin is home" sx={{ mt: 2 }} />
          }
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="overline" color="primary.main">{scene.campaignTag}</Typography>
            <MuiTypography component="h2" variant="h5">{scene.objectiveTitle}</MuiTypography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{scene.objectiveDescription}</Typography>
          </Box>
          <Chip size="small" color={scene.campaignCompleted ? "success" : "warning"} variant="outlined" label={scene.campaignCompleted ? "Complete" : scene.campaignStarted ? "Active objective" : "Available"} />
        </Stack>
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 1.75, mb: 0.75 }}>
          <Typography variant="caption" color="text.secondary">Campaign progress</Typography>
          <Typography variant="caption" fontWeight={700}>{scene.objectiveProgress}/{scene.objectiveSteps.length}</Typography>
        </Stack>
        <LinearProgress aria-label="Campaign objective progress" variant="determinate" value={currentProgressPercent} />
        <Grid container spacing={1.25} sx={{ mt: 1.5 }}>
          {scene.objectiveSteps.map((step, index) => (
            <Grid key={step.id} size={{ xs: 12, sm: 6, lg: 3 }}>
              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, opacity: step.complete || step.current ? 1 : 0.62 }}>
                <Chip size="small" color={step.complete ? "success" : step.current ? "primary" : "default"} label={step.complete ? "✓" : String(index + 1)} />
                <Typography variant="caption" color={step.current ? "text.primary" : "text.secondary"} sx={{ pt: 0.55 }}>{step.label}</Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {currentNode && (
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
          <Typography variant="overline" color="primary.main">YOUR NEXT DECISION</Typography>
          <MuiTypography component="h2" variant="h6" sx={{ mb: 1 }}>{currentNode.title}</MuiTypography>
          {currentNode.requiredPlace && currentNode.requiredPlace !== save.place && (
            <Alert severity="info" variant="outlined" sx={{ mb: 1.5 }}>
              This scene is at {places[currentNode.requiredPlace].name}. You are at {scene.locationName}; use the map or command box to travel along a connected route.
            </Alert>
          )}
          <Stack spacing={1}>
            {currentNode.choices.map((choice) => (
              <Button
                key={choice.id}
                fullWidth
                variant={choice.id === "engage" ? "contained" : "outlined"}
                color={choice.id === "withdraw" ? "inherit" : "primary"}
                disabled={disabled || !!currentNode.requiredPlace && currentNode.requiredPlace !== save.place || save.combat !== null}
                onClick={() => chooseStory(choice.id)}
                sx={{ justifyContent: "flex-start", alignItems: "flex-start", textAlign: "left", whiteSpace: "normal", py: 1.25, px: 1.5 }}
              >
                <Box sx={{ width: "100%" }}>
                  <Typography fontWeight={700}>{choice.label}</Typography>
                  <Typography variant="caption" color="text.secondary">{choice.detail}</Typography>
                  {choice.check && <Chip size="small" variant="outlined" label={choice.check.skill.toUpperCase() + " · DC " + choice.check.difficultyClass} sx={{ mt: 0.75 }} />}
                </Box>
              </Button>
            ))}
          </Stack>
        </Paper>
      )}

      {save.combat && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <MuiTypography component="h2" variant="h6">Combat · Round {save.combat.round}</MuiTypography>
            <Chip color="warning" label="Initiative active" />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {save.combat.enemy} · {save.combat.enemyHealth}/{save.combat.enemyMaxHealth} vitality · {save.combat.distanceFt ?? 5} ft away · {save.combat.movementRemaining ?? 30} ft movement left
          </Typography>
          {save.combat.playerEffects.length > 0 && (
            <Stack direction="row" sx={{ flexWrap: "wrap" }} gap={0.75} mt={1}>
              {save.combat.playerEffects.map((effect) => (
                <Chip key={effect.id} size="small" color="warning" variant="outlined" label={effect.id.replaceAll("-", " ") + " · " + effect.remaining + " turns"} />
              ))}
            </Stack>
          )}
          <Stack direction="row" sx={{ flexWrap: "wrap" }} gap={1} mt={1.5}>
            {save.health <= 0 ? (
              <Button color="error" variant="contained" disabled={disabled} onClick={() => runCombat("death-save")}>Roll death save</Button>
            ) : (
              <>
                <Button variant="contained" disabled={disabled || (save.combat.distanceFt ?? 5) > 5} onClick={() => runCombat("attack")}>Attack · 6 stamina</Button>
                <Button variant="outlined" disabled={disabled || (save.combat.distanceFt ?? 5) > 5 || !save.techniques.includes(save.activeTechnique)} onClick={() => runCombat("technique")}>{save.activeTechnique}</Button>
                <Button variant="outlined" disabled={disabled} onClick={() => runCombat("guard")}>Guard</Button>
                <Button variant="outlined" disabled={disabled} onClick={() => runCombat("dodge")}>Dodge</Button>
                <Button variant="outlined" disabled={disabled || (save.combat.movementRemaining ?? 30) < 5 || (save.combat.distanceFt ?? 5) <= 5} onClick={() => runCombatMove("toward")}>Advance 5 ft</Button>
                <Button variant="outlined" disabled={disabled || (save.combat.movementRemaining ?? 30) < 5} onClick={() => runCombatMove("away")}>Step back 5 ft</Button>
                {save.inventory.healingPill > 0 && <Button variant="outlined" color="success" disabled={disabled} onClick={() => runCombat("use-healing-pill")}>Healing Pill</Button>}
                {save.inventory.qiPill > 0 && <Button variant="outlined" color="info" disabled={disabled} onClick={() => runCombat("use-qi-pill")}>Qi Pill</Button>}
                <Button color="inherit" variant="text" disabled={disabled} onClick={() => runCombat("flee")}>Retreat</Button>
              </>
            )}
          </Stack>
        </Paper>
      )}
      {diceResult && <DiceRoll result={diceResult} />}

<Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, borderColor: "var(--atom-art-actions-border)" }}>
        <Typography variant="overline" color="primary.main">ACTIONS</Typography>
        <MuiTypography component="h2" variant="h5" sx={{ mb: 1 }}>What do you do?</MuiTypography>
        <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mb: 1.5 }}>
          <Button size="small" variant="outlined" disabled={disabled || !!save.combat} onClick={onOpenMap}>Travel</Button>
          {scene.visibleNpcs.map((person) => (
            <Button
              key={person.id}
              size="small"
              variant="outlined"
              disabled={disabled || !!save.combat}
              onClick={() => openDialogue(person)}
            >
              Talk · {person.knownName ? person.name : "Unknown traveler"}
            </Button>
          ))}
          {!save.combat && places[save.place].resources.slice(0, 2).map((item) => (
            <Button key={item} size="small" variant="outlined" disabled={disabled} onClick={() => applyResult(action(save, { type: "gather", item }))}>
              Gather · {item === "herb" ? "herbs" : item === "spiritGrass" ? "spirit grass" : item}
            </Button>
          ))}
          <Button size="small" variant="outlined" disabled={disabled || !!save.combat} onClick={() => dispatch({ type: "rest" })}>Rest</Button>
        </Stack>

        <TextField
          fullWidth
          multiline
          minRows={2}
          maxRows={4}
          label="Describe your action"
          placeholder="e.g. Ask Lin Yueqin where Lin went, follow the red thread, or draw the boar away."
          value={command}
          disabled={disabled}
          onChange={(event) => setCommand(event.target.value.slice(0, 240))}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submitCommand();
            }
          }}
          helperText={command.length + "/240 characters · Enter to act · Shift+Enter for a new line"}
        />
        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1 }}>
          <Button variant="contained" disabled={!command.trim() || disabled} onClick={submitCommand}>Submit action</Button>
        </Stack>
        <Stack direction="row" sx={{ flexWrap: "wrap" }} gap={0.75} mt={1.5}>
          {suggestions.slice(0, 5).map((suggestion) => (
            <Chip
              key={suggestion}
              clickable
              disabled={disabled}
              variant="outlined"
              label={suggestion}
              onClick={() => {
                setCommand(suggestion);
                const parsed = parseDungeonMasterCommand(save, suggestion);
                if (parsed.status === "matched") dispatch(parsed.intent);
                else if ("message" in parsed) {
                  setFeedback(parsed.message);
                  setFeedbackError(true);
                }
                setCommand("");
              }}
            />
          ))}
        </Stack>
        {feedback && <Alert severity={feedbackError ? "warning" : "info"} variant="outlined" sx={{ mt: 1.5 }}>{feedback}</Alert>}
      </Paper>

      {!save.combat && (
      <Grid container spacing={2}>
        <Grid size={{ xs: 12 }}>
          <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
              <MuiTypography component="h2" variant="h6">Jianghu route map</MuiTypography>
              <Button size="small" startIcon={<MapRounded />} onClick={onOpenMap}>Full map</Button>
            </Stack>
            <Box role="group" aria-label="Connected Jianghu locations" sx={{
              position: "relative",
              width: "100%",
              aspectRatio: "16 / 9",
              minHeight: 190,
              borderRadius: 2,
              overflow: "hidden",
              backgroundColor: "var(--atom-art-map)",
              backgroundImage: "var(--atom-art-world-map-background)",
            }}>
              {(Object.keys(places) as Place[]).flatMap((from) => places[from].links.filter((to) => from < to).map((to) => [from, to] as const)).map(([from, to]) => {
                const a = MAP_POSITIONS[from];
                const b = MAP_POSITIONS[to];
                return <Box key={from + to} aria-hidden="true" sx={{
                  position: "absolute",
                  left: a.x + "%",
                  top: a.y + "%",
                  width: (Math.hypot((b.x - a.x) * 10, (b.y - a.y) * 6.45) / 10) + "%",
                  borderTop: "1px dashed var(--atom-art-world-route-muted)",
                  transformOrigin: "0 0",
                  transform: "rotate(" + Math.atan2((b.y - a.y) * 6.45, (b.x - a.x) * 10) + "rad)",
                }} />;
              })}
              {(Object.keys(places) as Place[]).map((id) => {
                const active = id === save.place;
                const reachable = availableRoutes.has(id);
                const position = MAP_POSITIONS[id];
                return (
                  <Button
                    key={id}
                    size="small"
                    aria-label={position.short}
                    disabled={disabled || active || !reachable || !!save.combat}
                    onClick={() => dispatch({ type: "travel", place: id })}
                    variant={active ? "contained" : "outlined"}
                    sx={{
                      position: "absolute",
                      left: position.x + "%",
                      top: position.y + "%",
                      transform: "translate(-50%,-50%)",
                      minWidth: 0,
                      minHeight: 44,
                      px: { xs: 0.45, sm: 0.75 },
                      py: 0.3,
                      borderRadius: 1.25,
                      whiteSpace: "nowrap",
                      fontSize: { xs: 8, sm: 9 },
                      lineHeight: 1.1,
                      bgcolor: active ? "primary.main" : "var(--atom-art-marker-surface)",
                      color: active ? "primary.contrastText" : "text.primary",
                      borderColor: active ? "primary.main" : "var(--atom-border-strong)",
                      "&.Mui-disabled": { opacity: 1, color: active ? "primary.contrastText" : "text.disabled" },
                    }}
                  >
                    {MAP_POSITIONS[id].short}
                  </Button>
                );
              })}
            </Box>
            <Stack direction="row" sx={{ flexWrap: "wrap" }} gap={0.75} mt={1}>
              <Chip size="small" color="primary" label="You are here" />
              <Chip size="small" variant="outlined" label="Connected route" />
              <Chip size="small" variant="outlined" label="Not reachable yet" sx={{ color: "text.secondary" }} />
            </Stack>
            {scene.connectedPlaces.length > 0 && (
              <Stack direction="row" sx={{ flexWrap: "wrap" }} gap={1} mt={1.5}>
                {scene.connectedPlaces.map((place) => (
                  <Button key={place.id} size="small" variant="outlined" onClick={() => dispatch({ type: "travel", place: place.id })} disabled={disabled || !!save.combat}>
                    {place.name}
                  </Button>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Paper variant="outlined" sx={{ p: { xs: 1.75, sm: 2 } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <MuiTypography component="h2" variant="h6">People here</MuiTypography>
              <Chip size="small" label={scene.visibleNpcs.length + " present"} />
            </Stack>
            {scene.visibleNpcs.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>No one is close enough to speak with at this hour.</Typography>
            ) : (
              <Stack spacing={1} sx={{ mt: 1.5 }}>
                {scene.visibleNpcs.map((person) => {
                  const display = npcDisplay(person);
                  return (
                    <Box key={person.id} sx={{ py: 1, borderTop: "1px solid", borderColor: "divider" }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography fontWeight={700}>{display.name}</Typography>
                          <Typography variant="caption" color="text.secondary">{display.occupation} · {display.faction}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>Affinity {person.affinity} · Trust {person.trust} · Mood {person.mood}</Typography>
                        </Box>
                        <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end" }} gap={0.5}>
                          <Button size="small" variant="contained" disabled={disabled || !!save.combat} onClick={() => openDialogue(person)}>Talk</Button>
                          {!person.knownName && (
                            <Button
                              size="small"
                              variant="outlined"
                              disabled={disabled || !!save.combat || save.flags.includes("npc-name-attempted:" + person.id + ":" + save.day)}
                              onClick={() => identifyNpc(person, "name")}
                            >
                              Learn name · Persuasion
                            </Button>
                          )}
                          {!person.knownOccupation && (
                            <Button
                              size="small"
                              variant="outlined"
                              disabled={disabled || !!save.combat || save.flags.includes("npc-occupation-attempted:" + person.id + ":" + save.day)}
                              onClick={() => identifyNpc(person, "occupation")}
                            >
                              Discover occupation · Insight
                            </Button>
                          )}
                        </Stack>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>
      )}

      {save.place === "market" && <MarketServicesPanel save={save} onResult={(result) => applyResult(result)} disabled={disabled} />}

      <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <MuiTypography component="h2" variant="h6">What the Jianghu remembers</MuiTypography>
          <Typography variant="caption" color="text.secondary">Saved chronicle</Typography>
        </Stack>
        {scene.memories.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Your journey has only just begun. Important choices and encounters will be recorded here.</Typography>
        ) : (
          <Stack spacing={1.25} sx={{ mt: 1 }}>
            {scene.memories.slice(0, 3).map((memory) => (
              <Box key={memory.id}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip size="small" variant="outlined" label={"Day " + memory.day} />
                  <Typography variant="subtitle2" fontWeight={700}>{memory.title}</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{memory.text}</Typography>
              </Box>
            ))}
          </Stack>
        )}
      </Paper>

      

      {dialogue && (
        <NpcConversation
          save={save}
          npcId={dialogue.npcId}
          npcName={dialogue.name}
          role={dialogue.occupation}
          initialMessage={dialogue.initialMessage}
          onClose={() => setDialogue(null)}
          onAction={(result) => applyResult(result)}
        />
      )}
    </Stack>
  );
}
