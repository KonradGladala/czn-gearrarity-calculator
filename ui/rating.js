// ui/rating.js
// Pure rating math — no DOM, no jQuery — so it can be unit tested with `npm test`.
//
// Model
// -----
// * A fragment starts with N substats (legendary 3, rare 2, uncommon 1).
// * Every upgrade is one more "roll": it either unlocks a new substat (until 4 exist)
//   or boosts an existing one. So total rolls = starting substats + upgrade level.
// * A substat's "roll value" is   value / maxSingleRoll   (1.0 = one perfect roll).
// * Score = Σ weight × rollValue over the substats.
// * Best possible score for this rarity/upgrade = every roll perfect, the highest-weighted
//   stats in the slots and all boost rolls landing on the single best stat.
// * Rating % = score / best.

export const INITIAL_SUBSTATS = { legendary: 3, rare: 2, uncommon: 1 };
export const MAX_SUBSTAT_SLOTS = 4;

export const GRADES = [
  { min: 85, grade: "S" },
  { min: 70, grade: "A" },
  { min: 55, grade: "B" },
  { min: 40, grade: "C" },
  { min: 0, grade: "D" },
];

/** How many substat slots and boost rolls a fragment has at this upgrade level. */
export function rollBudget(rarity, upgrade) {
  const initial = INITIAL_SUBSTATS[rarity] ?? 3;
  const total = initial + Math.max(0, Number(upgrade) || 0);
  const slots = Math.min(total, MAX_SUBSTAT_SLOTS);
  return { slots, boosts: total - slots, total };
}

/** Accepts `12.5`, `{ max: 12.5 }` or `{ min: 10, max: 12.5 }`; returns the max single roll or null. */
export function maxRollOf(entry) {
  if (typeof entry === "number") return entry > 0 ? entry : null;
  if (entry && typeof entry === "object") {
    const m = Number(entry.max);
    return Number.isFinite(m) && m > 0 ? m : null;
  }
  return null;
}

/** Weight resolution: flat mode → 1; else user weight → agent preset weight → 1. */
export function weightFor(stat, { flat = false, userWeights = {}, agentWeights = {} } = {}) {
  if (flat) return 1;
  const u = userWeights?.[stat];
  if (Number.isFinite(u)) return u;
  const a = Number(agentWeights?.[stat]);
  if (Number.isFinite(a)) return a;
  return 1;
}

export function gradeFor(pct) {
  return GRADES.find((g) => pct >= g.min)?.grade ?? "D";
}

/**
 * @param {object} p
 * @param {string} p.rarity           legendary | rare | uncommon
 * @param {number} p.upgrade          current upgrade level
 * @param {{stat:string,val:string|number}[]} p.substats  visible substat rows
 * @param {Record<string, any>} p.rollValues  roll table for this rarity (stat -> entry)
 * @param {object} p.weightOpts       see weightFor
 */
export function rateFragment({ rarity, upgrade, substats = [], rollValues = {}, weightOpts = {} }) {
  const budget = rollBudget(rarity, upgrade);

  const rows = [];
  for (const s of substats) {
    if (!s?.stat) continue;
    const value = parseFloat(s.val);
    const maxRoll = maxRollOf(rollValues[s.stat]);
    const weight = weightFor(s.stat, weightOpts);
    const maxPossible = maxRoll != null ? maxRoll * (1 + budget.boosts) : null;

    const row = { stat: s.stat, value: Number.isFinite(value) ? value : null, maxRoll, weight, maxPossible };
    row.missingData = maxRoll == null;
    row.rolls = row.value != null && maxRoll != null ? row.value / maxRoll : null;
    row.score = row.rolls != null ? row.rolls * weight : null;
    row.overLimit = row.value != null && maxPossible != null && row.value > maxPossible + 1e-9;
    rows.push(row);
  }

  // Ceiling: best weights among stats we have roll data for
  const weights = Object.keys(rollValues)
    .filter((k) => maxRollOf(rollValues[k]) != null)
    .map((k) => weightFor(k, weightOpts))
    .sort((a, b) => b - a);

  let best = 0;
  if (weights.length) {
    for (let i = 0; i < budget.slots && i < weights.length; i++) best += Math.max(0, weights[i]);
    best += budget.boosts * Math.max(0, weights[0]);
  }

  const scored = rows.filter((r) => r.score != null);
  const score = scored.reduce((sum, r) => sum + r.score, 0);
  const rollsUsed = scored.reduce((sum, r) => sum + r.rolls, 0);
  const pct = best > 0 && scored.length ? Math.max(0, Math.min(100, (score / best) * 100)) : null;

  return {
    rows,
    budget,
    score,
    best,
    rollsUsed,
    pct,
    grade: pct != null ? gradeFor(pct) : null,
    hasAnyRollData: weights.length > 0,
    missingStats: rows.filter((r) => r.missingData).map((r) => r.stat),
    hasInput: rows.some((r) => r.value != null),
  };
}
