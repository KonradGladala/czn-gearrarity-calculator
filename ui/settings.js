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

// settings.js
export function initSettings() {
  const select = document.querySelector(".settings-mirror");
  const input = document.querySelector(".settings-mirror-value");
  const flatCheckbox = document.getElementById("useFlatDist");

  if (!select) return;

  // Store the value for each stat
  const statValues = {}; // { [statValue]: userInputValue }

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

  // Initialize selectpicker
  $(select).selectpicker({ noneSelectedText: "Select Stat", container: false, dropupAuto: false });

  // Update input value based on dropdown and flat mode
  const updateInput = () => {
    const val = select.value;

    if (flatCheckbox.checked) {
      input.value = "1.0"; // Always show flat value
      return;
    }

    input.value = val ? (statValues[val] || "") : "";
  };

  $(select).on("changed.bs.select", updateInput);

  // Save user input (only when not using flat mode)
  input.addEventListener("input", () => {
    const val = select.value;
    if (!val || flatCheckbox.checked) return;
    statValues[val] = input.value;
  });

  // Toggle lock/unlock for flat mode
  const toggleLock = () => {
    const locked = flatCheckbox.checked;

    // Disable input and dropdown button when flat mode
    select.disabled = locked;
    input.disabled = locked;

    const btn = select.closest(".bootstrap-select")?.querySelector("button");
    if (btn) {
      btn.disabled = locked;
      btn.setAttribute("aria-disabled", locked ? "true" : "false");
      btn.tabIndex = locked ? -1 : 0;
    }

    // Update input value based on current state
    updateInput();
    $(select).selectpicker("render");
  };

  flatCheckbox?.addEventListener("change", toggleLock);

  // Apply initial state correctly
  flatCheckbox?.dispatchEvent(new Event("change")); // triggers toggleLock & sets input
}
