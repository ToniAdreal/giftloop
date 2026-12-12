import type { Group, QaMessage } from "./types";
import { giverOf, receiverOf } from "./matching";

/**
 * Anonymous Q&A permissions.
 * A thread belongs to a receiver. Only that receiver's matched giver may
 * ask questions in it (anonymously), and only the receiver may answer.
 * Nobody else can read or write the thread through these helpers.
 */

export function canAsk(group: Group, actorId: string, receiverId: string): boolean {
  if (!group.matches) return false;
  if (actorId === receiverId) return false;
  return receiverOf(group.matches, actorId) === receiverId;
}

export function canAnswer(group: Group, actorId: string, receiverId: string): boolean {
  if (!group.matches) return false;
  return actorId === receiverId && giverOf(group.matches, receiverId) !== null;
}

export function canViewThread(group: Group, actorId: string, receiverId: string): boolean {
  return canAsk(group, actorId, receiverId) || canAnswer(group, actorId, receiverId);
}

export function askQuestion(group: Group, actorId: string, receiverId: string, text: string, now = new Date()): QaMessage {
  if (!canAsk(group, actorId, receiverId)) {
    throw new Error("Only the matched secret giver can ask in this thread.");
  }
  const clean = text.trim();
  if (!clean) throw new Error("Question cannot be empty.");
  const msg: QaMessage = {
    id: `q-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    receiverId,
    from: "giver",
    text: clean,
    at: now.toISOString(),
  };
  group.qa.push(msg);
  return msg;
}

export function answerQuestion(group: Group, actorId: string, text: string, now = new Date()): QaMessage {
  if (!canAnswer(group, actorId, actorId)) {
    throw new Error("Only the receiver can answer in their own thread.");
  }
  const clean = text.trim();
  if (!clean) throw new Error("Answer cannot be empty.");
  const msg: QaMessage = {
    id: `a-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    receiverId: actorId,
    from: "receiver",
    text: clean,
    at: now.toISOString(),
  };
  group.qa.push(msg);
  return msg;
}

export function threadFor(group: Group, receiverId: string): QaMessage[] {
  return group.qa.filter((m) => m.receiverId === receiverId);
}
