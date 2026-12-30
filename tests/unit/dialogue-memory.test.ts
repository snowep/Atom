import { describe, expect, it } from "vitest";
import { retrieveRelevantNpcMemories, type NpcMemoryCandidate } from "@/game/dialogue/memory";

const memories: NpcMemoryCandidate[] = [
  {
    summary: "A bandit was seen on the road near the bamboo grove.",
    eventType: "bandit-sighting",
    knowledgeKind: "witnessed",
    clockHour: 18,
  },
  {
    summary: "The herbalist gathered wild herbs beside the stream.",
    eventType: "resource-gathered",
    knowledgeKind: "witnessed",
    clockHour: 22,
  },
  {
    summary: "A traveler said a bandit blocked the eastern road.",
    eventType: "bandit-rumor",
    knowledgeKind: "rumor",
    clockHour: 23,
  },
];

describe("NPC episodic memory retrieval", () => {
  it("ranks topic relevance ahead of recency", () => {
    const recentLessRelevant: NpcMemoryCandidate = {
      ...memories[2],
      summary: "A bandit was seen yesterday.",
      knowledgeKind: "witnessed",
    };
    const results = retrieveRelevantNpcMemories(
      [recentLessRelevant, memories[0]],
      "bandit road bamboo",
      24,
      3,
    );

    expect(results[0]?.eventType).toBe("bandit-sighting");
    expect(results[0]?.clockHour).toBe(18);
  });

  it("prefers direct observations over rumors when relevance and recency are equal", () => {
    const direct: NpcMemoryCandidate = {
      summary: "A courier carried the sealed jade ledger.",
      eventType: "courier-arrival",
      knowledgeKind: "witnessed",
      clockHour: 20,
    };
    const rumor: NpcMemoryCandidate = {
      ...direct,
      knowledgeKind: "rumor",
    };

    const results = retrieveRelevantNpcMemories(
      [rumor, direct],
      "courier sealed jade ledger",
      20,
      2,
    );

    expect(results.map((memory) => memory.knowledgeKind)).toEqual(["witnessed", "rumor"]);
  });

  it("uses recency to break equal-relevance, equal-source ties", () => {
    const older = { ...memories[0], clockHour: 10 };
    const newer = { ...memories[0], clockHour: 19, summary: "A bandit was seen on the road yesterday." };
    const results = retrieveRelevantNpcMemories([older, newer], "bandit road", 20, 2);

    expect(results[0]?.clockHour).toBe(19);
  });

  it("does not retrieve future-clock memories or memories with no matching topic", () => {
    const future = { ...memories[0], clockHour: 30 };
    const unrelated = memories[1];
    const results = retrieveRelevantNpcMemories([future, unrelated], "bandit road", 24, 5);

    expect(results).toEqual([]);
  });

  it("bounds the number and length of returned memories", () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      ...memories[0],
      summary: "Bandit road report " + String(index) + " ".repeat(300),
      clockHour: index,
    }));
    const results = retrieveRelevantNpcMemories(many, "bandit road", 20, 20);

    expect(results).toHaveLength(8);
    expect(results.every((memory) => memory.summary.length <= 240)).toBe(true);
  });

  it("handles CJK query tokens without requiring whitespace segmentation", () => {
    const cjk: NpcMemoryCandidate = {
      summary: "竹林附近发现盗匪踪迹",
      eventType: "bandit-sighting",
      knowledgeKind: "witnessed",
      clockHour: 5,
    };
    const results = retrieveRelevantNpcMemories([cjk], "盗匪 竹林", 6);

    expect(results).toHaveLength(1);
    expect(results[0]?.summary).toContain("竹林");
  });

  it("rejects invalid clock and result bounds", () => {
    expect(() => retrieveRelevantNpcMemories(memories, "bandit", -1)).toThrow(RangeError);
    expect(() => retrieveRelevantNpcMemories(memories, "bandit", 24, 0)).toThrow(RangeError);
  });
});
