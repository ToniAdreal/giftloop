import { describe, expect, it } from "vitest";
import { checkBudget, fairnessReport, flagOverBudget, shareableSummary } from "../src/lib/fairness";
import type { Group, Suggestion } from "../src/lib/types";

function group(matches: Record<string, string> | null): Group {
  const member = (id: string) => ({
    id,
    name: id.toUpperCase(),
    wishlist: "",
    interests: [],
    avoid: "",
    joinedAt: "2026-12-01T00:00:00Z",
  });
  return {
    id: "g1",
    name: "Office Secret Santa",
    organizerId: "a",
    budgetCap: 25,
    currency: "USD",
    exchangeDate: "2026-12-20",
    createdAt: "2026-12-01T00:00:00Z",
    members: [member("a"), member("b"), member("c"), member("d")],
    matches,
    matchedAt: matches ? "2026-12-05T00:00:00Z" : null,
    qa: [],
  };
}

const suggestion = (estPrice: number): Suggestion => ({
  title: "Test gift",
  why: "because",
  priceBand: "band",
  estPrice,
  tags: [],
  source: "library",
});

describe("checkBudget", () => {
  it("passes prices at or under the cap", () => {
    expect(checkBudget(25, 25).ok).toBe(true);
    expect(checkBudget(10, 25).ok).toBe(true);
  });

  it("flags overages with the exact amount over", () => {
    const r = checkBudget(31.5, 25);
    expect(r.ok).toBe(false);
    expect(r.overBy).toBe(6.5);
    expect(r.message).toContain("6.5");
  });

  it("treats a zero cap as no cap", () => {
    expect(checkBudget(999, 0).ok).toBe(true);
  });
});

describe("flagOverBudget", () => {
  it("annotates every suggestion", () => {
    const flagged = flagOverBudget([suggestion(5), suggestion(40)], 25);
    expect(flagged[0].budget.ok).toBe(true);
    expect(flagged[1].budget.ok).toBe(false);
  });
});

describe("fairnessReport", () => {
  it("reports a clean draw with no mutual pairs", () => {
    const r = fairnessReport(group({ a: "b", b: "c", c: "d", d: "a" }));
    expect(r.selfDraws).toEqual([]);
    expect(r.duplicateReceivers).toEqual([]);
    expect(r.mutualPairs).toEqual([]);
    expect(r.verdict).toContain("Fair draw");
  });

  it("counts mutual pairs once", () => {
    const r = fairnessReport(group({ a: "b", b: "a", c: "d", d: "c" }));
    expect(r.mutualPairs).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("flags self draws and duplicate receivers", () => {
    const r = fairnessReport(group({ a: "a", b: "c", c: "c", d: "b" }));
    expect(r.selfDraws).toEqual(["a", "c"]);
    expect(r.duplicateReceivers).toEqual(["c"]);
    expect(r.verdict).toContain("re-run");
  });

  it("handles a draw that has not run", () => {
    const r = fairnessReport(group(null));
    expect(r.verdict).toContain("not run");
    expect(r.unmatchedGivers).toHaveLength(4);
  });
});

describe("shareableSummary", () => {
  it("includes members, cap, date and fairness without naming pairs", () => {
    const s = shareableSummary(group({ a: "b", b: "c", c: "d", d: "a" }));
    expect(s).toContain("Members: 4");
    expect(s).toContain("USD 25");
    expect(s).toContain("2026-12-20");
    expect(s).not.toContain("a→b");
  });
});
