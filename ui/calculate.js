// ui/calculate.js
// Renders the Rating card from the current UI state.

import { SUBSTAT_OPTIONS } from "./substats.js";
import { rateFragment, gradeFor } from "./rating.js";
import { load, save } from "./storage.js";

const SUBSTATS_URL = new URL("../data/substats.json", import.meta.url).toString();
const TIERS = ["I", "II", "III", "IV", "V", "VI"];
const RARITY_LABEL = { legendary: "Legendary", rare: "Rare", uncommon: "Uncommon" };
const OPT = new Map(SUBSTAT_OPTIONS.map((o) => [o.value, o]));

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function fmtValue(stat, v) {
  if (v == null) return "—";
  const pct = OPT.get(stat)?.label.includes("%");
  return pct ? `${(+v).toFixed(1)}%` : `${Math.round(v)}`;
}
// table heading with a short form for small phones
const h = (full, short) => `<span class="h-full">${full}</span><span class="h-short">${short}</span>`;
const fmt = (n, d = 2) => (n == null ? "—" : (+n).toFixed(d).replace(/\.?0+$/, "") || "0");

export function initCalculate({ getRarityState, substatsApi, settingsApi, getAgent }) {
  const body = document.querySelector("#rating-card .rating-body");
  const advToggle = document.getElementById("advancedToggle");
  if (!body) return { render: () => {} };

  let rollTable = null; // { legendary: {...}, rare: {...}, uncommon: {...} }
  let loadError = null;
  let isPlaceholder = false;

  if (advToggle) {
    advToggle.checked = !!load("advanced", false);
    advToggle.addEventListener("change", () => {
      save("advanced", advToggle.checked);
      render();
    });
  }

  fetch(SUBSTATS_URL, { cache: "no-store" })
    .then((r) => {
      if (!r.ok) throw new Error(`substats.json HTTP ${r.status}`);
      return r.json();
    })
    .then((json) => {
      rollTable = json?.rollValues || {};
      isPlaceholder = json?.placeholder === true;
    })
    .catch((e) => {
      console.error("[Rating] substats.json failed to load:", e);
      loadError = e;
      rollTable = {};
    })
    .finally(render);

  function weightOpts() {
    return {
      flat: settingsApi.isFlat(),
      userWeights: settingsApi.getWeights(),
      agentWeights: getAgent()?.weights || {},
    };
  }

  function rateTier(tierState, rarity, upgrade, count) {
    return rateFragment({
      rarity,
      upgrade,
      substats: (tierState?.substats || []).slice(0, count),
      rollValues: rollTable?.[rarity] || {},
      weightOpts: weightOpts(),
    });
  }

  function updateInputHints(result) {
    const showMax = settingsApi.showMaxRolls();
    const byStat = new Map(result.rows.map((r) => [r.stat, r]));
    document.querySelectorAll("#substats .substat-row").forEach((row) => {
      const stat = row.querySelector("select")?.value;
      const inp = row.querySelector("input");
      if (!inp) return;
      const r = stat ? byStat.get(stat) : null;
      inp.placeholder = showMax && r?.maxPossible != null ? `max ${fmtValue(stat, r.maxPossible)}` : "Value";
      inp.classList.toggle("is-invalid", !!r?.overLimit);
      inp.title = r?.overLimit ? `Higher than the max possible (${fmtValue(stat, r.maxPossible)})` : "";
    });
  }

  function statTable(result) {
    const showMax = settingsApi.showMaxRolls();
    const showScore = settingsApi.showScorePerStat();
    const rows = result.rows
      .map((r) => {
        const o = OPT.get(r.stat);
        return `<tr class="${r.missingData ? "is-missing" : ""}${r.overLimit ? " is-over" : ""}">
          <td><span class="stat"><img src="${esc(o?.icon)}" alt=""><span>${esc(o?.label || r.stat)}</span></span></td>
          <td class="num">${fmtValue(r.stat, r.value)}</td>
          ${showMax ? `<td class="num">${r.maxPossible != null ? fmtValue(r.stat, r.maxPossible) : "—"}</td>` : ""}
          <td class="num">${r.missingData ? '<span class="muted">no data</span>' : fmt(r.rolls)}</td>
          <td class="num">×${fmt(r.weight)}</td>
          ${showScore ? `<td class="num">${fmt(r.score)}</td>` : ""}
        </tr>`;
      })
      .join("");

    return `<div class="rating-table-wrap"><table class="rating-table">
      <thead><tr>
        <th>Substat</th><th class="num">${h("Value","Val")}</th>
        ${showMax ? `<th class="num">${h("Max","Max")}</th>` : ""}
        <th class="num" title="Value divided by one perfect roll">${h("Rolls","Rolls")}</th>
        <th class="num">${h("Weight","Wt")}</th>
        ${showScore ? `<th class="num">${h("Score","Pts")}</th>` : ""}
      </tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function meter(pct, grade, big = false) {
    return `<div class="rating-meter${big ? " big" : ""}">
      <div class="rating-bar"><div class="rating-fill grade-${grade || "none"}" style="width:${pct ?? 0}%"></div></div>
      <span class="rating-pct">${pct != null ? `${pct.toFixed(1)}%` : "—"}</span>
      ${grade ? `<span class="rating-grade grade-${grade}">${grade}</span>` : ""}
    </div>`;
  }

  function characterSection(rarity, upgrade, count) {
    const states = substatsApi.getTierStates();
    const results = TIERS.map((t) => ({ tier: t, res: rateTier(states[t], rarity, upgrade, count) }));
    const rated = results.filter((x) => x.res.pct != null);
    const avg = rated.length ? rated.reduce((s, x) => s + x.res.pct, 0) / rated.length : null;
    const avgGrade = avg != null ? gradeFor(avg) : null;

    return `<div class="rating-section">
      <div class="rating-section-title">Entire Character <span class="muted">(${rated.length}/6 fragments rated)</span></div>
      ${meter(avg, avgGrade, true)}
      <div class="tier-list">
        ${results
          .map(
            (x) => `<div class="tier-line${x.tier === substatsApi.getCurrentTier() ? " current" : ""}">
              <span class="tier-name">${x.tier}</span>${meter(x.res.pct, x.res.grade)}
            </div>`
          )
          .join("")}
      </div>
      <p class="rating-note">All six fragments are rated at the selected rarity and upgrade level.</p>
    </div>`;
  }

  function render() {
    const { rarity, currentUpgrade } = getRarityState();
    const count = substatsApi.getVisibleCount();
    const states = substatsApi.getTierStates();
    const tier = substatsApi.getCurrentTier();

    if (rollTable == null) {
      body.innerHTML = `<p class="muted">Loading…</p>`;
      return;
    }

    const result = rateTier(states[tier], rarity, currentUpgrade, count);
    updateInputHints(result);

    const parts = [];
    const b = result.budget;
    parts.push(`<div class="rating-summary">
      <span class="badge rarity-badge">${RARITY_LABEL[rarity] || rarity} +${currentUpgrade}</span>
      <span class="muted">Tier ${tier} · ${b.total} rolls (${b.slots} substats${b.boosts ? ` + ${b.boosts} boost${b.boosts > 1 ? "s" : ""}` : ""})</span>
    </div>`);

    if (loadError) {
      parts.push(`<div class="rating-notice">Couldn't load <code>data/substats.json</code>. Check the browser console.</div>`);
    } else if (isPlaceholder && result.hasAnyRollData) {
      parts.push(`<div class="rating-notice">Using <b>example roll values</b>, not real game data, so treat scores as a preview.</div>`);
    } else if (!result.hasAnyRollData) {
      parts.push(`<div class="rating-notice">
        Roll values for <b>${RARITY_LABEL[rarity] || rarity}</b> fragments aren't set yet.
        Add the max value of one roll for each substat to <code>data/substats.json</code> to enable the rating.
      </div>`);
    }

    if (!result.hasInput) {
      parts.push(`<p class="muted rating-empty">Pick substats and enter their values in <b>Gear Stats</b> to see the rating.</p>`);
    } else {
      if (result.hasAnyRollData) {
        parts.push(`<div class="rating-section">
          <div class="rating-section-title">This Fragment</div>
          ${meter(result.pct, result.grade, true)}
          <div class="muted rating-rolls">Roll value ${fmt(result.rollsUsed)} / ${b.total} · score ${fmt(result.score)} of ${fmt(result.best)} possible</div>
        </div>`);
      }
      parts.push(statTable(result));
      if (result.hasAnyRollData && result.missingStats.length) {
        parts.push(`<p class="rating-note">Stats marked "no data" are left out of the rating.</p>`);
      }
      if (result.rows.some((r) => r.overLimit)) {
        parts.push(`<p class="rating-note warn">A value is higher than this fragment can roll. Check the value, rarity and upgrade level.</p>`);
      }
    }

    if (advToggle?.checked && result.hasAnyRollData) {
      parts.push(characterSection(rarity, currentUpgrade, count));
    }

    body.innerHTML = parts.join("");
  }

  return { render };
}
