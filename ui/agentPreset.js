// ui/agentPreset.js

const DEFAULT_KEY = "default";
const PLACEHOLDER_IMG = "elements/characters/placeholder.webp"; // keep consistent with your HTML

// ✅ robust path (works from index.html AND partials/)
const AGENTS_URL = new URL("../data/agents.json", import.meta.url).toString();

function optionWithIcon({ value, label, icon }) {
  const safeIcon = icon || PLACEHOLDER_IMG;

  const content = `
    <span class='d-inline-flex align-items-center'>
      <img src='${safeIcon}' alt=''
           style='width:12px;height:12px;margin-right:4px;object-fit:contain;'>
      <span>${label}</span>
    </span>
  `.replace(/\s+/g, " ").trim();

  return `<option value="${value}" data-content="${content}">${label}</option>`;
}

function buildAgentOptions(agentsMap) {
  const entries = Object.entries(agentsMap || {}).map(([key, a]) => ({ key, ...(a || {}) }));

  // Default (special, no icon)
  let html = `<option value="${DEFAULT_KEY}" data-subtext="(Recommended)">Default</option>`;

  // Agents grouped
  const groups = new Map();
  for (const a of entries) {
    if (!a.key || a.key === DEFAULT_KEY) continue;
    const g = a.group || "All Agents";
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(a);
  }

  // Sort inside each group
  for (const [g, list] of groups) {
    list.sort((x, y) => (x.name || x.key).localeCompare(y.name || y.key));
    groups.set(g, list);
  }

  // Render
  for (const [groupName, list] of groups) {
    html += `<optgroup label="${groupName}">`;
    for (const a of list) {
      html += optionWithIcon({
        value: a.key,
        label: a.name || a.key,
        icon: a.icon || a.img, // ✅ use icon if present, else img
      });
    }
    html += `</optgroup>`;
  }

  return html;
}

// Name label shown over the placeholder when an agent has no portrait yet
function setNameOverlay(imgEl, text) {
  const box = imgEl.parentElement;
  if (!box) return;
  let label = box.querySelector(".agent-name-overlay");
  if (!text) {
    label?.remove();
    return;
  }
  if (!label) {
    label = document.createElement("span");
    label.className = "agent-name-overlay";
    box.appendChild(label);
  }
  label.textContent = text;
}

function setPreview(imgEl, agentsMap, key) {
  const a = agentsMap?.[key];

  if (!a || key === DEFAULT_KEY) {
    imgEl.src = PLACEHOLDER_IMG;
    imgEl.alt = "No agent selected";
    setNameOverlay(imgEl, "");
    return;
  }

  imgEl.src = a.img || PLACEHOLDER_IMG;
  imgEl.alt = a.name || "Selected agent";
  imgEl.onerror = () => {
    imgEl.onerror = null;
    imgEl.src = PLACEHOLDER_IMG;
    setNameOverlay(imgEl, a.name || key);
  };
  setNameOverlay(imgEl, a.img ? "" : a.name || key);
}

let selectedAgent = null; // agents.json entry (or null for Default)

/** Currently selected agent entry from agents.json, or null for "Default". */
export function getSelectedAgent() {
  return selectedAgent;
}

export async function initAgentPreset({ initialAgent, onChange } = {}) {
  const img = document.getElementById("agent-image");
  const selectEl = document.getElementById("agent-select");
  if (!img || !selectEl) return;

  const $select = $(selectEl);

  // Load agents
  let agentsMap = {};
  try {
    const res = await fetch(AGENTS_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`agents.json HTTP ${res.status}`);
    agentsMap = await res.json();
  } catch (e) {
    console.error("[AgentPreset] agents.json failed to load:", e);
    agentsMap = {};
  }

  // Rebuild picker safely
  if (selectEl.closest(".bootstrap-select")) {
    $select.selectpicker("destroy");
  }

  selectEl.innerHTML = buildAgentOptions(agentsMap);

  $select.selectpicker({
    noneSelectedText: "Select Agent",
    container: false,
    liveSearch: true,
    liveSearchPlaceholder: "Search agent...",
    noneResultsText: "No matches found",
  });


  const select = (key) => {
    const k = agentsMap[key] ? key : DEFAULT_KEY;
    selectedAgent = k === DEFAULT_KEY ? null : { key: k, ...agentsMap[k] };
    setPreview(img, agentsMap, k);
    return k;
  };

  // Initial selection (restored or Default)
  $select.selectpicker("val", select(initialAgent));
  onChange?.(selectedAgent);

  // Change
  $select.off("changed.bs.select.agentPreset");
  $select.on("changed.bs.select.agentPreset", function () {
    select(this.value);
    onChange?.(selectedAgent);
  });
}
