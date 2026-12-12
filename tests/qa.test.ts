import { describe, expect, it } from "vitest";
import { answerQuestion, askQuestion, canAnswer, canAsk, canViewThread, threadFor } from "@/lib/qa";
import { createGroup, joinGroup, runMatching } from "@/lib/store";
import type { Group } from "@/lib/types";

function matchedGroup(): { group: Group; giverId: string; receiverId: string; bystanderId: string } {
  const { group, organizer } = createGroup({
    name: "Test Exchange",
    organizerName: "Organizer",
    budgetCap: 40,
    exchangeDate: "2026-12-24",
  });
  joinGroup(group, "Bee");
  joinGroup(group, "Cee");
  joinGroup(group, "Dee");
  runMatching(group);
  const giverId = organizer.id;
  const receiverId = group.matches![giverId];
  const bystanderId = group.members.find((m) => m.id !== giverId && m.id !== receiverId)!.id;
  return { group, giverId, receiverId, bystanderId };
}

describe("anonymous Q&A permissions", () => {
  it("only the matched giver can ask in a receiver's thread", () => {
    const { group, giverId, receiverId, bystanderId } = matchedGroup();
    expect(canAsk(group, giverId, receiverId)).toBe(true);
    expect(canAsk(group, bystanderId, receiverId)).toBe(false);
    expect(canAsk(group, receiverId, receiverId)).toBe(false);
  });

  it("only the receiver can answer in their own thread", () => {
    const { group, giverId, receiverId, bystanderId } = matchedGroup();
    expect(canAnswer(group, receiverId, receiverId)).toBe(true);
    expect(canAnswer(group, giverId, receiverId)).toBe(false);
    expect(canAnswer(group, bystanderId, receiverId)).toBe(false);
  });

  it("thread visibility is limited to giver and receiver", () => {
    const { group, giverId, receiverId, bystanderId } = matchedGroup();
    expect(canViewThread(group, giverId, receiverId)).toBe(true);
    expect(canViewThread(group, receiverId, receiverId)).toBe(true);
    expect(canViewThread(group, bystanderId, receiverId)).toBe(false);
  });

  it("ask and answer append to the receiver thread", () => {
    const { group, giverId, receiverId } = matchedGroup();
    askQuestion(group, giverId, receiverId, "Shoe size?");
    answerQuestion(group, receiverId, "US 9, thank you!");
    const thread = threadFor(group, receiverId);
    expect(thread).toHaveLength(2);
    expect(thread[0].from).toBe("giver");
    expect(thread[1].from).toBe("receiver");
  });

  it("rejects questions from non-givers and empty text", () => {
    const { group, giverId, receiverId, bystanderId } = matchedGroup();
    expect(() => askQuestion(group, bystanderId, receiverId, "hi")).toThrow();
    expect(() => askQuestion(group, giverId, receiverId, "   ")).toThrow();
    expect(() => answerQuestion(group, receiverId, "  ")).toThrow();
  });

  it("nobody can ask before matching runs", () => {
    const { group, organizer } = createGroup({
      name: "Unmatched",
      organizerName: "Org",
      budgetCap: 30,
      exchangeDate: "2026-12-24",
    });
    const other = joinGroup(group, "Other");
    expect(canAsk(group, organizer.id, other.id)).toBe(false);
    expect(canAnswer(group, other.id, other.id)).toBe(false);
  });
});
