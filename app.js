import { initDarkMode } from "./ui/darkMode.js";
import { initSubstats } from "./ui/substats.js";
import { initRarityUpgrade } from "./ui/rarityUpgrade.js";
import { initAgentPreset, getSelectedAgent } from "./ui/agentPreset.js";
import { initCalculate } from "./ui/calculate.js";
import { initSettings } from "./ui/settings.js";
import { load, save } from "./ui/storage.js";

// Rating renderer is created last; everything before it just asks for a re-render.
let calc = null;
let renderQueued = false;
function requestRender() {
  if (renderQueued) return;
  renderQueued = true;
  setTimeout(() => {
    renderQueued = false;
    calc?.render();
  }, 0);
}

initDarkMode();

initAgentPreset({
  initialAgent: load("agent", null),
  onChange: (agent) => {
    save("agent", agent?.key ?? null);
    requestRender();
  },
});

const settingsApi = initSettings({ onChange: requestRender });

const substatsApi = initSubstats({
  initialTierStates: load("tiers", null),
  initialTier: load("tier", null),
  onChange: () => {
    save("tiers", substatsApi.getTierStates());
    save("tier", substatsApi.getCurrentTier());
    requestRender();
  },
});

const savedGear = load("gear", {}) || {};
const rarityUpgradeApi = initRarityUpgrade({
  initialRarity: savedGear.rarity,
  initialUpgrade: savedGear.upgrade,
  onStateChange: (state) => {
    substatsApi.updateFromState(state);
    save("gear", { rarity: state.rarity, upgrade: state.currentUpgrade });
    requestRender();
  },
});

$(function () {
  $('[data-toggle="tooltip"]').tooltip({
    trigger: "hover focus",
    boundary: "window",
  });
});

calc = initCalculate({
  getRarityState: () => rarityUpgradeApi.getState(),
  substatsApi,
  settingsApi,
  getAgent: getSelectedAgent,
});
requestRender();
