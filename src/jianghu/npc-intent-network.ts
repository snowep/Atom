import type { ConversationChoiceId } from "./milestone-systems";

export type EverydayNpcIntent = "apology" | "farewell" | "help" | "greeting" | "gratitude" | "agreement" | "disagreement";
export type NpcIntent = ConversationChoiceId | EverydayNpcIntent;
export type NpcIntentExample = { text: string; intent: NpcIntent };
export type NpcIntentPrediction = { intent: NpcIntent; confidence: number };

const INTENTS: NpcIntent[] = ["work", "rumour", "faction", "history", "personal", "persuade", "insight", "intimidate", "apology", "farewell", "help", "greeting", "gratitude", "agreement", "disagreement"];
const INPUTS = 256;
const HIDDEN = 16;
const EXAMPLES: NpcIntentExample[] = [
  ...[
    "Do you have any paid work for me?", "Is there a job I can take?", "What tasks need doing?", "Can I help with an errand?", "Are you hiring anyone?", "Who needs help around here?", "I am looking for employment.", "Is there anything I can lend a hand with?", "Do you know of work nearby?", "Can I earn a little coin here?", "Who could use an extra pair of hands?",
  ].map((text) => ({ text, intent: "work" as const })),
  ...[
    "Have you heard any recent rumours?", "What news has reached this town?", "Anything unusual happening nearby?", "Did you hear any gossip?", "Where was he last seen?", "Have there been strange sightings?", "What happened on the road?", "What happened here lately?", "What's been happening around here lately?", "Has anything happened in this village recently?", "Anything new happening around the village?", "What has been going on in Willowbank?", "Any trouble around here these days?", "What changed in the village while I was away?", "Did anything unusual happen nearby this week?", "Anything happening in these parts?", "Have there been any incidents in the village?", "Could you tell me the latest news?", "What are people talking about these days?", "Is there trouble on the roads?", "What has changed since I was last here?",
  ].map((text) => ({ text, intent: "rumour" as const })),
  ...[
    "Which sect do you serve?", "Tell me about your faction.", "Who leads your alliance?", "What clan are you affiliated with?", "Who are your rivals?", "Who are the members of your organization?",
  ].map((text) => ({ text, intent: "faction" as const })),
  ...[
    "Tell me about the history of this place.", "What is the origin of your school?", "Who founded this tradition?", "What happened long ago?", "Tell me an old story.", "Was there a great conflict here?", "How did this village come to be?", "What was this region like generations ago?", "Who first established this school?", "Can you tell me how this custom began?",
  ].map((text) => ({ text, intent: "history" as const })),
  ...[
    "Would you tell me about your past?", "Tell me about your family.", "Where did you come from?", "What brought you here?", "Can you share your personal story?", "Do you have any secrets?", "Where are you from originally?", "What is your story?", "How did you end up here?", "What were you like when you were young?",
  ].map((text) => ({ text, intent: "personal" as const })),
  ...[
    "Please reconsider my request.", "Will you agree to help me?", "Hear me out before deciding.", "Can I convince you?", "Give me a chance to explain.", "Trust me on this matter.",
  ].map((text) => ({ text, intent: "persuade" as const })),
  ...[
    "You seem troubled. What is wrong?", "Are you hiding something?", "What are you afraid of?", "You are not telling me the whole truth.", "I can read your expression.", "Is something troubling you?",
  ].map((text) => ({ text, intent: "insight" as const })),
  ...[
    "Stand down or face the consequences.", "You will regret refusing me.", "Obey me, or else.", "I will force you to answer.", "Do not test me.", "Back down before I scare you.",
  ].map((text) => ({ text, intent: "intimidate" as const })),
  ...[
    "Can you tell me what work is available?", "Where can I find work?", "I am seeking work in this town.", "Do you have work that needs doing?", "Could you point me toward any work I might do?", "Are there any jobs around?", "Can I take on a task for you?",
  ].map((text) => ({ text, intent: "work" as const })),
  ...[
    "Has anything strange happened on the roads lately?", "What have you heard about recent events?", "Anything odd happening in the nearby villages?", "Have you heard the latest news?", "Did anyone witness something unusual?", "Where did they last see him?",
  ].map((text) => ({ text, intent: "rumour" as const })),
  ...[
    "Which organization do you belong to?", "What organization are you with?", "Which group do you serve?", "Are you part of an alliance?", "Who commands your faction?", "Do you belong to a clan?",
  ].map((text) => ({ text, intent: "faction" as const })),
  ...[
    "Tell me what happened in the old days.", "What was this region like in the past?", "How did this tradition begin?", "Who established this school?", "Can you recount the old wars?", "What is the history behind this place?",
  ].map((text) => ({ text, intent: "history" as const })),
  ...[
    "May I ask about your family?", "Can you tell me more about yourself?", "What was your childhood like?", "Why did you come here?", "Do you have a family?", "Tell me your story.",
  ].map((text) => ({ text, intent: "personal" as const })),
  ...[
    "Please give my proposal some thought.", "Would you consider helping me?", "Let me make my case.", "Can I change your mind?", "Please listen before you decide.", "I ask you to reconsider.",
  ].map((text) => ({ text, intent: "persuade" as const })),
  ...[
    "Something seems to be bothering you.", "Why do you look so worried?", "Is there something you are keeping from me?", "Your expression tells another story.", "Tell me what troubles you.", "Are you afraid of something?",
  ].map((text) => ({ text, intent: "insight" as const })),
  ...[
    "Do as I say, or there will be trouble.", "Stop resisting me.", "Answer me before you regret it.", "You had better cooperate.", "I will make you talk.", "Do not make me repeat myself.",
  ].map((text) => ({ text, intent: "intimidate" as const })),
  ...[
    "I owe you an apology.", "Please forgive my mistake.", "I should not have spoken that way.", "That was my fault.", "I regret what I said.", "I did not mean to offend you.", "I spoke without thinking.", "I am sorry for the trouble.", "I was wrong to accuse you.", "Let me make amends for that.", "I should ask your pardon.", "I did you a disservice.", "I take responsibility for my words.", "I hope you can forgive me.", "I did not handle that well.",
  ].map((text) => ({ text, intent: "apology" as const })),
  ...[
    "I must be on my way.", "Until our paths cross again.", "I will leave you to your duties.", "Farewell for now.", "May we meet again.", "I should get going.", "I will take my leave.", "It was good speaking with you.", "I have somewhere else to be.", "I will not keep you any longer.", "Safe travels to you.", "I shall see you another time.", "That is all I wished to ask.", "I will be going now.", "Take care of yourself.",
  ].map((text) => ({ text, intent: "farewell" as const })),
  ...[
    "Could you lend me a hand?", "I need some assistance.", "Would you help me with this?", "I could use your guidance.", "Can you show me how to do it?", "I am not sure what to do next.", "Please point me in the right direction.", "I need someone to help me.", "Could you give me a little advice?", "I am having trouble with this.", "Would you guide me through it?", "I need a favour if you can spare one.", "Can I ask for your help?", "I could use some support.", "What should I do?",
  ].map((text) => ({ text, intent: "help" as const })),
  ...[
    "I am grateful for your kindness.", "That means a great deal to me.", "You have my thanks.", "I appreciate what you have done.", "I am in your debt.", "That was generous of you.", "You have been very helpful.", "I will remember your kindness.", "I cannot thank you enough.", "Your help is appreciated.", "I am thankful for your time.", "That was kind of you.", "I owe you one.", "You have my gratitude.", "I value your assistance.",
  ].map((text) => ({ text, intent: "gratitude" as const })),
  ...[
    "That sounds reasonable.", "I see your point.", "You make a fair argument.", "I can accept that.", "We are in agreement.", "That seems right to me.", "I will go along with that.", "You have convinced me.", "I think we understand each other.", "I can agree to those terms.", "That is acceptable.", "I share your view.", "I have no objection.", "You are right about that.", "I will consider it agreed.",
  ].map((text) => ({ text, intent: "agreement" as const })),
  ...[
    "I do not see it that way.", "I cannot agree with you.", "That does not sound right.", "I have a different opinion.", "I must respectfully disagree.", "You have misunderstood me.", "I am not convinced.", "That is not what I meant.", "I see things differently.", "I cannot accept those terms.", "I doubt that is true.", "I think you are mistaken.", "We are not in agreement.", "I would challenge that claim.", "I do not believe so.",
  ].map((text) => ({ text, intent: "disagreement" as const })),
  ...[
    "Hello there.", "Good morning to you.", "Good afternoon.", "Good evening, friend.", "Well met.",
    "Greetings, traveler.", "A fine day to you.", "Peace be with you.", "How do you fare?",
    "It is good to see you.", "I hope your day is going well.", "I greet you respectfully.",
    "Pleased to meet you.", "Ah, there you are.", "How are things today?",
  ].map((text) => ({ text, intent: "greeting" as const })),
];

function normalize(text: string): string {
  return text.toLocaleLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").trim();
}

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function encode(text: string): Float64Array {
  const normalized = normalize(text);
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const vector = new Float64Array(INPUTS);
  for (const token of tokens) vector[hash("w:" + token) % INPUTS] += 1;
  for (let index = 0; index + 1 < tokens.length; index += 1) vector[hash("b:" + tokens[index] + "_" + tokens[index + 1]) % INPUTS] += 0.65;
  for (let index = 0; index + 2 < normalized.length; index += 1) {
    const gram = normalized.slice(index, index + 3);
    if (gram.trim().length > 1) vector[hash("c:" + gram) % INPUTS] += 0.08;
  }
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  for (let index = 0; index < vector.length; index += 1) vector[index] /= norm;
  return vector;
}

type Model = { w1: number[][]; b1: number[]; w2: number[][]; b2: number[] };
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function createModel(seed = 0x51a7): Model {
  const next = random(seed);
  return {
    w1: Array.from({ length: HIDDEN }, () => Array.from({ length: INPUTS }, () => (next() * 2 - 1) * Math.sqrt(2 / INPUTS))),
    b1: Array.from({ length: HIDDEN }, () => 0),
    w2: Array.from({ length: INTENTS.length }, () => Array.from({ length: HIDDEN }, () => (next() * 2 - 1) * Math.sqrt(2 / HIDDEN))),
    b2: Array.from({ length: INTENTS.length }, () => 0),
  };
}
function softmax(values: number[]): number[] {
  const max = Math.max(...values);
  const exponents = values.map((value) => Math.exp(value - max));
  const total = exponents.reduce((sum, value) => sum + value, 0) || 1;
  return exponents.map((value) => value / total);
}
function forward(model: Model, input: Float64Array) {
  const hidden = model.w1.map((weights, index) => Math.tanh(weights.reduce((sum, weight, i) => sum + weight * input[i], model.b1[index])));
  const logits = model.w2.map((weights, index) => weights.reduce((sum, weight, i) => sum + weight * hidden[i], model.b2[index]));
  return { hidden, probabilities: softmax(logits) };
}

function train(examples: readonly NpcIntentExample[], epochs: number): { model: Model; loss: number } {
  const model = createModel();
  const samples = examples.map((example) => ({ input: encode(example.text), target: INTENTS.indexOf(example.intent) })).filter((sample) => sample.target >= 0);
  const firstW1 = model.w1.map((row) => row.map(() => 0));
  const secondW1 = model.w1.map((row) => row.map(() => 0));
  const firstB1 = model.b1.map(() => 0);
  const secondB1 = model.b1.map(() => 0);
  const firstW2 = model.w2.map((row) => row.map(() => 0));
  const secondW2 = model.w2.map((row) => row.map(() => 0));
  const firstB2 = model.b2.map(() => 0);
  const secondB2 = model.b2.map(() => 0);
  let loss = 0;
  for (let epoch = 1; epoch <= epochs; epoch += 1) {
    const gw1 = model.w1.map((row) => row.map(() => 0));
    const gb1 = model.b1.map(() => 0);
    const gw2 = model.w2.map((row) => row.map(() => 0));
    const gb2 = model.b2.map(() => 0);
    loss = 0;
    for (const sample of samples) {
      const { hidden, probabilities } = forward(model, sample.input);
      loss -= Math.log(Math.max(1e-9, probabilities[sample.target]));
      const outputGradient = probabilities.map((probability, index) => probability - (index === sample.target ? 1 : 0));
      for (let output = 0; output < INTENTS.length; output += 1) {
        gb2[output] += outputGradient[output];
        for (let h = 0; h < HIDDEN; h += 1) gw2[output][h] += outputGradient[output] * hidden[h];
      }
      for (let h = 0; h < HIDDEN; h += 1) {
        let gradient = 0;
        for (let output = 0; output < INTENTS.length; output += 1) gradient += outputGradient[output] * model.w2[output][h];
        gradient *= 1 - hidden[h] * hidden[h];
        gb1[h] += gradient;
        for (let input = 0; input < INPUTS; input += 1) gw1[h][input] += gradient * sample.input[input];
      }
    }
    const rate = 0.03;
    const scale = 1 / samples.length;
    const beta1 = 0.9;
    const beta2 = 0.999;
    const correction1 = 1 - Math.pow(beta1, epoch);
    const correction2 = 1 - Math.pow(beta2, epoch);
    const epsilon = 1e-8;
    for (let h = 0; h < HIDDEN; h += 1) {
      const gradient = gb1[h] * scale;
      firstB1[h] = beta1 * firstB1[h] + (1 - beta1) * gradient;
      secondB1[h] = beta2 * secondB1[h] + (1 - beta2) * gradient * gradient;
      model.b1[h] -= rate * (firstB1[h] / correction1) / (Math.sqrt(secondB1[h] / correction2) + epsilon);
      for (let input = 0; input < INPUTS; input += 1) {
        const value = gw1[h][input] * scale;
        firstW1[h][input] = beta1 * firstW1[h][input] + (1 - beta1) * value;
        secondW1[h][input] = beta2 * secondW1[h][input] + (1 - beta2) * value * value;
        model.w1[h][input] -= rate * (firstW1[h][input] / correction1) / (Math.sqrt(secondW1[h][input] / correction2) + epsilon);
      }
    }
    for (let output = 0; output < INTENTS.length; output += 1) {
      const gradient = gb2[output] * scale;
      firstB2[output] = beta1 * firstB2[output] + (1 - beta1) * gradient;
      secondB2[output] = beta2 * secondB2[output] + (1 - beta2) * gradient * gradient;
      model.b2[output] -= rate * (firstB2[output] / correction1) / (Math.sqrt(secondB2[output] / correction2) + epsilon);
      for (let h = 0; h < HIDDEN; h += 1) {
        const value = gw2[output][h] * scale;
        firstW2[output][h] = beta1 * firstW2[output][h] + (1 - beta1) * value;
        secondW2[output][h] = beta2 * secondW2[output][h] + (1 - beta2) * value * value;
        model.w2[output][h] -= rate * (firstW2[output][h] / correction1) / (Math.sqrt(secondW2[output][h] / correction2) + epsilon);
      }
    }
    loss *= scale;
  }
  return { model, loss };
}

let trained: { model: Model; loss: number; trainingDurationMs: number } | null = null;
function getTrainedModel() {
  if (!trained) {
    const startedAt = Date.now();
    const result = train(EXAMPLES, 120);
    trained = { ...result, trainingDurationMs: Math.max(0, Date.now() - startedAt) };
  }
  return trained;
}
const TRAINING_VECTORS = EXAMPLES.map((example) => ({ intent: example.intent, features: encode(example.text) }));

/** Local two-layer classifier trained by explicit backpropagation over authored dialogue examples. */
export function predictNpcIntent(text: string): NpcIntentPrediction | null {
  const normalized = normalize(text);
  if (!normalized) return null;
  const input = encode(normalized);
  let nearestSimilarity = 0;
  let nearestIntent: NpcIntent | null = null;
  for (const example of TRAINING_VECTORS) {
    let similarity = 0;
    for (let index = 0; index < INPUTS; index += 1) similarity += input[index] * example.features[index];
    if (similarity > nearestSimilarity) {
      nearestSimilarity = similarity;
      nearestIntent = example.intent;
    }
  }
  // Reject out-of-distribution messages and neural predictions that disagree with the closest authored example.
  if (nearestSimilarity < 0.68) return null;
  const { probabilities } = forward(getTrainedModel().model, input);
  const ranked = probabilities.map((confidence, index) => ({ intent: INTENTS[index], confidence })).sort((a, b) => b.confidence - a.confidence);
  const best = ranked[0];
  if (!best || best.intent !== nearestIntent) return null;
  return { intent: best.intent, confidence: best.confidence };
}

export function getNpcIntentTrainingStats() {
  return { algorithm: "two-layer tanh MLP with softmax cross-entropy, batch backpropagation and Adam optimization", examples: EXAMPLES.length, epochs: 120, finalTrainingLoss: getTrainedModel().loss, hiddenUnits: HIDDEN, inputFeatures: INPUTS, trainingDurationMs: getTrainedModel().trainingDurationMs, localOnly: true as const };
}
