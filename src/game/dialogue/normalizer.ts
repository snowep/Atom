export type NormalizedInput = {
  original: string;
  cleaned: string;
  tokens: string[];
  expandedTokens: string[];
  bigrams: string[];
  negated: boolean;
  isQuestion: boolean;
  hasGreeting: boolean;
  hasFarewell: boolean;
};

const GREETINGS = new Set([
  "hello", "hi", "hey", "greetings", "ni", "hao", "zao", "shang",
  "你好", "您好", "早上好", "晚上好",
]);
const LEADING_GREETING_TOKENS = new Set([
  "hello", "hi", "hey", "greetings", "ni", "hao", "zao", "shang",
  "你好", "您好", "早上好", "晚上好",
]);
const FAREWELLS = new Set(["bye", "goodbye", "farewell", "zai", "jian", "再见", "告辞", "回头见"]);
const NEGATION_PATTERN = /\b(?:no|not|never|don't|dont|won't|wont|can't|cannot|refuse|decline)\b|不|没|無|无/iu;
const QUESTION_WORDS = new Set([
  "what", "who", "where", "when", "why", "how", "which", "is", "are", "do", "does",
  "can", "could", "would", "any", "shenme", "shui", "nali", "zenme", "什么", "谁", "哪里",
]);

const SYNONYMS: Record<string, string[]> = {
  assist: ["help"],
  assistance: ["help"],
  aid: ["help"],
  favor: ["help"],
  assignment: ["task"],
  job: ["work"],
  tasking: ["task"],
  bandits: ["bandit"],
  highwayman: ["bandit"],
  highwaymen: ["bandit"],
  route: ["road", "directions"],
  path: ["road", "directions"],
  herbs: ["herb"],
  herbalist: ["herb"],
  wares: ["goods"],
  shopkeeper: ["merchant"],
  bangmang: ["help"],
  bang: ["help"],
  renwu: ["quest", "task"],
  gongzuo: ["work"],
  mai: ["buy"],
  duoshao: ["price"],
};

function tokenize(cleaned: string): string[] {
  return cleaned.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+|[\p{L}\p{N}]+/gu) ?? [];
}

function buildBigrams(tokens: string[]): string[] {
  const result: string[] = [];
  for (let index = 0; index < tokens.length - 1; index += 1) {
    result.push(tokens[index] + " " + tokens[index + 1]);
  }
  return result;
}

function hasGreeting(tokens: string[]): boolean {
  const bigrams = new Set(buildBigrams(tokens));
  return tokens.some((token) => GREETINGS.has(token))
    || ["good morning", "good afternoon", "good evening"].some((phrase) => bigrams.has(phrase));
}

function hasFarewell(tokens: string[]): boolean {
  return tokens.some((token) => FAREWELLS.has(token))
    || (tokens.includes("zai") && tokens.includes("jian"));
}

export function normalizeInput(raw: string): NormalizedInput {
  const original = raw.trim();
  const cleaned = original
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const tokens = tokenize(cleaned);
  const expandedTokens = [...new Set([
    ...tokens,
    ...tokens.flatMap((token) => SYNONYMS[token] ?? []),
  ])];

  return {
    original,
    cleaned,
    tokens,
    expandedTokens,
    bigrams: buildBigrams(tokens),
    negated: NEGATION_PATTERN.test(original.toLowerCase()),
    isQuestion: tokens.some((token) => QUESTION_WORDS.has(token)) || original.includes("?") || original.includes("？"),
    hasGreeting: hasGreeting(tokens),
    hasFarewell: hasFarewell(tokens),
  };
}

/** Reclassify the body of a greeting without letting the ritual token win. */
export function stripLeadingGreetings(input: NormalizedInput): NormalizedInput {
  const tokens = [...input.tokens];
  while (tokens.length > 0 && LEADING_GREETING_TOKENS.has(tokens[0])) tokens.shift();
  if (tokens[0] === "good" && ["morning", "afternoon", "evening"].includes(tokens[1] ?? "")) {
    tokens.splice(0, 2);
  }
  if (tokens[0] === "ni" && tokens[1] === "hao") tokens.splice(0, 2);
  const expandedTokens = [...new Set([
    ...tokens,
    ...tokens.flatMap((token) => SYNONYMS[token] ?? []),
  ])];
  return {
    original: input.original,
    cleaned: tokens.join(" "),
    tokens,
    expandedTokens,
    bigrams: buildBigrams(tokens),
    negated: input.negated,
    isQuestion: input.isQuestion,
    hasGreeting: false,
    hasFarewell: input.hasFarewell,
  };
}
