"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControl,
  InputLabel,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  DEFAULT_ABILITY_SCORES,
  getAbilityModifiers,
  type AbilityKey,
  type AbilityScores,
  type CharacterRecord,
  type SkillKey,
  SKILL_KEYS,
  SKILL_LABELS,
} from "@/game/character/types";
import type { DiceRollRecord } from "@/game/rules/dice/types";
import type { D20TestKind } from "@/game/rules/d20/types";
import { deriveCharacterStats } from "@/game/character/derived-stats";
import { getExperienceProgress } from "@/game/character/progression";
import { getPointBuyCost, POINT_BUY_BUDGET } from "@/game/character/creation";
import type { D20TestRecord } from "@/game/rules/d20/schema";
import { WEAPON_CATALOG, WEAPON_IDS, type WeaponAttackRecord, type WeaponId } from "@/game/rules/combat/weapons";
import { CHARACTER_CONDITION_IDS, getConditionEffects, type CharacterCondition, type CharacterConditionId } from "@/game/rules/conditions";
import type { HitDie } from "@/game/character/health";
import { MARTIAL_PATH_CATALOG, MARTIAL_PATH_IDS, getMartialPathDefinition, type MartialPathId } from "@/game/character/martial-paths";
import { EquipmentManager } from "@/components/game/EquipmentManager";

type CharacterListResponse = { characters: CharacterRecord[]; error?: string };
type CharacterResponse = { character?: CharacterRecord; error?: string };
type RollResponse = { roll?: DiceRollRecord; error?: string };
type D20TestResponse = { check?: D20TestRecord; error?: string };
type D20TestListResponse = { checks: D20TestRecord[]; error?: string };
type WeaponAttackResponse = { attack?: WeaponAttackRecord; error?: string };
type WeaponAttackListResponse = { attacks: WeaponAttackRecord[]; error?: string };
type CharacterConditionListResponse = { conditions: CharacterCondition[]; error?: string };
type CharacterConditionResponse = { condition?: CharacterCondition; error?: string };
type CharacterHealthView = {
  characterId: string;
  hitDie: HitDie;
  maxHitPoints: number;
  currentHitPoints: number;
  hitDiceRemaining: number;
  updatedAt: string;
};
type CharacterHealthEventView = {
  id: string;
  characterId: string;
  eventType: "damage" | "healing" | "short-rest" | "long-rest";
  amount: number;
  appliedHpChange: number;
  previousHitPoints: number;
  currentHitPoints: number;
  hitDiceDelta: number;
  remainingHitDice: number;
  source: string | null;
  createdAt: string;
};
type CharacterHealthResponse = {
  health?: CharacterHealthView;
  events?: CharacterHealthEventView[];
  event?: CharacterHealthEventView;
  error?: string;
};

function formatModifier(value: number): string {
  return (value >= 0 ? "+" : "") + String(value);
}

type DiceRollTermView =
  | {
      kind: "dice";
      sign: 1 | -1;
      count: number;
      sides: number;
      keep?: { mode: "highest" | "lowest"; count: number };
      dice: Array<{ face: number; kept: boolean }>;
    }
  | { kind: "modifier"; sign: 1 | -1; value: number };

function formatRollTerm(term: DiceRollTermView): string {
  if (term.kind === "modifier") {
    return (term.sign > 0 ? "+" : "-") + String(term.value);
  }
  const keepText = term.keep
    ? "k" + (term.keep.mode === "highest" ? "h" : "l") + String(term.keep.count)
    : "";
  const faces = term.dice.map((die) => String(die.face) + (die.kept ? "" : " (dropped)")).join(", ");
  return (term.sign < 0 ? "-" : "") + String(term.count) + "d" + String(term.sides) + keepText + ": [" + faces + "]";
}

type CharacterManagerProps = {
  initialCharacters: CharacterRecord[];
};

export function CharacterManager({ initialCharacters }: CharacterManagerProps) {
  const [characters, setCharacters] = useState<CharacterRecord[]>(initialCharacters);
  const [activeCharacter, setActiveCharacter] = useState<CharacterRecord | null>(null);
  const [characterName, setCharacterName] = useState("");
  const [martialPath, setMartialPath] = useState<MartialPathId>("Wanderer");
  const [hitDie, setHitDie] = useState<HitDie>(MARTIAL_PATH_CATALOG.Wanderer.hitDie);
  const [abilityScores, setAbilityScores] = useState<AbilityScores>({ ...DEFAULT_ABILITY_SCORES });
  const [skillProficiencies, setSkillProficiencies] = useState<SkillKey[]>([...MARTIAL_PATH_CATALOG.Wanderer.skillProficiencies]);
  const [expertiseSkills, setExpertiseSkills] = useState<SkillKey[]>([]);
  const [savingThrowProficiencies, setSavingThrowProficiencies] = useState<AbilityKey[]>([...MARTIAL_PATH_CATALOG.Wanderer.savingThrowProficiencies]);
  const [weaponProficiencies, setWeaponProficiencies] = useState<WeaponId[]>([...MARTIAL_PATH_CATALOG.Wanderer.weaponProficiencies]);
  const [loadingCharacters, setLoadingCharacters] = useState(false);
  const [savingCharacter, setSavingCharacter] = useState(false);
  const [characterError, setCharacterError] = useState("");
  const [characterMessage, setCharacterMessage] = useState("");

  const [diceExpression, setDiceExpression] = useState("1d20");
  const [rolling, setRolling] = useState(false);
  const [diceError, setDiceError] = useState("");
  const [diceResult, setDiceResult] = useState<DiceRollRecord | null>(null);

  const [testKind, setTestKind] = useState<D20TestKind>("ability-check");
  const [testAbility, setTestAbility] = useState<AbilityKey>("physicalPower");
  const [testSkill, setTestSkill] = useState<SkillKey | "none">("none");
  const [testMode, setTestMode] = useState<"normal" | "advantage" | "disadvantage">("normal");
  const [testTarget, setTestTarget] = useState("12");
  const [testWeapon, setTestWeapon] = useState("unarmed");
  const [testPending, setTestPending] = useState(false);
  const [testError, setTestError] = useState("");
  const [testResult, setTestResult] = useState<D20TestRecord | null>(null);
  const [testHistoryState, setTestHistoryState] = useState<{
    characterId: string;
    checks: D20TestRecord[];
  } | null>(null);
  const [historyErrorState, setHistoryErrorState] = useState<{
    characterId: string;
    message: string;
  } | null>(null);
  const [weaponAttackPending, setWeaponAttackPending] = useState(false);
  const [weaponAttackError, setWeaponAttackError] = useState("");
  const [weaponAttackResult, setWeaponAttackResult] = useState<WeaponAttackRecord | null>(null);
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponId>("straight-sword");
  const [weaponTargetDefense, setWeaponTargetDefense] = useState("12");
  const [weaponTargetDistance, setWeaponTargetDistance] = useState("5");
  const [weaponGrip, setWeaponGrip] = useState<"one-handed" | "two-handed">("one-handed");
  const [weaponAttackHistoryState, setWeaponAttackHistoryState] = useState<{ characterId: string; attacks: WeaponAttackRecord[] } | null>(null);
  const [weaponHistoryErrorState, setWeaponHistoryErrorState] = useState<{ characterId: string; message: string } | null>(null);
  const [conditionState, setConditionState] = useState<{ characterId: string; items: CharacterCondition[] } | null>(null);
  const [conditionErrorState, setConditionErrorState] = useState<{ characterId: string; message: string } | null>(null);
  const [selectedCondition, setSelectedCondition] = useState<CharacterConditionId>("poisoned");
  const [conditionDuration, setConditionDuration] = useState<"timed" | "until-removed">("timed");
  const [conditionTurns, setConditionTurns] = useState("2");
  const [conditionPending, setConditionPending] = useState(false);
  const [conditionActionError, setConditionActionError] = useState("");
  const [conditionActionMessage, setConditionActionMessage] = useState("");
  const [healthState, setHealthState] = useState<{
    characterId: string;
    health: CharacterHealthView;
    events: CharacterHealthEventView[];
  } | null>(null);
  const [healthErrorState, setHealthErrorState] = useState<{ characterId: string; message: string } | null>(null);
  const [healthAmount, setHealthAmount] = useState("3");
  const [hitDiceToSpend, setHitDiceToSpend] = useState("1");
  const [healthActionPending, setHealthActionPending] = useState(false);
  const [healthActionError, setHealthActionError] = useState("");
  const [healthActionMessage, setHealthActionMessage] = useState("");
  const activeCharacterId = activeCharacter?.id;
  const testHistory = activeCharacterId && testHistoryState?.characterId === activeCharacterId
    ? testHistoryState.checks
    : [];
  const historyError = activeCharacterId && historyErrorState?.characterId === activeCharacterId
    ? historyErrorState.message
    : "";
  const historyLoading = Boolean(
    activeCharacterId &&
    testHistoryState?.characterId !== activeCharacterId &&
    historyErrorState?.characterId !== activeCharacterId,
  );
  const weaponAttackHistory = activeCharacterId && weaponAttackHistoryState?.characterId === activeCharacterId
    ? weaponAttackHistoryState.attacks
    : [];
  const weaponHistoryError = activeCharacterId && weaponHistoryErrorState?.characterId === activeCharacterId
    ? weaponHistoryErrorState.message
    : "";
  const weaponHistoryLoading = Boolean(activeCharacterId && weaponAttackHistoryState?.characterId !== activeCharacterId && weaponHistoryErrorState?.characterId !== activeCharacterId);
  const activeConditions = activeCharacterId && conditionState?.characterId === activeCharacterId
    ? conditionState.items
    : [];
  const conditionError = activeCharacterId && conditionErrorState?.characterId === activeCharacterId
    ? conditionErrorState.message
    : "";
  const conditionLoading = Boolean(activeCharacterId && conditionState?.characterId !== activeCharacterId && conditionErrorState?.characterId !== activeCharacterId);
  const characterHealth = activeCharacterId && healthState?.characterId === activeCharacterId
    ? healthState.health
    : null;
  const healthEvents = activeCharacterId && healthState?.characterId === activeCharacterId
    ? healthState.events
    : [];
  const healthError = activeCharacterId && healthErrorState?.characterId === activeCharacterId
    ? healthErrorState.message
    : "";
  const healthLoading = Boolean(activeCharacterId && healthState?.characterId !== activeCharacterId && healthErrorState?.characterId !== activeCharacterId);
  const conditionEffects = getConditionEffects(
    activeConditions.map((item) => item.condition),
    "attack-roll",
    activeCharacter?.abilityScores.physicalPower === undefined ? undefined : "physicalPower",
  );

  useEffect(() => {
    if (!activeCharacterId) return;

    const controller = new AbortController();

    void (async () => {
      try {
        const response = await fetch(
          "/api/rules/d20-test?characterId=" + encodeURIComponent(activeCharacterId),
          { cache: "no-store", signal: controller.signal },
        );
        const body = (await response.json()) as D20TestListResponse;
        if (!response.ok) {
          throw new Error(body.error ?? "Unable to load rules history.");
        }
        setTestHistoryState({ characterId: activeCharacterId, checks: body.checks });
        setHistoryErrorState((current) =>
          current?.characterId === activeCharacterId ? null : current,
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        setHistoryErrorState({
          characterId: activeCharacterId,
          message: error instanceof Error ? error.message : "Unable to load rules history.",
        });
      }
    })();

    return () => controller.abort();
  }, [activeCharacterId]);

  useEffect(() => {
    if (!activeCharacterId) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(
          "/api/combat/weapon-attack?characterId=" + encodeURIComponent(activeCharacterId),
          { cache: "no-store", signal: controller.signal },
        );
        const body = (await response.json()) as WeaponAttackListResponse;
        if (!response.ok) throw new Error(body.error ?? "Unable to load combat history.");
        setWeaponAttackHistoryState({ characterId: activeCharacterId, attacks: body.attacks });
        setWeaponHistoryErrorState((current) =>
          current?.characterId === activeCharacterId ? null : current,
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        setWeaponHistoryErrorState({
          characterId: activeCharacterId,
          message: error instanceof Error ? error.message : "Unable to load combat history.",
        });
      }
    })();
    return () => controller.abort();
  }, [activeCharacterId]);

  useEffect(() => {
    if (!activeCharacterId) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(
          "/api/characters/" + encodeURIComponent(activeCharacterId) + "/conditions",
          { cache: "no-store", signal: controller.signal },
        );
        const body = (await response.json()) as CharacterConditionListResponse;
        if (!response.ok) throw new Error(body.error ?? "Unable to load conditions.");
        setConditionState({ characterId: activeCharacterId, items: body.conditions });
        setConditionErrorState((current) =>
          current?.characterId === activeCharacterId ? null : current,
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        setConditionErrorState({
          characterId: activeCharacterId,
          message: error instanceof Error ? error.message : "Unable to load conditions.",
        });
      }
    })();
    return () => controller.abort();
  }, [activeCharacterId]);

  useEffect(() => {
    if (!activeCharacterId) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(
          "/api/characters/" + encodeURIComponent(activeCharacterId) + "/health",
          { cache: "no-store", signal: controller.signal },
        );
        const body = (await response.json()) as CharacterHealthResponse;
        if (!response.ok || !body.health) throw new Error(body.error ?? "Unable to load character health.");
        setHealthState({
          characterId: activeCharacterId,
          health: body.health,
          events: body.events ?? [],
        });
        setHealthErrorState((current) =>
          current?.characterId === activeCharacterId ? null : current,
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        setHealthErrorState({
          characterId: activeCharacterId,
          message: error instanceof Error ? error.message : "Unable to load character health.",
        });
      }
    })();
    return () => controller.abort();
  }, [activeCharacterId]);

  async function refreshCharacters() {
    setLoadingCharacters(true);
    setCharacterError("");
    try {
      const response = await fetch("/api/characters", { cache: "no-store" });
      const body = (await response.json()) as CharacterListResponse;
      if (!response.ok) throw new Error(body.error ?? "Unable to load characters.");
      setCharacters(body.characters);
    } catch (error) {
      setCharacterError(error instanceof Error ? error.message : "Unable to load characters.");
    } finally {
      setLoadingCharacters(false);
    }
  }

  async function handleCreateCharacter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingCharacter(true);
    setCharacterError("");
    setCharacterMessage("");
    try {
      const response = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: characterName,
          martialPath,
          hitDie,
          abilityScores,
          skillProficiencies,
          expertiseSkills,
          savingThrowProficiencies,
          weaponProficiencies,
        }),
      });
      const body = (await response.json()) as CharacterResponse;
      if (!response.ok || !body.character) throw new Error(body.error ?? "Character could not be saved.");
      setActiveCharacter(body.character);
      setCharacterMessage("Character saved to the local world.");
      setCharacterName("");
      await refreshCharacters();
    } catch (error) {
      setCharacterError(error instanceof Error ? error.message : "Character could not be saved.");
    } finally {
      setSavingCharacter(false);
    }
  }

  async function handleLoadCharacter(id: string) {
    setCharacterError("");
    setCharacterMessage("");
    try {
      const response = await fetch("/api/characters/" + encodeURIComponent(id), { cache: "no-store" });
      const body = (await response.json()) as CharacterResponse;
      if (!response.ok || !body.character) throw new Error(body.error ?? "Character could not be loaded.");
      setActiveCharacter(body.character);
      setCharacterMessage("Loaded " + body.character.name + " from local SQLite.");
    } catch (error) {
      setCharacterError(error instanceof Error ? error.message : "Character could not be loaded.");
    }
  }

  const pointBuyCost = getPointBuyCost(abilityScores);
  const pointBuyValid = pointBuyCost !== null && pointBuyCost <= POINT_BUY_BUDGET;

  async function handleRoll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRolling(true);
    setDiceError("");
    setDiceResult(null);
    try {
      const response = await fetch("/api/dice/roll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expression: diceExpression,
          context: activeCharacter
            ? { actorId: activeCharacter.id, purpose: "M1 workspace test" }
            : { purpose: "M1 workspace test" },
        }),
      });
      const body = (await response.json()) as RollResponse;
      if (!response.ok || !body.roll) throw new Error(body.error ?? "Dice expression could not be rolled.");
      setDiceResult(body.roll);
    } catch (error) {
      setDiceError(error instanceof Error ? error.message : "Dice expression could not be rolled.");
    } finally {
      setRolling(false);
    }
  }

  async function handleHealthAction(action: "damage" | "healing" | "short-rest" | "long-rest") {
    if (!activeCharacter) return;
    const amount = Number(healthAmount);
    const hitDice = Number(hitDiceToSpend);
    if ((action === "damage" || action === "healing") &&
        (!Number.isInteger(amount) || amount < 1 || amount > 100_000)) {
      setHealthActionError("HP amount must be a whole number from 1 to 100,000.");
      return;
    }
    if (action === "short-rest" &&
        (!Number.isInteger(hitDice) || hitDice < 1 || hitDice > 20)) {
      setHealthActionError("Hit Dice to spend must be a whole number from 1 to 20.");
      return;
    }

    setHealthActionPending(true);
    setHealthActionError("");
    setHealthActionMessage("");
    try {
      const payload: Record<string, unknown> = { action };
      if (action === "damage" || action === "healing") {
        payload.amount = amount;
        payload.source = "player action";
      }
      if (action === "short-rest") payload.hitDiceToSpend = hitDice;

      const response = await fetch(
        "/api/characters/" + encodeURIComponent(activeCharacter.id) + "/health",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const body = (await response.json()) as CharacterHealthResponse;
      if (!response.ok || !body.health) throw new Error(body.error ?? "Health action could not be resolved.");
      setHealthState((current) => ({
        characterId: activeCharacter.id,
        health: body.health!,
        events: [
          ...(body.event ? [body.event] : []),
          ...(current?.characterId === activeCharacter.id ? current.events : []),
        ].slice(0, 50),
      }));
      setHealthErrorState((current) =>
        current?.characterId === activeCharacter.id ? null : current,
      );
      setHealthActionMessage(
        action === "damage" ? "Damage applied."
          : action === "healing" ? "Healing applied."
            : action === "short-rest" ? "Short rest completed."
              : "Long rest completed.",
      );
    } catch (error) {
      setHealthActionError(error instanceof Error ? error.message : "Health action could not be resolved.");
    } finally {
      setHealthActionPending(false);
    }
  }

  async function handleApplyCondition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeCharacter) return;
    const remainingTurns = conditionDuration === "timed" ? Number(conditionTurns) : null;
    if (remainingTurns !== null && (!Number.isInteger(remainingTurns) || remainingTurns < 1 || remainingTurns > 1000)) {
      setConditionActionError("Duration must be a whole number from 1 to 1,000 turns.");
      return;
    }
    setConditionPending(true);
    setConditionActionError("");
    setConditionActionMessage("");
    try {
      const response = await fetch("/api/characters/" + encodeURIComponent(activeCharacter.id) + "/conditions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ condition: selectedCondition, remainingTurns }),
      });
      const body = (await response.json()) as CharacterConditionResponse;
      if (!response.ok || !body.condition) throw new Error(body.error ?? "Condition could not be applied.");
      setConditionState((current) => ({
        characterId: activeCharacter.id,
        items: [
          body.condition!,
          ...(current?.characterId === activeCharacter.id ? current.items : [])
            .filter((item) => item.condition !== body.condition!.condition),
        ],
      }));
      setConditionActionMessage("Applied " + body.condition.condition + " to " + activeCharacter.name + ".");
    } catch (error) {
      setConditionActionError(error instanceof Error ? error.message : "Condition could not be applied.");
    } finally {
      setConditionPending(false);
    }
  }

  async function handleRemoveCondition(conditionId: string) {
    if (!activeCharacter) return;
    setConditionPending(true);
    setConditionActionError("");
    setConditionActionMessage("");
    try {
      const response = await fetch(
        "/api/characters/" + encodeURIComponent(activeCharacter.id) +
          "/conditions?conditionId=" + encodeURIComponent(conditionId),
        { method: "DELETE" },
      );
      const body = (await response.json()) as { removed?: boolean; error?: string };
      if (!response.ok || !body.removed) throw new Error(body.error ?? "Condition could not be removed.");
      setConditionState((current) => ({
        characterId: activeCharacter.id,
        items: (current?.characterId === activeCharacter.id ? current.items : [])
          .filter((item) => item.id !== conditionId),
      }));
      setConditionActionMessage("Condition removed.");
    } catch (error) {
      setConditionActionError(error instanceof Error ? error.message : "Condition could not be removed.");
    } finally {
      setConditionPending(false);
    }
  }

  async function handleAdvanceConditionTurn() {
    if (!activeCharacter) return;
    setConditionPending(true);
    setConditionActionError("");
    setConditionActionMessage("");
    try {
      const response = await fetch(
        "/api/characters/" + encodeURIComponent(activeCharacter.id) + "/conditions",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "advance-turn" }),
        },
      );
      const body = (await response.json()) as CharacterConditionListResponse;
      if (!response.ok) throw new Error(body.error ?? "Actor turn could not be advanced.");
      setConditionState({ characterId: activeCharacter.id, items: body.conditions });
      setConditionActionMessage("Actor turn advanced. Timed conditions were updated.");
    } catch (error) {
      setConditionActionError(error instanceof Error ? error.message : "Actor turn could not be advanced.");
    } finally {
      setConditionPending(false);
    }
  }

  async function handleWeaponAttack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeCharacter) {
      setWeaponAttackError("Load or create a character before attacking.");
      return;
    }
    const targetDefense = Number(weaponTargetDefense);
    const targetDistance = Number(weaponTargetDistance);
    if (!Number.isInteger(targetDistance) || targetDistance < 0 || targetDistance > 100_000) {
      setWeaponAttackError("Target distance must be a whole number from 0 to 100,000 feet.");
      return;
    }
    if (!Number.isInteger(targetDefense) || targetDefense < 1 || targetDefense > 1_000_000) {
      setWeaponAttackError("Target defense must be a whole number of at least 1.");
      return;
    }
    setWeaponAttackPending(true);
    setWeaponAttackError("");
    setWeaponAttackResult(null);
    try {
      const response = await fetch("/api/combat/weapon-attack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: activeCharacter.id,
          weaponId: selectedWeapon,
          targetDefense,
          targetDistance,
          grip: weaponGrip,
          mode: testMode,
        }),
      });
      const body = (await response.json()) as WeaponAttackResponse;
      if (!response.ok || !body.attack) throw new Error(body.error ?? "Weapon attack could not be resolved.");
      setWeaponAttackResult(body.attack);
      setWeaponAttackHistoryState((current) => ({
        characterId: activeCharacter.id,
        attacks: [body.attack!, ...(current?.characterId === activeCharacter.id ? current.attacks : [])
          .filter((entry) => entry.id !== body.attack!.id)].slice(0, 20),
      }));
      setWeaponHistoryErrorState((current) =>
        current?.characterId === activeCharacter.id ? null : current,
      );
    } catch (error) {
      setWeaponAttackError(error instanceof Error ? error.message : "Weapon attack could not be resolved.");
    } finally {
      setWeaponAttackPending(false);
    }
  }

  async function handleD20Test(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeCharacter) {
      setTestError("Load or create a character before making a rules check.");
      return;
    }
    const targetNumber = Number(testTarget);
    if (!Number.isInteger(targetNumber) || targetNumber < 1 || targetNumber > 1_000_000) {
      setTestError("Target number must be a whole number of at least 1.");
      return;
    }

    setTestPending(true);
    setTestError("");
    setTestResult(null);
    try {
      const request: Record<string, unknown> = {
        characterId: activeCharacter.id,
        kind: testKind,
        targetNumber,
        mode: testMode,
      };
      if (testKind === "ability-check" && testSkill !== "none") {
        request.skill = testSkill;
      } else {
        request.ability = testAbility;
      }
      if (testKind === "attack-roll") request.weaponKey = testWeapon;

      const response = await fetch("/api/rules/d20-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      const body = (await response.json()) as D20TestResponse;
      if (!response.ok || !body.check) throw new Error(body.error ?? "Rules check could not be resolved.");
      setTestResult(body.check);
      setTestHistoryState((current) => ({
        characterId: activeCharacter.id,
        checks: [
          body.check!,
          ...(current?.characterId === activeCharacter.id ? current.checks : [])
            .filter((entry) => entry.id !== body.check!.id),
        ].slice(0, 20),
      }));
      setHistoryErrorState((current) =>
        current?.characterId === activeCharacter.id ? null : current,
      );
    } catch (error) {
      setTestError(error instanceof Error ? error.message : "Rules check could not be resolved.");
    } finally {
      setTestPending(false);
    }
  }

  return (
    <Stack spacing={3}>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Create character</Typography>
          <Typography color="text.secondary" variant="body2">
            Characters are stored in the local SQLite save database. All six starting attributes default to 10.
          </Typography>
          <Stack component="form" spacing={2} onSubmit={handleCreateCharacter}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Character name"
                value={characterName}
                onChange={(event) => setCharacterName(event.target.value)}
                required
                fullWidth
                slotProps={{ htmlInput: { maxLength: 40 } }}
              />
              <FormControl fullWidth size="small">
                <InputLabel id="martial-path-label">Martial path</InputLabel>
                <Select
                  labelId="martial-path-label"
                  label="Martial path"
                  value={martialPath}
                  onChange={(event) => {
                    const selected = getMartialPathDefinition(event.target.value);
                    setMartialPath(selected.id);
                    setHitDie(selected.hitDie);
                    setSkillProficiencies([...selected.skillProficiencies]);
                    setExpertiseSkills([]);
                    setSavingThrowProficiencies([...selected.savingThrowProficiencies]);
                    setWeaponProficiencies([...selected.weaponProficiencies]);
                  }}
                >
                  {MARTIAL_PATH_IDS.map((pathId) => (
                    <MenuItem key={pathId} value={pathId}>{pathId}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            <Typography color="text.secondary" variant="body2">
              {getMartialPathDefinition(martialPath).description} Hit Die: d{getMartialPathDefinition(martialPath).hitDie}. Changing path resets its starting training package; individual proficiencies remain editable.
            </Typography>
            <Typography color="text.secondary" variant="caption">
              {getMartialPathDefinition(martialPath).trainingSource} {getMartialPathDefinition(martialPath).hitDieSource} {getMartialPathDefinition(martialPath).progressionSource}
            </Typography>
            <FormControl fullWidth size="small">
              <InputLabel id="training-hit-die-label">Training Hit Die</InputLabel>
              <Select
                labelId="training-hit-die-label"
                label="Training Hit Die"
                value={hitDie}
                onChange={(event) => setHitDie(Number(event.target.value) as HitDie)}
              >
                {[6, 8, 10, 12].map((die) => (
                  <MenuItem key={die} value={die}>d{die}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Typography variant="subtitle2">Training and proficiencies</Typography>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <FormControl fullWidth size="small">
                <InputLabel id="skill-proficiency-label">Skill proficiencies</InputLabel>
                <Select
                  labelId="skill-proficiency-label"
                  multiple
                  value={skillProficiencies}
                  label="Skill proficiencies"
                  onChange={(event) => {
                    const value = event.target.value;
                    const selected = (typeof value === "string" ? value.split(",") : value) as SkillKey[];
                    setSkillProficiencies(selected);
                    setExpertiseSkills((current) => current.filter((skill) => selected.includes(skill)));
                  }}
                  renderValue={(selected) => selected.map((skill) => SKILL_LABELS[skill as SkillKey]).join(", ")}
                >
                  {SKILL_KEYS.map((skill) => (
                    <MenuItem key={skill} value={skill}>{SKILL_LABELS[skill]}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth size="small">
                <InputLabel id="expertise-label">Expertise</InputLabel>
                <Select
                  labelId="expertise-label"
                  multiple
                  value={expertiseSkills}
                  label="Expertise"
                  onChange={(event) => {
                    const value = event.target.value;
                    setExpertiseSkills((typeof value === "string" ? value.split(",") : value) as SkillKey[]);
                  }}
                  renderValue={(selected) => selected.map((skill) => SKILL_LABELS[skill as SkillKey]).join(", ")}
                >
                  {skillProficiencies.map((skill) => (
                    <MenuItem key={skill} value={skill}>{SKILL_LABELS[skill]}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            <FormControl fullWidth size="small">
              <InputLabel id="saving-proficiency-label">Saving throw proficiencies</InputLabel>
              <Select
                labelId="saving-proficiency-label"
                multiple
                value={savingThrowProficiencies}
                label="Saving throw proficiencies"
                onChange={(event) => {
                  const value = event.target.value;
                  setSavingThrowProficiencies((typeof value === "string" ? value.split(",") : value) as AbilityKey[]);
                }}
                renderValue={(selected) => selected.map((key) => ABILITY_LABELS[key as AbilityKey]).join(", ")}
              >
                {ABILITY_KEYS.map((key) => (
                  <MenuItem key={key} value={key}>{ABILITY_LABELS[key]}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel id="weapon-proficiency-label">Weapon proficiencies</InputLabel>
              <Select
                labelId="weapon-proficiency-label"
                multiple
                value={weaponProficiencies}
                label="Weapon proficiencies"
                onChange={(event) => {
                  const value = event.target.value;
                  setWeaponProficiencies((typeof value === "string" ? value.split(",") : value) as WeaponId[]);
                }}
                renderValue={(selected) => selected.map((id) => WEAPON_CATALOG[id as WeaponId].name).join(", ")}
              >
                {WEAPON_IDS.map((id) => (
                  <MenuItem key={id} value={id}>{WEAPON_CATALOG[id].name}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
              <Typography variant="subtitle2">Attributes · Point buy</Typography>
              <Chip
                size="small"
                label={pointBuyCost === null
                  ? "Invalid score"
                  : pointBuyValid
                    ? pointBuyCost + " / " + POINT_BUY_BUDGET + " points"
                    : "Over budget"}
                color={pointBuyValid ? "default" : "error"}
              />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Each starting score must be 8–15. The same 27-point budget is enforced by the server.
            </Typography>
            <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
              {ABILITY_KEYS.map((key: AbilityKey) => (
                <TextField
                  key={key}
                  label={ABILITY_LABELS[key]}
                  type="number"
                  value={abilityScores[key]}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    setAbilityScores((current) => ({ ...current, [key]: value }));
                  }}
                  slotProps={{ htmlInput: { min: 1, max: 30, step: 1 } }}
                  size="small"
                  sx={{ minWidth: 145, flex: "1 1 145px" }}
                />
              ))}
            </Stack>
            <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
              <Button type="submit" variant="contained" disabled={savingCharacter || loadingCharacters || !pointBuyValid}>
                {savingCharacter ? "Saving..." : "Create character"}
              </Button>
            </Stack>
          </Stack>
          {characterError ? <Alert severity="error">{characterError}</Alert> : null}
          {characterMessage ? <Alert severity="success">{characterMessage}</Alert> : null}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="h5" component="h2">Saved characters</Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Chip size="small" label={String(characters.length) + " saved"} />
              <Button size="small" onClick={() => void refreshCharacters()} disabled={loadingCharacters}>
                Refresh
              </Button>
            </Stack>
          </Stack>
          {!loadingCharacters && characters.length === 0 ? (
            <Typography color="text.secondary">No characters saved yet.</Typography>
          ) : null}
          {characters.map((character) => (
            <Card key={character.id} variant="outlined" component="article">
              <CardContent>
                <Stack spacing={1}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between" }}>
                    <Stack spacing={0.5}>
                      <Typography variant="h6" component="h3">{character.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {character.martialPath} · Level {character.level} · {character.experience} XP
                      </Typography>
                    </Stack>
                    <Button variant="outlined" onClick={() => void handleLoadCharacter(character.id)}>
                      Load character
                    </Button>
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {ABILITY_KEYS.map((key) =>
                      ABILITY_LABELS[key] + " " + character.abilityScores[key] +
                      " (" + formatModifier(getAbilityModifiers(character.abilityScores)[key]) + ")"
                    ).join(" · ")}
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Paper>

      {activeCharacter ? (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={1}>
            <Typography variant="h5" component="h2">Active character: {activeCharacter.name}</Typography>
            <Typography color="text.secondary" variant="body2">
              {activeCharacter.martialPath} · Level {activeCharacter.level}
            </Typography>
            <Stack spacing={0.75}>
              <Typography variant="body2">
                {activeCharacter.experience.toLocaleString("en-US")} XP
                {getExperienceProgress(activeCharacter.experience).isMaxLevel
                  ? " · Maximum level"
                  : " · " + getExperienceProgress(activeCharacter.experience).experienceToNextLevel.toLocaleString("en-US") + " XP to next level"}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={getExperienceProgress(activeCharacter.experience).progressPercent}
                aria-label="Experience progress"
              />
            </Stack>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              <Chip label={"AC " + deriveCharacterStats(activeCharacter).armorClass} />
              <Chip label={"Initiative " + formatModifier(deriveCharacterStats(activeCharacter).initiativeModifier)} variant="outlined" />
              <Chip label={"Passive Perception " + deriveCharacterStats(activeCharacter).passivePerception} variant="outlined" />
              <Chip label={"Proficiency +" + deriveCharacterStats(activeCharacter).proficiencyBonus} variant="outlined" />
            </Stack>
            <Typography variant="body2">
              Modifiers: {ABILITY_KEYS.map((key) =>
                ABILITY_LABELS[key] + " " + formatModifier(getAbilityModifiers(activeCharacter.abilityScores)[key])
              ).join(" · ")}
            </Typography>
            <Divider />
            <Typography variant="subtitle2">Skill modifiers</Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
              {SKILL_KEYS.map((skill) => (
                <Chip
                  key={skill}
                  size="small"
                  variant="outlined"
                  label={SKILL_LABELS[skill] + " " + formatModifier(deriveCharacterStats(activeCharacter).skillModifiers[skill])}
                />
              ))}
            </Stack>
            <Typography variant="subtitle2">Saving throw modifiers</Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
              {ABILITY_KEYS.map((ability) => (
                <Chip
                  key={ability}
                  size="small"
                  variant="outlined"
                  label={ABILITY_LABELS[ability] + " " + formatModifier(deriveCharacterStats(activeCharacter).savingThrowModifiers[ability])}
                />
              ))}
            </Stack>
          </Stack>
        </Paper>
      ) : null}

      <Divider />

      {activeCharacter ? <EquipmentManager key={activeCharacter.id} characterId={activeCharacter.id} /> : null}

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Health and recovery</Typography>
          {!activeCharacter ? (
            <Alert severity="info">Load or create a character to view health and recovery.</Alert>
          ) : (
            <>
              {healthLoading ? <Typography color="text.secondary" variant="body2">Loading health…</Typography> : null}
              {healthError ? <Alert severity="error">{healthError}</Alert> : null}
              {characterHealth ? (
                <>
                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                    <Chip
                      label={"HP: " + characterHealth.currentHitPoints + " / " + characterHealth.maxHitPoints}
                      color={characterHealth.currentHitPoints === 0 ? "error" : "default"}
                    />
                    <Chip label={"Hit Die: d" + characterHealth.hitDie} variant="outlined" />
                    <Chip label={"Hit Dice remaining: " + characterHealth.hitDiceRemaining} variant="outlined" />
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={(characterHealth.currentHitPoints / characterHealth.maxHitPoints) * 100}
                    color={characterHealth.currentHitPoints === 0 ? "error" : "primary"}
                    aria-label="Current hit points"
                  />
                </>
              ) : null}
              {healthActionError ? <Alert severity="error">{healthActionError}</Alert> : null}
              {healthActionMessage ? <Alert severity="success">{healthActionMessage}</Alert> : null}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-end" } }}>
                <TextField
                  label="Health amount"
                  type="number"
                  value={healthAmount}
                  onChange={(event) => setHealthAmount(event.target.value)}
                  slotProps={{ htmlInput: { min: 1, max: 100000, step: 1 } }}
                  size="small"
                  fullWidth
                />
                <Button variant="outlined" color="error" disabled={healthActionPending || !characterHealth} onClick={() => void handleHealthAction("damage")}>
                  Take damage
                </Button>
                <Button variant="outlined" disabled={healthActionPending || !characterHealth} onClick={() => void handleHealthAction("healing")}>
                  Heal
                </Button>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-end" } }}>
                <TextField
                  label="Hit Dice to spend"
                  type="number"
                  value={hitDiceToSpend}
                  onChange={(event) => setHitDiceToSpend(event.target.value)}
                  slotProps={{ htmlInput: { min: 1, max: 20, step: 1 } }}
                  size="small"
                  fullWidth
                />
                <Button variant="outlined" disabled={healthActionPending || !characterHealth || characterHealth.hitDiceRemaining === 0 || characterHealth.currentHitPoints === 0} onClick={() => void handleHealthAction("short-rest")}>
                  Short rest
                </Button>
                <Button variant="contained" disabled={healthActionPending || !characterHealth} onClick={() => void handleHealthAction("long-rest")}>
                  Long rest
                </Button>
              </Stack>
              <Typography variant="subtitle2">Health event history</Typography>
              {healthEvents.length === 0 ? (
                <Typography color="text.secondary" variant="body2">No health events recorded.</Typography>
              ) : (
                <List disablePadding>
                  {healthEvents.map((event) => (
                    <ListItem key={event.id} divider disableGutters>
                      <ListItemText
                        primary={event.eventType.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
                        secondary={
                          (event.appliedHpChange > 0 ? "+" : "") + String(event.appliedHpChange) +
                          " HP · " + event.previousHitPoints + " → " + event.currentHitPoints +
                          " · Hit Dice " + (event.hitDiceDelta > 0 ? "+" : "") + event.hitDiceDelta
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </>
          )}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Character conditions</Typography>
          <Typography color="text.secondary" variant="body2">
            Conditions are saved to the local world. Timed conditions expire when this actor&apos;s turn is advanced.
            Their rule effects are applied by the server to applicable checks and attacks.
          </Typography>
          {!activeCharacter ? (
            <Alert severity="info">Load or create a character to manage conditions.</Alert>
          ) : (
            <>
              <Stack component="form" spacing={2} onSubmit={handleApplyCondition}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="condition-choice-label">Condition</InputLabel>
                    <Select
                      labelId="condition-choice-label"
                      label="Condition"
                      value={selectedCondition}
                      onChange={(event) => setSelectedCondition(event.target.value as CharacterConditionId)}
                    >
                      {CHARACTER_CONDITION_IDS.map((condition) => (
                        <MenuItem key={condition} value={condition}>
                          {condition.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth size="small">
                    <InputLabel id="condition-duration-label">Duration</InputLabel>
                    <Select
                      labelId="condition-duration-label"
                      label="Duration"
                      value={conditionDuration}
                      onChange={(event) => setConditionDuration(event.target.value as "timed" | "until-removed")}
                    >
                      <MenuItem value="timed">Timed by actor turns</MenuItem>
                      <MenuItem value="until-removed">Until removed</MenuItem>
                    </Select>
                  </FormControl>
                  {conditionDuration === "timed" ? (
                    <TextField
                      label="Turns"
                      type="number"
                      value={conditionTurns}
                      onChange={(event) => setConditionTurns(event.target.value)}
                      slotProps={{ htmlInput: { min: 1, max: 1000, step: 1 } }}
                      size="small"
                      fullWidth
                    />
                  ) : null}
                </Stack>
                <Button type="submit" variant="contained" disabled={conditionPending} sx={{ alignSelf: "flex-start" }}>
                  {conditionPending ? "Applying..." : "Apply condition"}
                </Button>
              </Stack>
              {conditionActionError ? <Alert severity="error">{conditionActionError}</Alert> : null}
              {conditionActionMessage ? <Alert severity="success">{conditionActionMessage}</Alert> : null}
              {conditionError ? <Alert severity="error">{conditionError}</Alert> : null}
              {conditionLoading ? <Typography color="text.secondary" variant="body2">Loading conditions…</Typography> : null}
              {!conditionLoading && !conditionError && activeConditions.length === 0 ? (
                <Typography color="text.secondary" variant="body2">No active conditions.</Typography>
              ) : null}
              {activeConditions.length > 0 ? (
                <List disablePadding>
                  {activeConditions.map((item) => (
                    <ListItem
                      key={item.id}
                      divider
                      disableGutters
                      secondaryAction={
                        <Button
                          size="small"
                          color="error"
                          disabled={conditionPending}
                          onClick={() => void handleRemoveCondition(item.id)}
                        >
                          Remove
                        </Button>
                      }
                    >
                      <ListItemText
                        primary={item.condition.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
                        secondary={item.remainingTurns === null ? "Until removed" : String(item.remainingTurns) + " actor turns remaining"}
                      />
                    </ListItem>
                  ))}
                </List>
              ) : null}
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                <Chip
                  label={conditionEffects.canAct ? "Can act" : "Cannot act"}
                  color={conditionEffects.canAct ? "success" : "error"}
                  variant="outlined"
                />
                <Chip
                  label={conditionEffects.movementMode === "none" ? "Cannot move" : conditionEffects.movementMode === "crawl" ? "Can crawl" : "Normal movement"}
                  variant="outlined"
                />
                {conditionEffects.rollMode !== "normal" ? (
                  <Chip label={"Attack " + conditionEffects.rollMode} color="warning" variant="outlined" />
                ) : null}
              </Stack>
              <Stack direction="row" sx={{ justifyContent: "flex-start" }}>
                <Button variant="outlined" onClick={() => void handleAdvanceConditionTurn()} disabled={conditionPending}>
                  Advance actor turn
                </Button>
              </Stack>
            </>
          )}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Weapon combat</Typography>
          <Typography color="text.secondary" variant="body2">
            Resolve an attack using the active character&apos;s attributes and saved weapon proficiency.
            Hits roll weapon damage automatically. Critical hits double damage dice, not flat modifiers.
          </Typography>
          {!activeCharacter ? (
            <Alert severity="info">Load or create a character to use weapon combat.</Alert>
          ) : (
            <Stack component="form" spacing={2} onSubmit={handleWeaponAttack}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <FormControl fullWidth size="small">
                  <InputLabel id="weapon-choice-label">Weapon</InputLabel>
                  <Select
                    labelId="weapon-choice-label"
                    label="Weapon"
                    value={selectedWeapon}
                    onChange={(event) => {
                      const nextWeapon = event.target.value as WeaponId;
                      setSelectedWeapon(nextWeapon);
                      setWeaponGrip(WEAPON_CATALOG[nextWeapon].properties.includes("two-handed") ? "two-handed" : "one-handed");
                    }}
                  >
                    {WEAPON_IDS.map((id) => (
                      <MenuItem key={id} value={id}>
                        {WEAPON_CATALOG[id].name} · {WEAPON_CATALOG[id].damageExpression}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Target distance (ft)"
                  type="number"
                  value={weaponTargetDistance}
                  onChange={(event) => setWeaponTargetDistance(event.target.value)}
                  slotProps={{ htmlInput: { min: 0, step: 1 } }}
                  size="small"
                  fullWidth
                />
                {WEAPON_CATALOG[selectedWeapon].properties.includes("versatile") ? (
                  <FormControl fullWidth size="small">
                    <InputLabel id="weapon-grip-label">Grip</InputLabel>
                    <Select labelId="weapon-grip-label" label="Grip" value={weaponGrip} onChange={(event) => setWeaponGrip(event.target.value as "one-handed" | "two-handed")}>
                      <MenuItem value="one-handed">One-handed · {WEAPON_CATALOG[selectedWeapon].damageExpression}</MenuItem>
                      <MenuItem value="two-handed">Two-handed · {WEAPON_CATALOG[selectedWeapon].versatileDamageExpression}</MenuItem>
                    </Select>
                  </FormControl>
                ) : null}
                <TextField
                  label="Target defense"
                  type="number"
                  value={weaponTargetDefense}
                  onChange={(event) => setWeaponTargetDefense(event.target.value)}
                  slotProps={{ htmlInput: { min: 1, step: 1 } }}
                  size="small"
                  fullWidth
                />
                <FormControl fullWidth size="small">
                  <InputLabel id="weapon-roll-mode-label">Roll mode</InputLabel>
                  <Select
                    labelId="weapon-roll-mode-label"
                    label="Roll mode"
                    value={testMode}
                    onChange={(event) => setTestMode(event.target.value as "normal" | "advantage" | "disadvantage")}
                  >
                    <MenuItem value="normal">Normal</MenuItem>
                    <MenuItem value="advantage">Advantage</MenuItem>
                    <MenuItem value="disadvantage">Disadvantage</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
              <Button type="submit" variant="contained" disabled={weaponAttackPending} sx={{ alignSelf: "flex-start" }}>
                {weaponAttackPending ? "Resolving attack..." : "Make weapon attack"}
              </Button>
              {weaponAttackError ? <Alert severity="error">{weaponAttackError}</Alert> : null}
              {weaponAttackResult ? (
                <Alert severity={weaponAttackResult.attack.result.success ? "success" : "warning"}>
                  <Stack spacing={0.5}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {weaponAttackResult.attack.result.criticalHit
                        ? "Critical hit"
                        : weaponAttackResult.attack.result.success
                          ? "Hit"
                          : "Miss"} · {weaponAttackResult.weaponName}
                    </Typography>
                    <Typography variant="body2">
                      Attack total {weaponAttackResult.attack.result.total} vs defense {weaponAttackResult.targetDefense}
                      {" · "}d20 {weaponAttackResult.attack.result.naturalRoll}
                      {weaponAttackResult.attackMode ? " · " + weaponAttackResult.attackMode : ""}
                      {weaponAttackResult.targetDistance !== undefined ? " · " + weaponAttackResult.targetDistance + " ft" : ""}
                    </Typography>
                    {weaponAttackResult.damage ? (
                      <Typography variant="body2">
                        Damage: {weaponAttackResult.damage.rolledExpression} = {weaponAttackResult.damage.roll.total}
                        {" · "}{WEAPON_CATALOG[weaponAttackResult.weaponId].damageType}
                      </Typography>
                    ) : null}
                    <Typography variant="caption" color="text.secondary">Combat event ID: {weaponAttackResult.id}</Typography>
                  </Stack>
                </Alert>
              ) : null}
            </Stack>
          )}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Recent combat history</Typography>
          {weaponHistoryLoading ? <Typography color="text.secondary" variant="body2">Loading combat history…</Typography> : null}
          {weaponHistoryError ? <Alert severity="error">{weaponHistoryError}</Alert> : null}
          {!weaponHistoryLoading && !weaponHistoryError && activeCharacter && weaponAttackHistory.length === 0 ? (
            <Typography color="text.secondary" variant="body2">No saved weapon attacks for this character yet.</Typography>
          ) : null}
          {activeCharacter ? (
            <List disablePadding>
              {weaponAttackHistory.map((attack) => (
                <ListItem key={attack.id} divider alignItems="flex-start" disableGutters>
                  <ListItemText
                    primary={(attack.attack.result.criticalHit ? "Critical hit" : attack.attack.result.success ? "Hit" : "Miss") + " · " + attack.weaponName}
                    secondary={
                      "Attack " + attack.attack.result.total + " vs " + attack.targetDefense +
                      (attack.damage ? " · Damage " + attack.damage.roll.total : " · No damage")
                    }
                  />
                </ListItem>
              ))}
            </List>
          ) : (
            <Alert severity="info">Load a character to view saved combat history.</Alert>
          )}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Rules checks</Typography>
          <Typography color="text.secondary" variant="body2">
            Ability checks, saving throws and attacks use the active character&apos;s saved ability scores and proficiencies.
            The server calculates the modifier and records the full roll and outcome in SQLite.
          </Typography>
          {!activeCharacter ? (
            <Alert severity="info">Load or create a character to use the rules engine.</Alert>
          ) : (
            <Stack component="form" spacing={2} onSubmit={handleD20Test}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <FormControl fullWidth size="small">
                  <InputLabel id="d20-kind-label">Test type</InputLabel>
                  <Select
                    labelId="d20-kind-label"
                    label="Test type"
                    value={testKind}
                    onChange={(event) => setTestKind(event.target.value as D20TestKind)}
                  >
                    <MenuItem value="ability-check">Ability check</MenuItem>
                    <MenuItem value="saving-throw">Saving throw</MenuItem>
                    <MenuItem value="attack-roll">Attack roll</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth size="small">
                  <InputLabel id="d20-ability-label">Ability</InputLabel>
                  <Select
                    labelId="d20-ability-label"
                    label="Ability"
                    value={testAbility}
                    onChange={(event) => setTestAbility(event.target.value as AbilityKey)}
                  >
                    {ABILITY_KEYS.map((key) => (
                      <MenuItem key={key} value={key}>{ABILITY_LABELS[key]}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
              {testKind === "ability-check" ? (
                <FormControl fullWidth size="small">
                  <InputLabel id="d20-skill-label">Skill (optional)</InputLabel>
                  <Select
                    labelId="d20-skill-label"
                    label="Skill (optional)"
                    value={testSkill}
                    onChange={(event) => setTestSkill(event.target.value as SkillKey | "none")}
                  >
                    <MenuItem value="none">Ability only</MenuItem>
                    {SKILL_KEYS.map((skill) => (
                      <MenuItem key={skill} value={skill}>{SKILL_LABELS[skill]}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : null}
              {testKind === "attack-roll" ? (
                <TextField
                  label="Weapon key"
                  value={testWeapon}
                  onChange={(event) => setTestWeapon(event.target.value)}
                  size="small"
                  fullWidth
                />
              ) : null}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label={testKind === "attack-roll" ? "Target defense" : "Difficulty class"}
                  type="number"
                  value={testTarget}
                  onChange={(event) => setTestTarget(event.target.value)}
                  slotProps={{ htmlInput: { min: 1, step: 1 } }}
                  size="small"
                  fullWidth
                />
                <FormControl fullWidth size="small">
                  <InputLabel id="d20-mode-label">Roll mode</InputLabel>
                  <Select
                    labelId="d20-mode-label"
                    label="Roll mode"
                    value={testMode}
                    onChange={(event) => setTestMode(event.target.value as "normal" | "advantage" | "disadvantage")}
                  >
                    <MenuItem value="normal">Normal</MenuItem>
                    <MenuItem value="advantage">Advantage</MenuItem>
                    <MenuItem value="disadvantage">Disadvantage</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
              <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
                <Button type="submit" variant="contained" disabled={testPending}>
                  {testPending ? "Resolving..." : "Resolve check"}
                </Button>
              </Stack>
              {testError ? <Alert severity="error">{testError}</Alert> : null}
              {testResult ? (
                <Alert severity={testResult.result.success ? "success" : "warning"}>
                  <Stack spacing={0.5}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {testResult.result.criticalHit ? "Critical hit" : testResult.result.success ? "Success" : "Failure"} · {testResult.result.total} vs {testResult.targetNumber}
                    </Typography>
                    <Typography variant="body2">
                      Natural d20 {testResult.result.naturalRoll ?? testResult.result.roll.total} · Ability {formatModifier(testResult.result.abilityModifier)} ·
                      Proficiency {formatModifier(testResult.result.proficiencyApplied)} · Other {formatModifier(testResult.result.otherModifier)}
                    </Typography>
                    <Typography variant="body2">
                      {testResult.result.roll.terms.map(formatRollTerm).join(" · ")}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Check ID: {testResult.id} · Roll ID: {testResult.result.roll.id}
                    </Typography>
                  </Stack>
                </Alert>
              ) : null}
            </Stack>
          )}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Recent rules history</Typography>
          <Typography color="text.secondary" variant="body2">
            Completed checks are stored with their individual dice, modifiers, target and rules version.
          </Typography>
          {historyLoading ? <Typography color="text.secondary" variant="body2">Loading history…</Typography> : null}
          {historyError ? <Alert severity="error">{historyError}</Alert> : null}
          {!historyLoading && !historyError && activeCharacter && testHistory.length === 0 ? (
            <Typography color="text.secondary" variant="body2">No recorded checks for this character yet.</Typography>
          ) : null}
          {activeCharacter ? (
            <List disablePadding>
              {testHistory.map((check) => {
                const outcome = check.result.criticalHit
                  ? "Critical hit"
                  : check.result.success
                    ? "Success"
                    : "Failure";
                const details = [
                  "d20 " + check.result.naturalRoll,
                  "ability " + formatModifier(check.result.abilityModifier),
                  "proficiency " + formatModifier(check.result.proficiencyApplied),
                  "other " + formatModifier(check.result.otherModifier),
                  "total " + check.result.total + " vs " + check.targetNumber,
                  "rules " + check.result.roll.rulesVersion,
                ].join(" · ");
                return (
                  <ListItem key={check.id} divider alignItems="flex-start" disableGutters>
                    <ListItemText
                      primary={outcome + " · " + check.kind.replace("-", " ")}
                      secondary={details}
                    />
                  </ListItem>
                );
              })}
            </List>
          ) : (
            <Alert severity="info">Load a character to view its saved rules history.</Alert>
          )}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Dice engine</Typography>
          <Typography color="text.secondary" variant="body2">
            Roll a safe dice expression. Every physical die result and the final total are saved to local SQLite.
            Examples: 1d20, 2d6+3, 4d6kh3, 1d100, 1d3.
          </Typography>
          <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={2} onSubmit={handleRoll}>
            <TextField
              label="Dice expression"
              value={diceExpression}
              onChange={(event) => setDiceExpression(event.target.value)}
              fullWidth
            />
            <Button type="submit" variant="contained" disabled={rolling}>
              {rolling ? "Rolling..." : "Roll dice"}
            </Button>
          </Stack>
          {diceError ? <Alert severity="error">{diceError}</Alert> : null}
          {diceResult ? (
            <Alert severity="success">
              <Stack spacing={0.5}>
                <Typography sx={{ fontWeight: 700 }}>Total: {diceResult.total}</Typography>
                <Typography variant="body2">
                  {diceResult.terms.map(formatRollTerm).join(" · ")}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Roll ID: {diceResult.id} · Rules engine {diceResult.rulesVersion}
                </Typography>
              </Stack>
            </Alert>
          ) : null}
        </Stack>
      </Paper>
    </Stack>
  );
}
