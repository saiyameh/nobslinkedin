import { scorePost, THRESHOLDS } from "./detector";
import {
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  STORAGE_KEYS,
  todayStr,
  type Settings,
  type Stats,
} from "./types";

const POST_SELECTOR = ".feed-shared-update-v2, [data-urn^='urn:li:activity']";
const TEXT_SELECTOR =
  ".update-components-text, .feed-shared-update-v2__description, .feed-shared-text";

let settings: Settings = DEFAULT_SETTINGS;
let stats: Stats = DEFAULT_STATS;

type ScoredPost = ReturnType<typeof scorePost> & { text: string; counted: boolean };
const scored = new Map<HTMLElement, ScoredPost>();

function extractText(card: HTMLElement): string {
  const nodes = card.querySelectorAll<HTMLElement>(TEXT_SELECTOR);
  if (nodes.length > 0) {
    return Array.from(nodes)
      .map((n) => n.innerText)
      .join("\n");
  }
  return card.innerText;
}

async function loadState(): Promise<void> {
  const stored = await chrome.storage.local.get([STORAGE_KEYS.settings, STORAGE_KEYS.stats]);
  settings = { ...DEFAULT_SETTINGS, ...(stored[STORAGE_KEYS.settings] as Partial<Settings>) };
  stats = { ...DEFAULT_STATS, ...(stored[STORAGE_KEYS.stats] as Partial<Stats>) };
  rollStatsIfNewDay();
}

function rollStatsIfNewDay(): void {
  const today = todayStr();
  if (stats.lastResetDate !== today) {
    stats = { ...stats, todayFlagged: 0, lastResetDate: today };
    void chrome.storage.local.set({ [STORAGE_KEYS.stats]: stats });
  }
}

async function recordFlag(): Promise<void> {
  // ponytail: per-tab writes can race; add a service worker if exact cross-tab counts matter.
  rollStatsIfNewDay();
  stats = {
    ...stats,
    totalFlagged: stats.totalFlagged + 1,
    todayFlagged: stats.todayFlagged + 1,
  };
  await chrome.storage.local.set({ [STORAGE_KEYS.stats]: stats });
}

function clearManipulation(card: HTMLElement): void {
  card.classList.remove("nbsl-collapsed", "nbsl-blurred");
  card.querySelector(".nbsl-bar")?.remove();
  card.querySelector(".nbsl-badge")?.remove();
}

function applyManipulation(card: HTMLElement, info: { score: number; reasons: string[] }): void {
  clearManipulation(card);
  if (settings.mode === "off") return;

  const reasonText = info.reasons.join(", ") || "AI-slop pattern match";

  if (settings.mode === "badge") {
    const badge = document.createElement("div");
    badge.className = "nbsl-badge";
    badge.textContent = `🤖 Likely AI slop (score ${info.score}) — ${reasonText}`;
    card.prepend(badge);
    return;
  }

  if (settings.mode === "blur") {
    card.classList.add("nbsl-blurred");
    const bar = document.createElement("button");
    bar.type = "button";
    bar.className = "nbsl-bar nbsl-bar--blur";
    bar.textContent = `🤖 Blurred as AI slop (score ${info.score}) — click to reveal`;
    bar.addEventListener("click", () => {
      card.classList.remove("nbsl-blurred");
      bar.remove();
    });
    card.prepend(bar);
    return;
  }

  if (settings.mode === "collapse") {
    card.classList.add("nbsl-collapsed");
    const bar = document.createElement("button");
    bar.type = "button";
    bar.className = "nbsl-bar nbsl-bar--collapse";
    bar.textContent = `🤖 Collapsed as AI slop (score ${info.score}) — ${reasonText}. Show anyway?`;
    bar.addEventListener("click", () => {
      card.classList.remove("nbsl-collapsed");
      bar.remove();
    });
    card.prepend(bar);
  }
}

function renderPost(card: HTMLElement, info: ScoredPost): void {
  if (!settings.enabled || info.score < THRESHOLDS[settings.strictness]) {
    clearManipulation(card);
    return;
  }
  applyManipulation(card, info);
  if (!info.counted) {
    info.counted = true;
    void recordFlag();
  }
}

function processPost(card: HTMLElement): void {
  if (!settings.enabled) return;

  const text = extractText(card);
  if (!text.trim()) return;
  const previous = scored.get(card);
  if (previous?.text === text) return;

  const result = scorePost(text);
  const info = { ...result, text, counted: previous?.counted ?? false };
  scored.set(card, info);
  renderPost(card, info);
}

function scanForPosts(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(POST_SELECTOR).forEach((card) => {
    void processPost(card);
  });
}

function reapplyAllScored(): void {
  for (const [card, info] of scored) {
    if (!card.isConnected) {
      scored.delete(card);
      continue;
    }
    renderPost(card, info);
  }
}

function startObserver(): void {
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      const nodes: Node[] =
        mutation.type === "characterData" ? [mutation.target] : Array.from(mutation.addedNodes);
      for (const node of nodes) {
        const element = node instanceof HTMLElement ? node : node.parentElement;
        if (!element) continue;
        if (element.closest(".nbsl-bar, .nbsl-badge")) continue;
        const card = element.matches(POST_SELECTOR)
          ? element
          : element.closest<HTMLElement>(POST_SELECTOR);
        if (card) void processPost(card);
        scanForPosts(element);
      }
    }
    for (const card of scored.keys()) if (!card.isConnected) scored.delete(card);
  });
  observer.observe(document.body, { childList: true, characterData: true, subtree: true });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  const change = changes[STORAGE_KEYS.settings];
  if (change) {
    settings = { ...DEFAULT_SETTINGS, ...(change.newValue as Settings) };
    reapplyAllScored();
    if (settings.enabled) scanForPosts(document);
  }
});

async function init(): Promise<void> {
  await loadState();
  scanForPosts(document);
  startObserver();
}

void init();
