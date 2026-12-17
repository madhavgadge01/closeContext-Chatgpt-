const DEFAULTS = {
  contextCloseEnabled: true,
  arrowMode: "default"
};

const toggle = document.getElementById("contextCloseEnabled");
const modeButtons = document.querySelectorAll(".seg-btn");
const dot = document.getElementById("statusDot");

function pingSaved() {
  dot.classList.add("pulse");
  setTimeout(() => dot.classList.remove("pulse"), 260);
}

function setArrowMode(mode) {
  const activeMode = ["default", "right", "hidden"].includes(mode) ? mode : "default";
  modeButtons.forEach((btn) => {
    const active = btn.dataset.mode === activeMode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-checked", String(active));
  });
}

chrome.storage.sync.get(DEFAULTS, (data) => {
  toggle.checked = Boolean(data.contextCloseEnabled);
  setArrowMode(data.arrowMode);
});

toggle.addEventListener("change", () => {
  chrome.storage.sync.set({ contextCloseEnabled: toggle.checked }, pingSaved);
});

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.mode;
    setArrowMode(mode);
    chrome.storage.sync.set({ arrowMode: mode }, pingSaved);
  });
});
