import type { Group, Member } from "./types";
import { derangement } from "./matching";

/**
 * v0 persistence: localStorage in the browser. The full flow (create,
 * join, wishlist, match, Q&A, suggestions) works end to end in one
 * browser, and the seeded demo group lets anyone explore instantly.
 * The store API is intentionally small so a hosted backend can replace
 * it without touching the UI.
 */

const KEY = "giftloop-groups-v1";
const ME_KEY = "giftloop-me-v1";

export function uid(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadGroups(): Group[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Group[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGroups(groups: Group[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(groups));
}

export function loadMe(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(ME_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

export function saveMe(me: Record<string, string>): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ME_KEY, JSON.stringify(me));
}

export function createGroup(input: {
  name: string;
  organizerName: string;
  budgetCap: number;
  exchangeDate: string;
}): { group: Group; organizer: Member } {
  const organizer: Member = {
    id: uid("m"),
    name: input.organizerName.trim(),
    wishlist: "",
    interests: [],
    avoid: "",
    joinedAt: new Date().toISOString(),
  };
  const group: Group = {
    id: uid("g"),
    name: input.name.trim(),
    organizerId: organizer.id,
    budgetCap: input.budgetCap,
    currency: "USD",
    exchangeDate: input.exchangeDate,
    createdAt: new Date().toISOString(),
    members: [organizer],
    matches: null,
    matchedAt: null,
    qa: [],
  };
  return { group, organizer };
}

export function joinGroup(group: Group, name: string): Member {
  const clean = name.trim();
  if (!clean) throw new Error("Name cannot be empty.");
  const existing = group.members.find((m) => m.name.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;
  if (group.matches) throw new Error("Matching already ran for this group; ask the organizer to re-run it after you join.");
  const member: Member = {
    id: uid("m"),
    name: clean,
    wishlist: "",
    interests: [],
    avoid: "",
    joinedAt: new Date().toISOString(),
  };
  group.members.push(member);
  return member;
}

export function runMatching(group: Group): Record<string, string> {
  const matches = derangement(group.members.map((m) => m.id));
  group.matches = matches;
  group.matchedAt = new Date().toISOString();
  return matches;
}

export function daysUntil(isoDate: string, now = new Date()): number {
  const target = new Date(`${isoDate}T23:59:59`);
  const ms = target.getTime() - now.getTime();
  return Math.ceil(ms / 86400000);
}

/** Seeded demo group so judges can explore the full flow in one click. */
export function demoGroup(): Group {
  const mk = (name: string, wishlist: string, interests: string[], avoid: string): Member => ({
    id: uid("m"),
    name,
    wishlist,
    interests,
    avoid,
    joinedAt: new Date().toISOString(),
  });
  const members = [
    mk("Alex", "A good tea for slow mornings, size M socks", ["tea", "hiking", "cozy"], "scented candles"),
    mk("Priya", "Anything for my sketchbook habit", ["art", "drawing", "travel"], "chocolate"),
    mk("Sam", "Board game we can play in 30 minutes", ["games", "board games", "coffee"], "alcohol"),
    mk("Mei", "Coffee gear, I just got a grinder", ["coffee", "cooking", "plants"], "mugs (I have too many)"),
    mk("Jonas", "Trail gear for winter hikes", ["hiking", "outdoors", "photography"], "socks"),
  ];
  const group: Group = {
    id: uid("g"),
    name: "Demo: Office Gift Exchange",
    organizerId: members[0].id,
    budgetCap: 40,
    currency: "USD",
    exchangeDate: "2026-12-24",
    createdAt: new Date().toISOString(),
    members,
    matches: null,
    matchedAt: null,
    qa: [],
  };
  runMatching(group);
  // Seed one anonymous Q&A exchange so the thread UI is visible at once.
  const receiver = members[1];
  group.qa.push(
    {
      id: uid("q"),
      receiverId: receiver.id,
      from: "giver",
      text: "Hi! Do you prefer ink or pencil for sketching?",
      at: new Date().toISOString(),
    },
    {
      id: uid("a"),
      receiverId: receiver.id,
      from: "receiver",
      text: "Ink, fine liners especially. Thank you!",
      at: new Date().toISOString(),
    },
  );
  return group;
}
