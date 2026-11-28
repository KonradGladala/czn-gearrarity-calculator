// ui/darkMode.js
export function initDarkMode() {
  const darkToggle = document.getElementById("darkToggle");
  const logo = document.getElementById("logo");

  function applyDarkModeUI() {
    const isDark = !darkToggle.checked;
    document.body.classList.toggle("dark-mode", isDark);
    logo.src = isDark ? "elements/darkmodelogo.webp" : "elements/lightmodelogo.webp";
  }

  applyDarkModeUI();
  darkToggle.addEventListener("change", applyDarkModeUI);
}
