import { test } from "node:test";
import assert from "node:assert/strict";
import { rollBudget, maxRollOf, weightFor, rateFragment, gradeFor } from "../ui/rating.js";

test("roll budget = starting substats + upgrades, max 4 slots", () => {
  assert.deepEqual(rollBudget("legendary", 0), { slots: 3, boosts: 0, total: 3 });
  assert.deepEqual(rollBudget("legendary", 5), { slots: 4, boosts: 4, total: 8 });
  assert.deepEqual(rollBudget("rare", 4), { slots: 4, boosts: 2, total: 6 });
  assert.deepEqual(rollBudget("uncommon", 3), { slots: 4, boosts: 0, total: 4 });
});

test("maxRollOf accepts number, {max}, {min,max}; rejects null/garbage", () => {
  assert.equal(maxRollOf(5), 5);
  assert.equal(maxRollOf({ max: 7 }), 7);
  assert.equal(maxRollOf({ min: 1, max: 2 }), 2);
  assert.equal(maxRollOf(null), null);
  assert.equal(maxRollOf("x"), null);
  assert.equal(maxRollOf(0), null);
});

test("weights: flat > user > agent > 1", () => {
  assert.equal(weightFor("atk%", { flat: true, userWeights: { "atk%": 3 } }), 1);
  assert.equal(weightFor("atk%", { userWeights: { "atk%": 3 }, agentWeights: { "atk%": 2 } }), 3);
  assert.equal(weightFor("atk%", { agentWeights: { "atk%": 2 } }), 2);
  assert.equal(weightFor("atk%", {}), 1);
  assert.equal(weightFor("atk%", { userWeights: { "atk%": 0 } }), 0);
});

const table = { "atk%": 5, critChance: 3, critDamage: 6, "hp+": 100, ego: null };

test("perfect fragment rates 100%", () => {
  const r = rateFragment({
    rarity: "legendary",
    upgrade: 5,
    substats: [
      { stat: "atk%", val: "25" }, // 5 perfect rolls (1 + 4 boosts)
      { stat: "critChance", val: "3" },
      { stat: "critDamage", val: "6" },
      { stat: "hp+", val: "100" },
    ],
    rollValues: table,
  });
  assert.equal(r.pct, 100);
  assert.equal(r.grade, "S");
  assert.equal(r.rollsUsed, 8);
});

test("weights change the ceiling and the score", () => {
  const r = rateFragment({
    rarity: "legendary",
    upgrade: 0,
    substats: [{ stat: "hp+", val: "100" }, { stat: "atk%", val: "5" }, { stat: "critChance", val: "3" }],
    rollValues: table,
    weightOpts: { userWeights: { "hp+": 0, critDamage: 2 } },
  });
  // best = 2 (critDamage) + 1 + 1 = 4 ; score = 0 + 1 + 1 = 2
  assert.equal(r.best, 4);
  assert.equal(r.score, 2);
  assert.equal(r.pct, 50);
});

test("stats without data are reported and excluded", () => {
  const r = rateFragment({ rarity: "legendary", upgrade: 0, substats: [{ stat: "ego", val: "4" }], rollValues: table });
  assert.deepEqual(r.missingStats, ["ego"]);
  assert.equal(r.pct, null);
});

test("over-limit values are flagged", () => {
  const r = rateFragment({ rarity: "legendary", upgrade: 0, substats: [{ stat: "atk%", val: "6" }], rollValues: table });
  assert.equal(r.rows[0].overLimit, true);
});

test("no roll data at all → no rating", () => {
  const r = rateFragment({ rarity: "rare", upgrade: 1, substats: [{ stat: "atk%", val: "4" }], rollValues: { "atk%": null } });
  assert.equal(r.hasAnyRollData, false);
  assert.equal(r.pct, null);
});

test("grades", () => {
  assert.equal(gradeFor(90), "S");
  assert.equal(gradeFor(70), "A");
  assert.equal(gradeFor(10), "D");
});
