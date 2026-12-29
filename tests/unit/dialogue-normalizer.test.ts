import { describe, expect, it } from "vitest";
import { normalizeInput, stripLeadingGreetings } from "@/game/dialogue/normalizer";

describe("RIME input normalizer", () => {
  it("normalizes punctuation, case, spacing and phrase bigrams", () => {
    const input = normalizeInput("  HEY, Li Xue!  Need any help? ");
    expect(input.cleaned).toBe("hey li xue need any help");
    expect(input.bigrams).toContain("need any");
    expect(input.bigrams).toContain("any help");
    expect(input.hasGreeting).toBe(true);
    expect(input.isQuestion).toBe(true);
  });

  it("removes a leading greeting while retaining the message body", () => {
    const input = stripLeadingGreetings(normalizeInput("Hey Li Xue, I heard about the bandit."));
    expect(input.tokens).toEqual(["li", "xue", "i", "heard", "about", "the", "bandit"]);
    expect(input.hasGreeting).toBe(false);
  });

  it("detects negation without turning every statement into a refusal", () => {
    expect(normalizeInput("I cannot help with that").negated).toBe(true);
    expect(normalizeInput("I heard about the road").negated).toBe(false);
  });

  it("preserves common Chinese phrases and CJK characters", () => {
    const input = normalizeInput("你好，有什么任务？");
    expect(input.cleaned).toBe("你好 有什么任务");
    expect(input.hasGreeting).toBe(true);
  });
});
