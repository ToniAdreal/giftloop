import { describe, expect, it } from "vitest";
import { derangement, giverOf, receiverOf } from "@/lib/matching";

function ids(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `m${i}`);
}

describe("derangement", () => {
  it("never assigns anyone to themselves", () => {
    for (let n = 2; n <= 12; n++) {
      for (let trial = 0; trial < 40; trial++) {
        const m = derangement(ids(n));
        for (const [giver, receiver] of Object.entries(m)) {
          expect(receiver).not.toBe(giver);
        }
      }
    }
  });

  it("is a bijection: everyone gives once and receives once", () => {
    for (let n = 2; n <= 10; n++) {
      const m = derangement(ids(n));
      expect(Object.keys(m).sort()).toEqual(ids(n).sort());
      expect(Object.values(m).sort()).toEqual(ids(n).sort());
    }
  });

  it("swaps the only two members when n = 2", () => {
    const m = derangement(["a", "b"]);
    expect(m).toEqual({ a: "b", b: "a" });
  });

  it("rejects groups smaller than 2", () => {
    expect(() => derangement([])).toThrow();
    expect(() => derangement(["solo"])).toThrow();
  });

  it("rejects duplicate member ids", () => {
    expect(() => derangement(["a", "a", "b"])).toThrow();
  });

  it("falls back to a rotation when the RNG never shuffles", () => {
    const m = derangement(["a", "b", "c"], () => 0.999999);
    for (const [giver, receiver] of Object.entries(m)) expect(receiver).not.toBe(giver);
    expect(Object.values(m).sort()).toEqual(["a", "b", "c"]);
  });
});

describe("match lookups", () => {
  it("receiverOf and giverOf agree", () => {
    const m = derangement(ids(6));
    for (const id of ids(6)) {
      const r = receiverOf(m, id);
      expect(r).not.toBeNull();
      expect(giverOf(m, r!)).toBe(id);
    }
  });

  it("returns null before matching runs", () => {
    expect(receiverOf(null, "a")).toBeNull();
    expect(giverOf(null, "a")).toBeNull();
  });
});
