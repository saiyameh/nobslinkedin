import { DEFAULT_SETTINGS, DEFAULT_STATS, STORAGE_KEYS, todayStr, type Settings } from "../types";

const enabledToggle = document.getElementById("enabled-toggle") as HTMLInputElement;
const modeSelect = document.getElementById("mode-select") as HTMLSelectElement;
const strictnessSelect = document.getElementById("strictness-select") as HTMLSelectElement;
const statToday = document.getElementById("stat-today") as HTMLElement;
const statTotal = document.getElementById("stat-total") as HTMLElement;

async function render(): Promise<void> {
  const stored = await chrome.storage.local.get([STORAGE_KEYS.settings, STORAGE_KEYS.stats]);
  const settings: Settings = { ...DEFAULT_SETTINGS, ...stored[STORAGE_KEYS.settings] };
  const stats = { ...DEFAULT_STATS, ...stored[STORAGE_KEYS.stats] };

  enabledToggle.checked = settings.enabled;
  modeSelect.value = settings.mode;
  strictnessSelect.value = settings.strictness;

  const todayCount = stats.lastResetDate === todayStr() ? stats.todayFlagged : 0;
  statToday.textContent = String(todayCount);
  statTotal.textContent = String(stats.totalFlagged);
}

async function saveSettings(partial: Partial<Settings>): Promise<void> {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.settings);
  const settings: Settings = { ...DEFAULT_SETTINGS, ...stored[STORAGE_KEYS.settings], ...partial };
  await chrome.storage.local.set({ [STORAGE_KEYS.settings]: settings });
}

enabledToggle.addEventListener("change", () => {
  void saveSettings({ enabled: enabledToggle.checked });
});

modeSelect.addEventListener("change", () => {
  void saveSettings({ mode: modeSelect.value as Settings["mode"] });
});

strictnessSelect.addEventListener("change", () => {
  void saveSettings({ strictness: strictnessSelect.value as Settings["strictness"] });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes[STORAGE_KEYS.stats] || changes[STORAGE_KEYS.settings])) {
    void render();
  }
});

void render();
