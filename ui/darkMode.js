// ui/darkMode.js
import { load, save } from "./storage.js";

export function initDarkMode() {
  const darkToggle = document.getElementById("darkToggle");
  const logo = document.getElementById("logo");
  if (!darkToggle) return;

  // toggle checked = light mode (default is dark)
  darkToggle.checked = load("lightMode", false) === true;

  function applyDarkModeUI() {
    const isDark = !darkToggle.checked;
    document.body.classList.toggle("dark-mode", isDark);
    if (logo) logo.src = isDark ? "elements/darkmodelogo.webp" : "elements/lightmodelogo.webp";
  }

  applyDarkModeUI();
  darkToggle.addEventListener("change", () => {
    save("lightMode", darkToggle.checked);
    applyDarkModeUI();
  });
}
