import { describe, expect, it } from "vitest";
import { classifyIntent } from "@/game/dialogue/intents";
import { normalizeInput } from "@/game/dialogue/normalizer";

describe("RIME intent classifier", () => {
  it("strips a greeting before classifying a question about road trouble", () => {
    const result = classifyIntent(normalizeInput(
      "Hey Li Xue, I heard there was trouble on the road. Need any help?",
    ));
    expect(result.intent).toBe("ask_about_quest");
    expect(result.score).toBeGreaterThanOrEqual(0.8);
    expect(result.slots.topic).toContain("trouble on the road");
  });

  it("classifies a direct follow-up as quest acceptance", () => {
    const result = classifyIntent(normalizeInput("I'll deal with him."));
    expect(result.intent).toBe("accept_quest");
    expect(result.score).toBeGreaterThanOrEqual(0.8);
  });

  it("classifies a short affirmative response as acceptance", () => {
    expect(classifyIntent(normalizeInput("Sure.")).intent).toBe("accept_quest");
    expect(classifyIntent(normalizeInput("Yes, I'll help.")).intent).toBe("accept_quest");
  });

  it("does not mistake a negated offer of help for quest acceptance or inquiry", () => {
    const result = classifyIntent(normalizeInput("I don't need any help."));
    expect(result.intent).toBe("decline_quest");
  });

  it("does not classify negated knowledge as a quest question", () => {
    const result = classifyIntent(normalizeInput("I don't know about the bandit."));
    expect(result.intent).not.toBe("ask_about_quest");
  });

  it("recognizes curated simplified Chinese and pinyin patterns", () => {
    expect(classifyIntent(normalizeInput("有什么任务")).intent).toBe("ask_about_quest");
    expect(classifyIntent(normalizeInput("我来帮你")).intent).toBe("accept_quest");
    expect(classifyIntent(normalizeInput("ni hao")).intent).toBe("greet");
  });

  it("does not treat ordinary payment language as a threat and understands the nearby-events Chinese chip", () => {
    const payment = classifyIntent(normalizeInput("Will you pay me?"));
    expect(payment.intent).not.toBe("threaten");
    expect(classifyIntent(normalizeInput("附近发生了什么？")).intent).toBe("ask_about_world");
  });

  it("returns unknown for text outside the authored vocabulary", () => {
    expect(classifyIntent(normalizeInput("The clouds resemble a dragon")).intent).toBe("unknown");
  });
});
