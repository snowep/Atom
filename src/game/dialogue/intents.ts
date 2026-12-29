import intentData from "./data/intents.json";
import { z } from "zod";
import type { IntentType } from "./types";
import { stripLeadingGreetings, type NormalizedInput } from "./normalizer";

const IntentPatternSchema = z.object({
  allTokens: z.array(z.string()).optional(),
  anyTokens: z.array(z.string()).optional(),
  bigrams: z.array(z.string()).optional(),
  phrases: z.array(z.string()).optional(),
  regex: z.string().optional(),
  slots: z.record(z.string(), z.number().int().min(1)).optional(),
  weight: z.number().min(0).max(1).optional(),
  requiresNegation: z.boolean().optional(),
  forbidsNegation: z.boolean().optional(),
}).strict().refine((pattern) =>
  Boolean(pattern.allTokens?.length || pattern.anyTokens?.length || pattern.bigrams?.length || pattern.phrases?.length || pattern.regex),
  "An intent pattern must contain at least one matching feature.",
);
const validatedIntentData = z.record(z.string(), z.array(IntentPatternSchema)).parse(intentData);

export type IntentMatch = {
  intent: IntentType;
  score: number;
  matchedPattern: string;
  slots: Record<string, string>;
};

type IntentPattern = z.infer<typeof IntentPatternSchema> & { compiledRegex?: RegExp };
const INTENT_PRIORITY: IntentType[] = [
  "accept_quest", "decline_quest", "ask_about_quest", "ask_for_directions",
  "trade", "gather_info", "ask_about_faction", "ask_about_world", "ask_about_npc",
  "threaten", "insult", "compliment", "smalltalk", "farewell", "greet", "unknown",
];

const INTENT_PATTERNS = Object.fromEntries(
  Object.entries(validatedIntentData).map(([intent, patterns]) => [
    intent,
    patterns.map((pattern) => ({
      ...pattern,
      ...(pattern.regex ? { compiledRegex: new RegExp(pattern.regex, "i") } : {}),
    })),
  ]),
) as Record<string, IntentPattern[]>;

function scorePattern(
  pattern: IntentPattern,
  input: NormalizedInput,
): { score: number; slots: Record<string, string> } {
  if (pattern.requiresNegation && !input.negated) return { score: 0, slots: {} };
  if (pattern.forbidsNegation && input.negated) return { score: 0, slots: {} };

  const tokens = new Set(input.expandedTokens);
  const bigrams = new Set(input.bigrams);
  const featureScores: number[] = [];
  const slots: Record<string, string> = {};

  if (pattern.allTokens?.length) {
    const hits = pattern.allTokens.filter((token) => tokens.has(token)).length;
    featureScores.push(hits === pattern.allTokens.length ? 1 : 0);
  }
  if (pattern.anyTokens?.length) {
    const cap = Math.min(2, pattern.anyTokens.length);
    const hits = Math.min(cap, pattern.anyTokens.filter((token) => tokens.has(token)).length);
    featureScores.push(hits / cap);
  }
  if (pattern.bigrams?.length) {
    const cap = Math.min(2, pattern.bigrams.length);
    const hits = Math.min(cap, pattern.bigrams.filter((phrase) => bigrams.has(phrase)).length);
    featureScores.push(hits / cap);
  }
  if (pattern.phrases?.length) {
    featureScores.push(pattern.phrases.some((phrase) => input.cleaned.includes(phrase.toLowerCase())) ? 1 : 0);
  }
  if (pattern.compiledRegex) {
    const match = pattern.compiledRegex.exec(input.cleaned);
    featureScores.push(match ? 1 : 0);
    if (match) {
      for (const [slotName, groupIndex] of Object.entries(pattern.slots ?? {})) {
        const value = match[groupIndex];
        if (value) slots[slotName] = value.trim();
      }
    }
  }

  const baseScore = featureScores.length > 0 ? Math.max(...featureScores) : 0;
  return { score: Math.min(1, baseScore * (pattern.weight ?? 1)), slots };
}

function classifyWithoutGreeting(input: NormalizedInput): IntentMatch {
  let best: IntentMatch = { intent: "unknown", score: 0, matchedPattern: "", slots: {} };
  for (const intent of INTENT_PRIORITY) {
    if (intent === "unknown") continue;
    for (const pattern of INTENT_PATTERNS[intent] ?? []) {
      const result = scorePattern(pattern, input);
      if (result.score > best.score) {
        best = {
          intent,
          score: result.score,
          matchedPattern: JSON.stringify(pattern),
          slots: result.slots,
        };
      }
    }
  }
  if (best.score < 0.35) {
    return { intent: "unknown", score: best.score, matchedPattern: best.matchedPattern, slots: {} };
  }
  return best;
}

export function classifyIntent(input: NormalizedInput): IntentMatch {
  if (input.hasGreeting) {
    const remainderMatch = classifyWithoutGreeting(stripLeadingGreetings(input));
    if (remainderMatch.intent !== "unknown" && remainderMatch.score >= 0.4) return remainderMatch;
  }

  const best = classifyWithoutGreeting(input);
  if (input.hasFarewell && best.intent === "unknown") {
    return { intent: "farewell", score: 0.95, matchedPattern: "farewell-flag", slots: {} };
  }
  if (input.hasGreeting && best.intent === "unknown") {
    return { intent: "greet", score: 0.95, matchedPattern: "greeting-flag", slots: {} };
  }
  return best;
}
