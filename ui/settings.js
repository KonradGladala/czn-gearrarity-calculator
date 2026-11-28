// ui/settings.js

const MAIN_STAT_OPTIONS = [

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

  { value: "passion_dmg", label: "Passion Damage", icon: "elements/Icons/passion.png" },
  { value: "order_dmg", label: "Order Damage", icon: "elements/Icons/order.png" },
  { value: "justice_dmg", label: "Justice Damage", icon: "elements/Icons/justice.png" },
  { value: "void_dmg", label: "Void Damage", icon: "elements/Icons/void.png" },
  { value: "instinct_dmg", label: "Instinct Damage", icon: "elements/Icons/instinct.png" },
];

import { load, save } from "./storage.js";

const CHECKBOX_IDS = ["showMaxRolls", "useFlatDist", "showScorePerStat"];

function sanitizeWeight(raw) {
  let v = String(raw ?? "").replace(",", ".").replace(/[^\d.]/g, "");
  const dot = v.indexOf(".");
  if (dot !== -1) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, "").slice(0, 2);
  return v;
}

/**
 * Settings card: display toggles + per-stat weights.
 * Returns an API the rating uses; `onChange` fires whenever anything changes.
 */
export function initSettings({ onChange } = {}) {
  const select = document.querySelector(".settings-mirror");
  const input = document.querySelector(".settings-mirror-value");
  const flatCheckbox = document.getElementById("useFlatDist");

  const saved = load("settings", {}) || {};

  // { [statValue]: "1.5" } — user-entered weights
  const statValues = { ...(saved.weights || {}) };

  const persist = () => {
    save("settings", {
      weights: statValues,
      checks: Object.fromEntries(CHECKBOX_IDS.map((id) => [id, !!document.getElementById(id)?.checked])),
    });
  };
  const changed = () => {
    persist();
    onChange?.();
  };

  // restore checkboxes
  CHECKBOX_IDS.forEach((id) => {
    const cb = document.getElementById(id);
    if (!cb) return;
    if (saved.checks && id in saved.checks) cb.checked = !!saved.checks[id];
    if (id !== "useFlatDist") cb.addEventListener("change", changed);
  });

  const api = {
    isFlat: () => !!flatCheckbox?.checked,
    showMaxRolls: () => !!document.getElementById("showMaxRolls")?.checked,
    showScorePerStat: () => !!document.getElementById("showScorePerStat")?.checked,
    /** user weights as numbers (only stats the user filled in) */
    getWeights: () => {
      const out = {};
      for (const [k, v] of Object.entries(statValues)) {
        const n = parseFloat(v);
        if (Number.isFinite(n)) out[k] = n;
      }
      return out;
    },
  };

  if (!select || !input) return api;

  // Populate dropdown
  select.innerHTML = `
    <option value="" data-hidden="true"></option>
    ${MAIN_STAT_OPTIONS.map(o => `
      <option value="${o.value}" data-content="
        <span class='d-inline-flex align-items-center'>
          <img src='${o.icon}' alt='' style='width:16px;height:16px;margin-right:8px;object-fit:contain;'>
          <span class='substat-label'>${o.label}</span>
        </span>
      ">${o.label}</option>
    `).join("")}
  `;

  $(select).selectpicker({ noneSelectedText: "Select Stat", container: false, dropupAuto: false });

  input.placeholder = "Weight";
  input.inputMode = "decimal";

  // Update input value based on dropdown and flat mode
  const updateInput = () => {
    const val = select.value;

    if (flatCheckbox?.checked) {
      input.value = "1.0"; // Always show flat value
      return;
    }

    input.value = val ? (statValues[val] || "") : "";
  };

  $(select).on("changed.bs.select", updateInput);

  // Save user input (only when not using flat mode)
  input.addEventListener("input", () => {
    const val = select.value;
    if (!val || flatCheckbox?.checked) return;
    const cleaned = sanitizeWeight(input.value);
    if (cleaned !== input.value) input.value = cleaned;
    if (cleaned === "") delete statValues[val];
    else statValues[val] = cleaned;
    changed();
  });

  // Toggle lock/unlock for flat mode
  const toggleLock = () => {
    const locked = !!flatCheckbox?.checked;

    select.disabled = locked;
    input.disabled = locked;

    const btn = select.closest(".bootstrap-select")?.querySelector("button");
    if (btn) {
      btn.disabled = locked;
      btn.setAttribute("aria-disabled", locked ? "true" : "false");
      btn.tabIndex = locked ? -1 : 0;
    }

    updateInput();
    $(select).selectpicker("refresh");
  };

  flatCheckbox?.addEventListener("change", () => {
    toggleLock();
    changed();
  });

  // Apply initial state
  toggleLock();

  return api;
}
