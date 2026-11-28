import { initDarkMode } from "./ui/darkMode.js";
import { initSubstats } from "./ui/substats.js";
import { initRarityUpgrade } from "./ui/rarityUpgrade.js";
import { initAgentPreset } from "./ui/agentPreset.js";
import { initCalculate } from "./ui/calculate.js";
import { initSettings } from "./ui/settings.js";


initDarkMode();
initAgentPreset();
initSettings(); 

const substatsApi = initSubstats();

const rarityUpgradeApi = initRarityUpgrade({
  onStateChange: (state) => substatsApi.updateFromState(state),
});

$(function () {
  $('[data-toggle="tooltip"]').tooltip({
    trigger: 'hover focus',
    boundary: 'window'
  });
});

initCalculate({
  getUpgradeLevel: () => rarityUpgradeApi.getState().currentUpgrade,
  readSubstats: substatsApi.readSubstatsFromDOM,
});