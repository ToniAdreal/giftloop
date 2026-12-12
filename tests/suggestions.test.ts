import { describe, expect, it } from "vitest";
import { librarySuggestions } from "@/lib/suggestions";
import type { Member } from "@/lib/types";

function member(partial: Partial<Member>): Member {
  return {
    id: "m1",
    name: "Test",
    wishlist: "",
    interests: [],
    avoid: "",
    joinedAt: new Date().toISOString(),
    ...partial,
  };
}

describe("librarySuggestions budget filtering", () => {
  it("never suggests anything above the budget cap", () => {
    for (const cap of [10, 15, 20, 25, 40, 100]) {
      const out = librarySuggestions(member({ interests: ["tea", "tech", "games"] }), cap);
      for (const s of out) expect(s.estPrice).toBeLessThanOrEqual(cap);
    }
  });

  it("still returns a usable suggestion at a tiny cap", () => {
    const out = librarySuggestions(member({}), 5);
    expect(out.length).toBeGreaterThan(0);
    expect(out[0].estPrice).toBeLessThanOrEqual(5);
  });

  it("respects the avoid list", () => {
    const out = librarySuggestions(
      member({ interests: ["cozy", "home"], avoid: "scented candles, chocolate" }),
      60,
      10,
    );
    for (const s of out) {
      const hay = `${s.title} ${s.why}`.toLowerCase();
      expect(hay).not.toContain("candle");
      expect(hay).not.toContain("chocolate");
    }
  });

  it("ranks interest matches first", () => {
    const out = librarySuggestions(member({ interests: ["tea"] }), 40, 3);
    expect(out[0].tags).toContain("tea");
  });

  it("uses wishlist keywords in ranking", () => {
    const out = librarySuggestions(member({ wishlist: "I just got a grinder, coffee gear please" }), 40, 3);
    expect(out.some((s) => s.tags.includes("coffee"))).toBe(true);
  });

  it("marks every library suggestion with the library source", () => {
    const out = librarySuggestions(member({ interests: ["music"] }), 50);
    for (const s of out) expect(s.source).toBe("library");
  });
});
