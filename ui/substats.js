// ui/substats.js
const el = document.getElementById("substats");

// =========================
// Substat options
// =========================
export const SUBSTAT_OPTIONS = [
  { value: "atk+", label: "Attack +", icon: "elements/Icons/atk+.png" },
  { value: "def+", label: "Defense +", icon: "elements/Icons/def+.png" },
  { value: "hp+", label: "Health +", icon: "elements/Icons/hp+.png" },
  { value: "atk%", label: "Attack %", icon: "elements/Icons/atk%25.png" },
  { value: "def%", label: "Defense %", icon: "elements/Icons/def%25.png" },
  { value: "hp%", label: "Health %", icon: "elements/Icons/hp%25.png" },
  { value: "critChance", label: "Critical Chance %", icon: "elements/Icons/critChance.png" },
  { value: "critDamage", label: "Critical Damage %", icon: "elements/Icons/critDamage.png" },
  { value: "ego", label: "Ego Recovery +", icon: "elements/Icons/ego.png" },
  { value: "extraDamage", label: "Extra Damage %", icon: "elements/Icons/extraDamage.png" },
  { value: "damageOverTime", label: "Damage Over Time %", icon: "elements/Icons/damageOverTime.png" },
];

const OPT_BY_LABEL = new Map(SUBSTAT_OPTIONS.map((o) => [o.label, o]));
const PERCENT_STATS = new Set(SUBSTAT_OPTIONS.filter((o) => o.label.includes("%")).map((o) => o.value));

const optHTML = SUBSTAT_OPTIONS.map(
  (o) => `
    <option value="${o.value}" data-content="
      <span class='d-inline-flex align-items-center'>
        <img src='${o.icon}' alt='' style='width:16px;height:16px;margin-right:8px;object-fit:contain;'>
        <span class='substat-label'>${o.label}</span>
      </span>
    ">${o.label}</option>
  `
).join("");

// =========================
// Main stat options (JS-owned)
// =========================
const MAIN_STAT_OPTIONS = [
  { value: "hp_pct", label: "Health", icon: "elements/Icons/hp+.png" },
  { value: "atk_pct", label: "Attack", icon: "elements/Icons/atk+.png" },
  { value: "def_pct", label: "Defense", icon: "elements/Icons/def+.png"},
  { value: "crit_rate", label: "Crit Rate", icon: "elements/Icons/critChance.png" },
  { value: "crit_dmg", label: "Crit Damage", icon: "elements/Icons/critDamage.png" },
  { value: "ego", label: "Ego Recovery", icon: "elements/Icons/ego.png" },

  { value: "passion_dmg", label: "Passion Damage", icon: "elements/Icons/passion.png" },
  { value: "order_dmg", label: "Order Damage", icon: "elements/Icons/order.png" },
  { value: "justice_dmg", label: "Justice Damage", icon: "elements/Icons/justice.png" },
  { value: "void_dmg", label: "Void Damage", icon: "elements/Icons/void.png" },
  { value: "instinct_dmg", label: "Instinct Damage", icon: "elements/Icons/instinct.png" },
];

// =========================
// Main Stat per-tier rules
// =========================
const FIXED_MAIN_BY_TIER = {
  I: "atk_pct",
  II: "def_pct",
  III: "hp_pct",
};

const ALLOWED_MAIN_BY_TIER = {
  IV: new Set(["atk_pct", "hp_pct", "crit_rate", "crit_dmg"]),
  V: new Set(["atk_pct", "hp_pct", "passion_dmg", "order_dmg", "justice_dmg", "void_dmg", "instinct_dmg"]),
  VI: new Set(["def_pct", "hp_pct", "atk_pct", "ego"]),
};

const TIERS = ["I", "II", "III", "IV", "V", "VI"];

function isFixedTier(tier) {
  return tier === "I" || tier === "II" || tier === "III";
}
function getAllowedSetForTier(tier) {
  return ALLOWED_MAIN_BY_TIER[tier] || new Set();
}

// =========================
// Value rules (%, +)
// =========================
function isPercentStat(statValue) {
  return PERCENT_STATS.has(statValue);
}

function sanitizeValue(raw, allowOneDecimal) {
  let v = String(raw ?? "").trim();
  if (!v) return "";

  v = v.replace(",", ".");
  v = v.replace(/[^\d.]/g, "");

  const firstDot = v.indexOf(".");
  if (firstDot !== -1) {
    v = v.slice(0, firstDot + 1) + v.slice(firstDot + 1).replace(/\./g, "");
  }

  if (allowOneDecimal) {
    const i = v.indexOf(".");
    if (i !== -1) {
      const [a, b = ""] = v.split(".");
      v = a + "." + b.slice(0, 1);
    }
  } else {
    v = v.split(".")[0];
  }

  return v;
}

function applyValueModeForRow(row) {
  const sel = row.querySelector("select");
  const inp = row.querySelector("input");
  if (!sel || !inp) return;

  const percent = isPercentStat(sel.value);
  inp.inputMode = percent ? "decimal" : "numeric";
  inp.step = percent ? "0.1" : "1";
  inp.value = sanitizeValue(inp.value, percent);
}

// =========================
// Row count per rarity/upgrade
// =========================
function countFor(rarity, upgrade) {
  const u = Number(upgrade) || 0;

  if (rarity === "legendary") return u >= 1 ? 4 : 3;
  if (rarity === "rare") return u === 0 ? 2 : u === 1 ? 3 : 4;

  return u === 0 ? 1 : u === 1 ? 2 : u === 2 ? 3 : 4;
}

// =========================
// DOM helpers
// =========================
function getAllSelects() {
  return [...el.querySelectorAll("select.selectpicker")];
}

function readAll() {
  return [...el.children].map((row) => ({
    stat: row.querySelector("select")?.value || "",
    val: row.querySelector("input")?.value || "",
  }));
}

function destroyRow(row) {
  const sel = row.querySelector("select.selectpicker");
  if (sel) $(sel).selectpicker("destroy");
  row.remove();
}

function makeRow(i) {
  const row = document.createElement("div");
  row.className = "d-flex mb-2 align-items-center substat-row";

  row.innerHTML = `
    <select class="selectpicker form-control" data-width="100%" title="Select Substat" name="substat_${i + 1}">
      <option value="" data-hidden="true"></option>
      ${optHTML}
    </select>

    <input
      type="text"
      class="form-control ml-2 substat-value"
      placeholder="Value"
      name="substat_value_${i + 1}"
      inputmode="numeric"
      autocomplete="off"
    >
  `;

  const sel = row.querySelector("select");
  $(sel).selectpicker({ noneSelectedText: "Select Substat", container: false });
  sel.dataset.prevValue = "";

  applyValueModeForRow(row);
  return row;
}

function applyStateToExistingRow(row, i, saved) {
  const sel = row.querySelector("select");
  const inp = row.querySelector("input");
  if (!sel || !inp) return;

  sel.name = `substat_${i + 1}`;
  inp.name = `substat_value_${i + 1}`;

  const nextStat = saved?.stat || "";
  const nextVal = saved?.val || "";

  const statChanged = sel.value !== nextStat;
  if (statChanged) sel.value = nextStat;

  if (inp.value !== nextVal) inp.value = nextVal;

  sel.dataset.prevValue = sel.value || "";

  if (statChanged) {
    // important: use selectpicker API to keep UI in sync
    $(sel).selectpicker("val", sel.value || "");
    $(sel).selectpicker("render");
  }

  applyValueModeForRow(row);
}

// =========================
// Uniqueness + grey indicators
// =========================
let syncQueued = false;

function queueSyncIndicators() {
  if (syncQueued) return;
  syncQueued = true;
  setTimeout(() => {
    syncQueued = false;
    syncDisabledIndicators();
  }, 0);
}

function findMenuRoot(wrap) {
  return (
    wrap.querySelector(".dropdown-menu .inner ul.dropdown-menu") ||
    wrap.querySelector(".dropdown-menu ul.dropdown-menu") ||
    wrap.querySelector(".dropdown-menu")
  );
}

function syncDisabledIndicators() {
  const selects = getAllSelects();
  const allSelected = new Set(selects.map((s) => s.value).filter(Boolean));

  selects.forEach((sel) => {
    const usedElsewhere = new Set(allSelected);
    usedElsewhere.delete(sel.value || "");

    for (const opt of sel.options) {
      if (!opt.value) continue;
      opt.disabled = usedElsewhere.has(opt.value);
    }

    const wrap = sel.closest(".bootstrap-select");
    if (!wrap) return;

    const menu = findMenuRoot(wrap);
    if (!menu) return;

    [...menu.querySelectorAll("li")].forEach((li) => {
      const a = li.querySelector("a");
      if (!a) return;

      const textEl = a.querySelector(".text") || a;
      const label = (textEl.textContent || "").trim();
      if (!label) return;

      const optMatch = OPT_BY_LABEL.get(label);
      if (!optMatch) return;

      const shouldGrey = usedElsewhere.has(optMatch.value) && (sel.value || "") !== optMatch.value;

      li.classList.toggle("unique-disabled", shouldGrey);
      li.classList.toggle("disabled", shouldGrey);

      li.style.opacity = shouldGrey ? "0.35" : "";
      li.style.pointerEvents = shouldGrey ? "none" : "";
      li.style.cursor = shouldGrey ? "not-allowed" : "";

      a.setAttribute("aria-disabled", shouldGrey ? "true" : "false");
      a.tabIndex = shouldGrey ? -1 : 0;
    });

    $(sel).selectpicker("render");
  });
}

function enforceUnique(changedSel) {
  const selects = getAllSelects();
  const chosen = changedSel.value || "";

  if (!chosen) {
    changedSel.dataset.prevValue = "";
    $(changedSel).selectpicker("render");
    queueSyncIndicators();
    return;
  }

  const clash = selects.some((s) => s !== changedSel && s.value === chosen);
  if (clash) {
    const prev = changedSel.dataset.prevValue || "";
    changedSel.value = prev;

    $(changedSel).selectpicker("val", prev);
    $(changedSel).selectpicker("render");
    queueSyncIndicators();
    return;
  }

  changedSel.dataset.prevValue = chosen;
  $(changedSel).selectpicker("render");
  queueSyncIndicators();
}

// =========================
// Tier state helpers
// =========================
function emptyTierState() {
  return { mainStat: "", substats: [] };
}

function getCurrentTier() {
  return document.querySelector('input[name="weapon-tier"]:checked')?.value || "I";
}

function getMainSelect() {
  return document.getElementById("main-stat-select");
}

function readMainStat() {
  return getMainSelect()?.value || "";
}

function tierHasAnySubstatData(state) {
  if (!state) return false;
  return (state.substats || []).some((s) => (s.stat && s.stat !== "") || (s.val && s.val !== ""));
}

// ✅ changed: for tiers I/II/III, ignore mainStat for "has-data"
function tierHasDataForIndicator(tier, state) {
  if (!state) return false;
  if (isFixedTier(tier)) return tierHasAnySubstatData(state);
  return !!state.mainStat || tierHasAnySubstatData(state);
}

function tierIsComplete(state, neededSubstatsCount) {
  if (!state) return false;

  const mainOk = !!(state.mainStat && String(state.mainStat).trim() !== "");
  if (!mainOk) return false;

  const subs = state.substats || [];
  for (let i = 0; i < neededSubstatsCount; i++) {
    const s = subs[i] || { stat: "", val: "" };
    const statOk = !!(s.stat && String(s.stat).trim() !== "");
    const valOk = !!(s.val && String(s.val).trim() !== "");
    if (!statOk || !valOk) return false;
  }
  return true;
}

function removeDuplicateSelections() {
  const seen = new Set();
  getAllSelects().forEach((s) => {
    const v = s.value || "";
    if (!v) {
      s.dataset.prevValue = "";
      return;
    }

    if (seen.has(v)) {
      s.value = "";
      s.dataset.prevValue = "";
      $(s).selectpicker("val", "");
      $(s).selectpicker("render");
      return;
    }

    seen.add(v);
    s.dataset.prevValue = v;
  });
}

// =========================
// Main stat picker (rebuild + UI disable)
// =========================
function buildMainOptionsHTML(list) {
  return `
    <option value="" data-hidden="true"></option>
    ${list
      .map(
        (o) => `
      <option value="${o.value}" data-content="
        <span class='d-inline-flex align-items-center'>
          <img src='${o.icon}' alt='' style='width:16px;height:16px;margin-right:8px;object-fit:contain;'>
          <span class='substat-label'>${o.label}</span>
        </span>
      ">${o.label}</option>
    `
      )
      .join("")}
  `;
}

function setBootstrapSelectDisabled(selectEl, disabled) {
  const $sel = $(selectEl);
  if (disabled) $sel.selectpicker("disable");
  else $sel.selectpicker("enable");

  const wrap = selectEl.closest(".bootstrap-select");
  if (!wrap) return;

  const btn = wrap.querySelector("button.dropdown-toggle");
  if (btn) {
    btn.disabled = !!disabled;
    btn.setAttribute("aria-disabled", disabled ? "true" : "false");
    btn.tabIndex = disabled ? -1 : 0;
  }

  wrap.classList.toggle("disabled", !!disabled);
}

// =========================
// Public
// =========================
export function initSubstats({ initialTierStates, initialTier, onChange } = {}) {
  let lastRarity = null;
  let lastCount = null;

  const tierStates = Object.fromEntries(
    TIERS.map((t) => {
      const saved = initialTierStates?.[t];
      return [
        t,
        saved
          ? { mainStat: saved.mainStat || "", substats: Array.isArray(saved.substats) ? saved.substats : [] }
          : emptyTierState(),
      ];
    })
  );

  // restore the selected tier radio before reading it
  if (initialTier && TIERS.includes(initialTier)) {
    const radio = document.querySelector(`input[name="weapon-tier"][value="${initialTier}"]`);
    if (radio) radio.checked = true;
  }
  let currentTier = getCurrentTier();

  // coalesce many internal updates into one change notification
  let notifyQueued = false;
  function notifyChange() {
    if (!onChange || notifyQueued) return;
    notifyQueued = true;
    setTimeout(() => {
      notifyQueued = false;
      onChange();
    }, 0);
  }

  let suppressMainStatEvent = false;
  let switchingTier = false;

  // ✅ NEW: suppress substat select/value events while we programmatically restore state
  let suppressSubstatEvents = false;

  function rebuildMainPicker({ allowedList, selectedValue, disabled }) {
    const mainSel = getMainSelect();
    if (!mainSel) return;

    suppressMainStatEvent = true;
    try {
      if (mainSel.closest(".bootstrap-select")) {
        $(mainSel).selectpicker("destroy");
      }

      mainSel.innerHTML = buildMainOptionsHTML(allowedList);
      mainSel.value = selectedValue || "";

      $(mainSel).selectpicker({
        noneSelectedText: "Main Stat",
        container: false,
      });

      $(mainSel).selectpicker("val", mainSel.value || "");
      $(mainSel).selectpicker("render");

      setBootstrapSelectDisabled(mainSel, disabled);
    } finally {
      suppressMainStatEvent = false;
    }
  }

  function applyMainStatRulesForTier(tier) {
    const state = tierStates[tier] || emptyTierState();

    if (isFixedTier(tier)) {
      const forced = FIXED_MAIN_BY_TIER[tier] || "";
      state.mainStat = forced;

      const forcedOpt = MAIN_STAT_OPTIONS.find((o) => o.value === forced);
      const list = forcedOpt ? [forcedOpt] : [];

      rebuildMainPicker({ allowedList: list, selectedValue: forced, disabled: true });
      tierStates[tier] = state;
      return;
    }

    const allowedSet = getAllowedSetForTier(tier);
    const allowedList = MAIN_STAT_OPTIONS.filter((o) => allowedSet.has(o.value));

    const saved = state.mainStat || "";
    const next = saved && allowedSet.has(saved) ? saved : "";
    state.mainStat = next;

    rebuildMainPicker({ allowedList, selectedValue: next, disabled: false });
    tierStates[tier] = state;
  }

  function syncTierIndicators() {
    const required = el.children.length;

    document.querySelectorAll('input[name="weapon-tier"]').forEach((input) => {
      const tier = input.value;
      const label = input.closest("label");
      if (!label) return;

      const state = tierStates[tier];
      label.classList.toggle("has-data", tierHasDataForIndicator(tier, state));
      label.classList.toggle("is-complete", tierIsComplete(state, required));
    });

    notifyChange();
  }

  function saveTier(tier) {
    // keep data of rows that are currently hidden (lower upgrade level),
    // so raising the level again brings them back
    const visible = readAll();
    const hidden = (tierStates[tier]?.substats || []).slice(visible.length);
    tierStates[tier] = { mainStat: readMainStat(), substats: [...visible, ...hidden] };
    syncTierIndicators();
  }

  function applyTierState(tier) {
    // ✅ critical: suppress substat handlers while we restore DOM + selectpicker values
    suppressSubstatEvents = true;
    try {
      applyMainStatRulesForTier(tier);

      const state = tierStates[tier] || emptyTierState();
      const saved = (state.substats || []).slice(0, el.children.length);

      [...el.children].forEach((row, i) => {
        applyStateToExistingRow(row, i, saved[i] || { stat: "", val: "" });
      });

      removeDuplicateSelections();
      [...el.children].forEach(applyValueModeForRow);

      queueSyncIndicators();
      syncTierIndicators();
    } finally {
      suppressSubstatEvents = false;
    }
  }

  function hardRebuild(count) {
    suppressSubstatEvents = true;
    try {
      while (el.firstChild) destroyRow(el.firstChild);
      for (let i = 0; i < count; i++) el.appendChild(makeRow(i));

      applyTierState(currentTier);
      saveTier(currentTier);
    } finally {
      suppressSubstatEvents = false;
    }
  }

  function updateFromState({ rarity, currentUpgrade }) {
    saveTier(currentTier);

    const needed = countFor(rarity, currentUpgrade);
    const rarityChanged = lastRarity !== null && rarity !== lastRarity;

    if (!rarityChanged && lastCount === needed && el.children.length === needed) return;

    lastRarity = rarity;
    lastCount = needed;

    if (rarityChanged) return hardRebuild(needed);

    suppressSubstatEvents = true;
    try {
      while (el.children.length > needed) destroyRow(el.lastElementChild);
      while (el.children.length < needed) el.appendChild(makeRow(el.children.length));

      applyTierState(currentTier);
      saveTier(currentTier);
    } finally {
      suppressSubstatEvents = false;
    }
  }

  // =========================
  // Events
  // =========================
  document.getElementById("reset-substats")?.addEventListener("click", () => {
    switchingTier = true;
    suppressMainStatEvent = true;
    suppressSubstatEvents = true;
    try {
      // wipe all tier memory
      TIERS.forEach((t) => (tierStates[t] = emptyTierState()));

      // clear substats UI
      [...el.querySelectorAll("select.selectpicker")].forEach((sel) => {
        sel.value = "";
        sel.dataset.prevValue = "";
        $(sel).selectpicker("val", "");
        $(sel).selectpicker("render");
      });
      [...el.querySelectorAll("input")].forEach((inp) => (inp.value = ""));

      // clear CURRENT tier mainstat (state + DOM) before rebuild
      tierStates[currentTier].mainStat = "";
      const mainSel = getMainSelect();
      if (mainSel) mainSel.value = "";

      // rebuild mainstat according to current tier rules (fixed tiers will re-force)
      applyMainStatRulesForTier(currentTier);

      queueSyncIndicators();
      syncTierIndicators();
    } finally {
      suppressSubstatEvents = false;
      suppressMainStatEvent = false;
      switchingTier = false;
    }
  });

  document.querySelectorAll('input[name="weapon-tier"]').forEach((r) => {
    r.addEventListener("change", () => {
      const nextTier = getCurrentTier();
      if (nextTier === currentTier) return;

      switchingTier = true;
      suppressMainStatEvent = true;
      suppressSubstatEvents = true;
      try {
        saveTier(currentTier);
        currentTier = nextTier;
        applyTierState(currentTier);
      } finally {
        suppressSubstatEvents = false;
        suppressMainStatEvent = false;
        switchingTier = false;
      }
    });
  });

  // ✅ FIXED: guard against programmatic val/render during tier restore/rebuild
  $(el).on("changed.bs.select", "select.selectpicker", function () {
    if (suppressSubstatEvents || switchingTier) return;

    enforceUnique(this);

    const row = this.closest(".substat-row");
    if (row) applyValueModeForRow(row);

    saveTier(currentTier);
  });

  $(document).on("changed.bs.select", "#main-stat-select", function () {
    if (suppressMainStatEvent || switchingTier) return;

    const tier = currentTier;

    if (isFixedTier(tier)) {
      tierStates[tier].mainStat = FIXED_MAIN_BY_TIER[tier] || "";
      applyMainStatRulesForTier(tier);
      saveTier(tier);
      return;
    }

    tierStates[tier].mainStat = this.value || "";
    saveTier(tier);
  });

  $(el).on("shown.bs.select", "select.selectpicker", queueSyncIndicators);
  $(el).on("click", ".bootstrap-select .dropdown-toggle", queueSyncIndicators);

  // ✅ FIXED: guard input events during restore/rebuild too
  el.addEventListener("input", (e) => {
    if (suppressSubstatEvents || switchingTier) return;

    const inp = e.target;
    if (!(inp instanceof HTMLInputElement)) return;
    if (!inp.closest(".substat-row")) return;
    if (!String(inp.name || "").startsWith("substat_value_")) return;

    const row = inp.closest(".substat-row");
    const sel = row?.querySelector("select");
    const percent = sel ? isPercentStat(sel.value) : false;

    const cleaned = sanitizeValue(inp.value, percent);
    if (inp.value !== cleaned) inp.value = cleaned;

    saveTier(currentTier);
  });

  // =========================
  // Initial
  // =========================
  queueSyncIndicators();
  if (el.children.length === 0) el.appendChild(makeRow(0));

  applyTierState(currentTier);
  saveTier(currentTier);
  syncTierIndicators();

  return {
    updateFromState,
    readSubstatsFromDOM: readAll,
    getCurrentTier: () => currentTier,
    getVisibleCount: () => el.children.length,
    // deep-ish copy so callers can't mutate internal state
    getTierStates: () =>
      Object.fromEntries(
        TIERS.map((t) => [t, { mainStat: tierStates[t].mainStat, substats: tierStates[t].substats.map((x) => ({ ...x })) }])
      ),
  };
}
