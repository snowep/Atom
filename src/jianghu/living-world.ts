export type LivingWorldEventKind = "combat.idle-damage" | "threat.advanced" | "settlement.attacked" | "npc.killed" | "npc.missing" | "npc.returned" | "quest.branch-changed";
export type LivingWorldEvent = { id: string; minute: number; kind: LivingWorldEventKind; actorId: string; targetId: string; summary: string };
export type LivingThreat = {
  id: string; name: string; status: "active" | "engaged" | "defeated" | "escaped"; locationId: string; destinationId?: string;
  pressure: number; attackPower: number; nextAdvanceMinute: number; intervalMinutes: number;
  protectedNpcIds: string[]; casualtyCount?: number; questId?: string; successBranch?: string; failureBranch?: string;
};
export type LivingCombat = { active: boolean; enemyId: string; enemyName: string; enemyDamage: number; lastPlayerActionAtMs: number; nextIdleDamageAtMs: number };
export type LivingNpcDeathConsequence = { npcId: string; status: "dead" | "missing"; summary: string; questBranches?: Record<string, string> };
export type LivingWorldState = {
  lastRealTimeMs: number; worldMinute: number; elapsedRemainderMs: number; playerHealth: number; playerDead: boolean; combat: LivingCombat | null;
  threats: Record<string, LivingThreat>; npcStatus: Record<string, "alive" | "dead" | "missing">; npcDeathConsequences: Record<string, LivingNpcDeathConsequence[]>;
  questBranches: Record<string, string>; attackedSettlements: string[]; events: LivingWorldEvent[];
};
export type LivingWorldRules = { realMillisecondsPerCombatTurn: number; gameMinutesPerRealMinute: number; maxCatchUpRealMilliseconds: number };
const DEFAULT_RULES: LivingWorldRules = { realMillisecondsPerCombatTurn: 600_000, gameMinutesPerRealMinute: 3, maxCatchUpRealMilliseconds: 30 * 24 * 60 * 60 * 1000 };
function eventId(kind: LivingWorldEventKind, targetId: string, minute: number): string { return kind + ":" + targetId + ":" + minute; }
function appendEvent(state: LivingWorldState, event: Omit<LivingWorldEvent, "id">): void {
  const id = eventId(event.kind, event.targetId, event.minute);
  if (!state.events.some((entry) => entry.id === id)) state.events.push({ ...event, id });
}
/** Deterministically catches a persisted world up to a wall-clock timestamp. */
export function advanceLivingWorld(current: LivingWorldState, nowMs: number, rules: Partial<LivingWorldRules> = {}): LivingWorldState {
  const config = { ...DEFAULT_RULES, ...rules };
  if (!Number.isFinite(nowMs) || nowMs < 0) throw new Error("World timestamp must be non-negative.");
  if (config.realMillisecondsPerCombatTurn <= 0 || config.gameMinutesPerRealMinute <= 0 || config.maxCatchUpRealMilliseconds <= 0) throw new Error("Living-world clock rules must be positive.");
  const next = structuredClone(current);
  const elapsed = Math.max(0, Math.min(nowMs - current.lastRealTimeMs, config.maxCatchUpRealMilliseconds));
  const targetRealTime = current.lastRealTimeMs + elapsed;
  const previousWorldMinute = next.worldMinute;
  const gameMinuteNumerator = elapsed * config.gameMinutesPerRealMinute + (next.elapsedRemainderMs ?? 0);
  next.worldMinute += Math.floor(gameMinuteNumerator / 60_000);
  next.elapsedRemainderMs = gameMinuteNumerator % 60_000;
  if (next.combat?.active && !next.playerDead) {
    const combat = next.combat;
    const ticks = targetRealTime < combat.nextIdleDamageAtMs ? 0 : Math.floor((targetRealTime - combat.nextIdleDamageAtMs) / config.realMillisecondsPerCombatTurn) + 1;
    for (let tick = 0; tick < ticks && next.playerHealth > 0; tick += 1) {
      const at = combat.nextIdleDamageAtMs + tick * config.realMillisecondsPerCombatTurn;
      const damage = Math.max(1, combat.enemyDamage);
      next.playerHealth = Math.max(0, next.playerHealth - damage);
      appendEvent(next, { minute: previousWorldMinute + Math.floor(((at - current.lastRealTimeMs) / 60_000) * config.gameMinutesPerRealMinute), kind: "combat.idle-damage", actorId: combat.enemyId, targetId: "player", summary: combat.enemyName + " struck while you were inactive. You took " + damage + " damage." });
    }
    combat.nextIdleDamageAtMs += ticks * config.realMillisecondsPerCombatTurn;
    if (next.playerHealth <= 0) next.playerDead = true;
  }
  for (const threat of Object.values(next.threats).sort((a, b) => a.id.localeCompare(b.id))) {
    if (threat.status !== "active") continue;
    while (threat.nextAdvanceMinute <= next.worldMinute && threat.status === "active") {
      const minute = threat.nextAdvanceMinute;
      threat.pressure += threat.attackPower;
      appendEvent(next, { minute, kind: "threat.advanced", actorId: threat.id, targetId: threat.destinationId ?? threat.locationId, summary: threat.name + " advanced. Threat pressure is now " + threat.pressure + "." });
      if (threat.destinationId && threat.pressure >= 100) {
        const settlementId = threat.destinationId;
        if (!next.attackedSettlements.includes(settlementId)) {
          next.attackedSettlements.push(settlementId);
          appendEvent(next, { minute, kind: "settlement.attacked", actorId: threat.id, targetId: settlementId, summary: threat.name + " reached " + settlementId + " and began its attack." });
          for (const npcId of [...threat.protectedNpcIds].slice(0, Math.max(0, threat.casualtyCount ?? threat.protectedNpcIds.length))) {
            if (next.npcStatus[npcId] === "dead") continue;
            next.npcStatus[npcId] = "dead";
            appendEvent(next, { minute, kind: "npc.killed", actorId: threat.id, targetId: npcId, summary: npcId + " died during the attack on " + settlementId + "." });
            const pendingDeaths = [npcId];
            const processedDeaths = new Set<string>();
            while (pendingDeaths.length) {
              const deceasedId = pendingDeaths.shift()!;
              if (processedDeaths.has(deceasedId)) continue;
              processedDeaths.add(deceasedId);
              for (const consequence of next.npcDeathConsequences[deceasedId] ?? []) {
                const previousStatus = next.npcStatus[consequence.npcId];
                if (previousStatus === "dead" || previousStatus === "missing") continue;
                next.npcStatus[consequence.npcId] = consequence.status;
                appendEvent(next, { minute, kind: consequence.status === "dead" ? "npc.killed" : "npc.missing", actorId: deceasedId, targetId: consequence.npcId, summary: consequence.summary });
                if (consequence.status === "dead") pendingDeaths.push(consequence.npcId);
                for (const [questId, branch] of Object.entries(consequence.questBranches ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
                  next.questBranches[questId] = branch;
                  appendEvent(next, { minute, kind: "quest.branch-changed", actorId: deceasedId, targetId: questId, summary: "Quest " + questId + " changed to branch " + branch + " after " + deceasedId + " died." });
                }
              }
            }
          }
          if (threat.questId && threat.failureBranch) {
            next.questBranches[threat.questId] = threat.failureBranch;
            appendEvent(next, { minute, kind: "quest.branch-changed", actorId: threat.id, targetId: threat.questId, summary: "Quest " + threat.questId + " changed to branch " + threat.failureBranch + " after the settlement attack." });
          }
        }
        threat.status = "escaped";
      }
      threat.nextAdvanceMinute += Math.max(1, threat.intervalMinutes);
    }
  }
  next.lastRealTimeMs = targetRealTime;
  return next;
}
export function recordLivingPlayerAction(current: LivingWorldState, nowMs: number): LivingWorldState {
  if (!Number.isFinite(nowMs) || nowMs < current.lastRealTimeMs) throw new Error("Player action timestamp cannot precede the world timestamp.");
  const next = structuredClone(current);
  next.lastRealTimeMs = nowMs;
  if (next.combat?.active) { next.combat.lastPlayerActionAtMs = nowMs; next.combat.nextIdleDamageAtMs = nowMs + DEFAULT_RULES.realMillisecondsPerCombatTurn; }
  return next;
}
export function engageLivingThreat(current: LivingWorldState, threatId: string): LivingWorldState {
  const next = structuredClone(current);
  const threat = next.threats[threatId];
  if (threat?.status === "active") threat.status = "engaged";
  return next;
}
export function releaseLivingThreat(current: LivingWorldState, threatId: string): LivingWorldState {
  const next = structuredClone(current);
  const threat = next.threats[threatId];
  if (threat?.status === "engaged") {
    threat.status = "active";
    threat.nextAdvanceMinute = next.worldMinute + Math.max(1, threat.intervalMinutes);
  }
  return next;
}
export function defeatLivingThreat(current: LivingWorldState, threatId: string, nowMs: number): LivingWorldState {
  const next = structuredClone(current);
  const threat = next.threats[threatId];
  if (!threat || threat.status === "defeated") return catchUpLivingWorld(current, nowMs);
  const preventedSettlementAttack = threat.status === "active" || threat.status === "engaged";
  threat.status = "defeated";
  const advanced = catchUpLivingWorld(next, nowMs);
  if (preventedSettlementAttack && threat.questId && threat.successBranch) {
    advanced.questBranches[threat.questId] = threat.successBranch;
    appendEvent(advanced, { minute: advanced.worldMinute, kind: "quest.branch-changed", actorId: threatId, targetId: threat.questId, summary: "Quest " + threat.questId + " advanced to branch " + threat.successBranch + " because " + threat.name + " was defeated." });
  }
  return advanced;
}
export function returnMissingNpc(current: LivingWorldState, npcId: string, displayName: string, questId: string, branch: string, nowMs: number): LivingWorldState {
  const next = catchUpLivingWorld(current, nowMs);
  if (next.npcStatus[npcId] !== "missing") return next;
  next.npcStatus[npcId] = "alive";
  appendEvent(next, { minute: next.worldMinute, kind: "npc.returned", actorId: npcId, targetId: npcId, summary: displayName + " returned after the search for Lin Zhaoyu." });
  next.questBranches[questId] = branch;
  appendEvent(next, { minute: next.worldMinute, kind: "quest.branch-changed", actorId: npcId, targetId: questId, summary: "Quest " + questId + " changed to branch " + branch + " after " + displayName + " returned." });
  return next;
}

export function createInitialLivingWorldState(nowMs = 0): LivingWorldState {
  return {
    lastRealTimeMs: nowMs, worldMinute: 480, elapsedRemainderMs: 0, playerHealth: 100, playerDead: false, combat: null,
    threats: { "iron-tusk-boar-king": {
      id: "iron-tusk-boar-king", name: "Iron-Tusk Boar King", status: "active",
      locationId: "whispering-bamboo-forest", destinationId: "willowbank-village",
      pressure: 0, attackPower: 50, nextAdvanceMinute: 660, intervalMinutes: 180,
      protectedNpcIds: ["lin", "herbalist", "grandmother"], casualtyCount: 1,
      questId: "herbalist", successBranch: "boar-king-defeated", failureBranch: "willowbank-attacked",
    } },
    npcStatus: { herbalist: "alive", grandmother: "alive", lin: "alive" },
    npcDeathConsequences: { lin: [{ npcId: "herbalist", status: "missing", summary: "Mei Qinglan left Willowbank to search for Lin Zhaoyu.", questBranches: { "disciple-training": "mentor-absent" } }] },
    questBranches: {}, attackedSettlements: [], events: [],
  };
}

export function restoreLivingWorldState(raw: unknown): LivingWorldState {
  const fallback = createInitialLivingWorldState();
  if (!raw || typeof raw !== "object") return fallback;
  const value = raw as Partial<LivingWorldState>;
  if (!Number.isSafeInteger(value.lastRealTimeMs) || !Number.isSafeInteger(value.worldMinute)
    || !Number.isSafeInteger(value.playerHealth) || typeof value.playerDead !== "boolean"
    || !value.npcStatus || typeof value.npcStatus !== "object"
    || !value.threats || typeof value.threats !== "object"
    || !value.questBranches || typeof value.questBranches !== "object"
    || !Array.isArray(value.attackedSettlements) || !Array.isArray(value.events)) return fallback;
  return {
    ...fallback,
    ...value,
    elapsedRemainderMs: Number.isSafeInteger(value.elapsedRemainderMs) ? Math.max(0, Math.min(59_999, value.elapsedRemainderMs!)) : 0,
    combat: value.combat && typeof value.combat === "object" ? value.combat : null,
    threats: { ...fallback.threats, ...value.threats },
    npcStatus: { ...fallback.npcStatus, ...value.npcStatus },
    npcDeathConsequences: value.npcDeathConsequences && typeof value.npcDeathConsequences === "object" ? value.npcDeathConsequences : fallback.npcDeathConsequences,
    questBranches: { ...value.questBranches },
    attackedSettlements: [...new Set(value.attackedSettlements.filter((id): id is string => typeof id === "string"))],
    events: value.events.filter((event): event is LivingWorldEvent => !!event && typeof event === "object"
      && typeof event.id === "string" && typeof event.kind === "string" && Number.isSafeInteger(event.minute)).slice(-1000),
  };
}

/** Processes all bounded catch-up batches before gameplay resumes. */
export function catchUpLivingWorld(current: LivingWorldState, nowMs: number, rules: Partial<LivingWorldRules> = {}): LivingWorldState {
  let next = current;
  while (next.lastRealTimeMs < nowMs) {
    const advanced = advanceLivingWorld(next, nowMs, rules);
    if (advanced.lastRealTimeMs <= next.lastRealTimeMs) break;
    next = advanced;
  }
  return next;
}
