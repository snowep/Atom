export const NPC_TRAITS = [
  "cautious",
  "brave",
  "compassionate",
  "loyal",
  "distrustful",
  "curious",
  "disciplined",
  "ambitious",
  "generous",
] as const;

export type NpcTrait = (typeof NPC_TRAITS)[number];
export type NpcExperienceKind = "interaction" | "observation" | "training" | "event" | "teaching";
export type NpcKnowledgeSource = "self-discovery" | "player" | "npc" | "book" | "environment";

export type NpcKnowledge = {
  id: string;
  label: string;
  domain: string;
  confidence: number;
  source: NpcKnowledgeSource;
  sourceId?: string;
  learnedOnDay: number;
};

export type NpcLearningState = {
  traitEvidence: Partial<Record<NpcTrait, number>>;
  traits: Partial<Record<NpcTrait, number>>;
  knowledge: NpcKnowledge[];
  behaviourEvidence: Record<string, number>;
  behaviours: string[];
  experienceIds: string[];
};

export type NpcExperience = {
  id: string;
  day: number;
  kind: NpcExperienceKind;
  outcome: "positive" | "negative" | "neutral";
  intensity: number;
  tags: string[];
  behaviourId?: string;
  knowledge?: Omit<NpcKnowledge, "learnedOnDay">;
};

const TRAIT_EVIDENCE: Record<string, Partial<Record<NpcTrait, number>>> = {
  helped: { compassionate: 2, loyal: 1 },
  protected: { compassionate: 2, brave: 1, loyal: 1 },
  rescued: { compassionate: 2, loyal: 2 },
  betrayed: { distrustful: 3 },
  threatened: { cautious: 2, distrustful: 1 },
  ambushed: { cautious: 2 },
  "survived-danger": { brave: 2, cautious: 1 },
  studied: { curious: 2, disciplined: 1 },
  observed: { curious: 1 },
  trained: { disciplined: 2 },
  taught: { generous: 1, disciplined: 1 },
  shared: { generous: 2, loyal: 1 },
  competed: { ambitious: 2 },
  achieved: { ambitious: 1, disciplined: 1 },
};

export function createNpcLearningState(): NpcLearningState {
  return { traitEvidence: {}, traits: {}, knowledge: [], behaviourEvidence: {}, behaviours: [], experienceIds: [] };
}

export function restoreNpcLearningState(raw?: Partial<NpcLearningState> | null): NpcLearningState {
  const state = createNpcLearningState();
  if (!raw || typeof raw !== "object") return state;
  for (const trait of NPC_TRAITS) {
    const evidence = raw.traitEvidence?.[trait];
    const score = raw.traits?.[trait];
    if (Number.isSafeInteger(evidence) && evidence! >= 0) state.traitEvidence[trait] = Math.min(1000, evidence!);
    if (Number.isSafeInteger(score) && score! >= 0) state.traits[trait] = Math.min(100, score!);
  }
  state.knowledge = Array.isArray(raw.knowledge)
    ? raw.knowledge.filter((item): item is NpcKnowledge =>
      !!item && typeof item.id === "string" && !!item.id.trim()
      && typeof item.label === "string" && typeof item.domain === "string"
      && Number.isFinite(item.confidence) && item.confidence >= 0 && item.confidence <= 100
      && ["self-discovery", "player", "npc", "book", "environment"].includes(item.source)
      && Number.isSafeInteger(item.learnedOnDay) && item.learnedOnDay >= 0,
    ).slice(-100)
    : [];
  if (raw.behaviourEvidence && typeof raw.behaviourEvidence === "object") {
    for (const [id, count] of Object.entries(raw.behaviourEvidence)) {
      if (id.trim() && Number.isSafeInteger(count) && count >= 0) state.behaviourEvidence[id] = Math.min(1000, count);
    }
  }
  state.behaviours = Array.isArray(raw.behaviours)
    ? [...new Set(raw.behaviours.filter((id): id is string => typeof id === "string" && !!id.trim()))].slice(-100)
    : [];
  state.experienceIds = Array.isArray(raw.experienceIds)
    ? [...new Set(raw.experienceIds.filter((id): id is string => typeof id === "string" && !!id.trim()))].slice(-500)
    : [];
  return state;
}

export function applyNpcExperience(current: NpcLearningState, experience: NpcExperience): NpcLearningState {
  if (!experience.id.trim()) throw new Error("NPC experience requires a stable ID.");
  if (!Number.isSafeInteger(experience.day) || experience.day < 0) throw new Error("NPC experience day must be a non-negative integer.");
  if (!Number.isSafeInteger(experience.intensity) || experience.intensity < 1 || experience.intensity > 5) throw new Error("NPC experience intensity must be between 1 and 5.");
  if (experience.tags.some((tag) => !tag.trim())) throw new Error("NPC experience tags cannot be empty.");
  if (current.experienceIds.includes(experience.id)) return current;

  const next = restoreNpcLearningState(current);
  for (const tag of experience.tags) {
    for (const [trait, weight] of Object.entries(TRAIT_EVIDENCE[tag] ?? {}) as [NpcTrait, number][]) {
      const evidence = Math.min(1000, (next.traitEvidence[trait] ?? 0) + weight * experience.intensity);
      next.traitEvidence[trait] = evidence;
      next.traits[trait] = Math.min(100, Math.floor(evidence / 6) * 5);
    }
  }

  if (experience.behaviourId) {
    if (!experience.behaviourId.trim()) throw new Error("Learned behaviour IDs cannot be empty.");
    const evidence = Math.min(1000, (next.behaviourEvidence[experience.behaviourId] ?? 0) + experience.intensity);
    next.behaviourEvidence[experience.behaviourId] = evidence;
    if (evidence >= 3 && !next.behaviours.includes(experience.behaviourId)) next.behaviours.push(experience.behaviourId);
  }

  if (experience.knowledge) {
    const incoming = experience.knowledge;
    if (!incoming.id.trim() || !incoming.label.trim() || !incoming.domain.trim()) throw new Error("Learned knowledge requires an ID, label and domain.");
    if (!Number.isFinite(incoming.confidence) || incoming.confidence < 0 || incoming.confidence > 100) throw new Error("Knowledge confidence must be between 0 and 100.");
    const existing = next.knowledge.find((item) => item.id === incoming.id);
    if (existing) existing.confidence = Math.min(100, Math.max(existing.confidence, incoming.confidence) + 5);
    else next.knowledge.push({ ...incoming, learnedOnDay: experience.day });
    next.knowledge = next.knowledge.slice(-100);
  }

  next.experienceIds.push(experience.id);
  next.experienceIds = next.experienceIds.slice(-500);
  return next;
}

export function transmitNpcKnowledge(
  receiver: NpcLearningState,
  sender: NpcLearningState,
  knowledgeId: string,
  receiverNpcId: string,
  senderNpcId: string,
  day: number,
): NpcLearningState {
  const lesson = sender.knowledge.find((item) => item.id === knowledgeId);
  if (!lesson) return receiver;
  return applyNpcExperience(receiver, {
    id: `knowledge-transfer:${receiverNpcId}:${knowledgeId}:${day}`,
    day,
    kind: "teaching",
    outcome: "positive",
    intensity: 1,
    tags: ["studied", "taught"],
    knowledge: {
      id: lesson.id,
      label: lesson.label,
      domain: lesson.domain,
      confidence: Math.max(25, Math.round(lesson.confidence * 0.7)),
      source: "npc",
      sourceId: senderNpcId,
    },
  });
}
