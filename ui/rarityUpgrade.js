// ui/rarityUpgrade.js
const upgradePipsContainer = document.getElementById("upgrade-pips");
const raritySelect = $("#rarity-select");

const RARITY_COLORS = {
  uncommon: "#10b981",
  rare: "#7ec8f5",
  legendary: "#ffd700",
};

const RARITY_MAX_UPGRADES = {
  uncommon: 3,
  rare: 4,
  legendary: 5,
};

export function initRarityUpgrade({ onStateChange, initialRarity, initialUpgrade } = {}) {
  let currentUpgrade = 0;

  // Buttons you added in HTML (class names from your markup)
  const plusBtn = document.querySelector(".upgrade-plus");
  const minusBtn = document.querySelector(".upgrade-minus");

  function getRarity() {
    return raritySelect.val();
  }

  function getMaxForCurrentRarity() {
    const rarity = getRarity();
    return RARITY_MAX_UPGRADES[rarity] ?? 5;
  }

  function clampUpgrade(v) {
    const max = getMaxForCurrentRarity();
    return Math.max(0, Math.min(Number(v) || 0, max));
  }

  function getState() {
    return { rarity: getRarity(), currentUpgrade };
  }

  function notify() {
    onStateChange?.(getState());
  }

  function clearPipPreviews() {
    Array.from(upgradePipsContainer.children).forEach((p) => {
      p.classList.remove("preview-remove", "preview-add");
    });
  }

  function applyPreview(hoveredLevel) {
    clearPipPreviews();

    const pips = Array.from(upgradePipsContainer.children);
    const hoveredIdx = hoveredLevel - 1;
    if (!pips[hoveredIdx]) return;

    if (hoveredIdx < currentUpgrade) {
      for (let idx = currentUpgrade - 1; idx >= hoveredIdx; idx--) {
        pips[idx].classList.add("preview-remove");
      }
      return;
    }

    document.documentElement.style.setProperty(
      "--preview-add-color",
      RARITY_COLORS[getRarity()] || "#007bff"
    );

    for (let idx = currentUpgrade; idx <= hoveredIdx; idx++) {
      if (pips[idx]) pips[idx].classList.add("preview-add");
    }
  }

  function updateUpgradeLevelBadge() {
    const badge = document.getElementById("upgrade-level-badge");
    if (!badge) return;
    badge.textContent = `+${currentUpgrade}`;
  }

  function updateUpgradeColor() {
    const color = RARITY_COLORS[getRarity()] || "#007bff";

      // NEW: gradient stops (same color, different alphas)
  document.documentElement.style.setProperty("--agent-grad-1", color + "66"); // stronger
  document.documentElement.style.setProperty("--agent-grad-2", color + "22"); // faint
  document.documentElement.style.setProperty("--agent-grad-3", color + "55"); // mid
  
    document.documentElement.style.setProperty("--upgrade-color", color);
    document.documentElement.style.setProperty("--agent-border-color", color);
     document.documentElement.style.setProperty("--agent-glow-color", color + "55"); // ~33% alpha
  }

  function updateFilledPips() {
    const pips = Array.from(upgradePipsContainer.children);

    pips.forEach((pip, idx) => {
      pip.classList.toggle("filled", idx < currentUpgrade);
      pip.classList.toggle("empty", idx >= currentUpgrade);
    });

    clearPipPreviews();
    updateUpgradeLevelBadge();
    notify();
  }

  function setUpgrade(next) {
    const clamped = clampUpgrade(next);
    if (clamped === currentUpgrade) return;
    currentUpgrade = clamped;
    updateFilledPips();
  }

  function renderUpgradePips(max) {
    upgradePipsContainer.innerHTML = "";

    for (let i = 0; i < max; i++) {
      const pip = document.createElement("div");
      pip.className = "upgrade-pip empty";

      pip.addEventListener("mouseenter", () => applyPreview(i + 1));
      pip.addEventListener("mouseleave", clearPipPreviews);

      pip.addEventListener("click", () => {
        const clickedLevel = i + 1;
        currentUpgrade =
          clickedLevel <= currentUpgrade ? clickedLevel - 1 : clickedLevel;
        updateFilledPips();
      });

      upgradePipsContainer.appendChild(pip);
    }

    currentUpgrade = clampUpgrade(currentUpgrade);
    updateFilledPips();
  }

  function onRarityChange() {
    const max = getMaxForCurrentRarity();

    updateUpgradeColor();

    // keep your existing behavior: set to max on rarity change
    currentUpgrade = max;

    renderUpgradePips(max);
  }

  // Init picker (only once)
  if (!raritySelect.data("selectpicker")) {
    raritySelect.selectpicker();
  }

  const startRarity = RARITY_MAX_UPGRADES[initialRarity] != null ? initialRarity : "legendary";
  raritySelect.selectpicker("val", startRarity);
  onRarityChange();
  if (initialUpgrade != null) setUpgrade(initialUpgrade);

  raritySelect.on("changed.bs.select", onRarityChange);

  // keep your blur behavior
  $(document).on("hidden.bs.select", ".selectpicker", function () {
    $(this).siblings("button").blur();
  });

  // Hook up +/- buttons (works on mobile + desktop)
  plusBtn?.addEventListener("click", () => setUpgrade(currentUpgrade + 1));
  minusBtn?.addEventListener("click", () => setUpgrade(currentUpgrade - 1));

  return { getState };
}
