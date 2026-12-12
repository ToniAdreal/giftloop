/**
 * Anonymous gift matching: a derangement of the member list.
 * Every member gives to exactly one other member, nobody gives to
 * themselves, and nobody receives twice.
 */

export function derangement(ids: string[], rand: () => number = Math.random): Record<string, string> {
  if (ids.length < 2) {
    throw new Error("Matching needs at least 2 members.");
  }
  if (new Set(ids).size !== ids.length) {
    throw new Error("Member ids must be unique.");
  }
  // Rejection-sample shuffles until no fixed point remains.
  // For n >= 2 a derangement always exists; expected attempts ~e.
  for (let attempt = 0; attempt < 200; attempt++) {
    const shuffled = shuffle([...ids], rand);
    if (shuffled.every((receiver, i) => receiver !== ids[i])) {
      const out: Record<string, string> = {};
      ids.forEach((giver, i) => {
        out[giver] = shuffled[i];
      });
      return out;
    }
  }
  // Deterministic fallback: rotate by one (always a derangement for n >= 2).
  const out: Record<string, string> = {};
  ids.forEach((giver, i) => {
    out[giver] = ids[(i + 1) % ids.length];
  });
  return out;
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function receiverOf(matches: Record<string, string> | null, giverId: string): string | null {
  if (!matches) return null;
  return matches[giverId] ?? null;
}

export function giverOf(matches: Record<string, string> | null, receiverId: string): string | null {
  if (!matches) return null;
  for (const [giver, receiver] of Object.entries(matches)) {
    if (receiver === receiverId) return giver;
  }
  return null;
}
