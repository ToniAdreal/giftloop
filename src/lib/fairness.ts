/**
 * Budget guardrails and draw fairness report.
 *
 * Guardrails: every suggestion carries an estimated price; anything above
 * the group budget cap is flagged so givers see the overage before buying.
 *
 * Fairness: after a draw, the report checks the three properties members
 * actually ask about — nobody drew themselves, nobody receives twice, and
 * mutual pairs (A→B and B→A) are counted so organizers can re-draw when
 * the group prefers to avoid them.
 */

import type { Group, Suggestion } from "./types";

export interface BudgetCheck {
  ok: boolean;
  overBy: number;
  message: string;
}

export function checkBudget(estPrice: number, budgetCap: number, currency = "USD"): BudgetCheck {
  if (budgetCap <= 0) {
    return { ok: true, overBy: 0, message: "No budget cap set for this group." };
  }
  if (estPrice <= budgetCap) {
    return { ok: true, overBy: 0, message: `Within the ${currency} ${budgetCap} cap.` };
  }
  const overBy = Math.round((estPrice - budgetCap) * 100) / 100;
  return {
    ok: false,
    overBy,
    message: `${currency} ${overBy} over the ${currency} ${budgetCap} cap.`,
  };
}

export function flagOverBudget(suggestions: Suggestion[], budgetCap: number, currency = "USD") {
  return suggestions.map((s) => ({ suggestion: s, budget: checkBudget(s.estPrice, budgetCap, currency) }));
}

export interface FairnessReport {
  memberCount: number;
  selfDraws: string[];
  duplicateReceivers: string[];
  mutualPairs: [string, string][];
  unmatchedGivers: string[];
  verdict: string;
}

export function fairnessReport(group: Group): FairnessReport {
  const ids = group.members.map((m) => m.id);
  const matches = group.matches ?? {};
  const receivers = Object.values(matches);

  const selfDraws = ids.filter((id) => matches[id] === id);
  const seen = new Set<string>();
  const duplicateReceivers: string[] = [];
  for (const r of receivers) {
    if (seen.has(r) && !duplicateReceivers.includes(r)) duplicateReceivers.push(r);
    seen.add(r);
  }
  const mutualPairs: [string, string][] = [];
  for (const id of ids) {
    const other = matches[id];
    if (other && matches[other] === id && id < other) mutualPairs.push([id, other]);
  }
  const unmatchedGivers = ids.filter((id) => !(id in matches));

  const clean = selfDraws.length === 0 && duplicateReceivers.length === 0 && unmatchedGivers.length === 0;
  const verdict = !group.matches
    ? "Draw has not run yet."
    : clean
      ? mutualPairs.length === 0
        ? "Fair draw: everyone gives once, receives once, no mutual pairs."
        : `Fair draw with ${mutualPairs.length} mutual pair(s). Re-draw if the group prefers none.`
      : "Draw needs a re-run: see the flagged entries.";

  return { memberCount: ids.length, selfDraws, duplicateReceivers, mutualPairs, unmatchedGivers, verdict };
}

export function shareableSummary(group: Group): string {
  const report = fairnessReport(group);
  const lines = [
    `${group.name} — gift exchange summary`,
    `Members: ${report.memberCount}`,
    `Budget cap: ${group.currency} ${group.budgetCap}`,
    `Exchange date: ${group.exchangeDate}`,
    `Draw status: ${group.matches ? "matched" : "not matched yet"}`,
    `Fairness: ${report.verdict}`,
  ];
  return lines.join("\n");
}
