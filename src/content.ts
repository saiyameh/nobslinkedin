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
const PROCESSED_ATTR = "data-nbsl-processed";

let settings: Settings = DEFAULT_SETTINGS;
let stats: Stats = DEFAULT_STATS;

// Flagged posts we've already scored, so a settings change can
// re-render them without re-running the detector.
const flagged = new Map<HTMLElement, { score: number; reasons: string[] }>();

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
    const bar = document.createElement("div");
    bar.className = "nbsl-bar nbsl-bar--blur";
    bar.textContent = `🤖 Blurred as AI slop (score ${info.score}) — click to reveal`;
    bar.addEventListener("click", () => card.classList.remove("nbsl-blurred"));
    card.prepend(bar);
    return;
  }

  if (settings.mode === "collapse") {
    card.classList.add("nbsl-collapsed");
    const bar = document.createElement("div");
    bar.className = "nbsl-bar nbsl-bar--collapse";
    bar.textContent = `🤖 Collapsed as AI slop (score ${info.score}) — ${reasonText}. Show anyway?`;
    bar.addEventListener("click", () => {
      card.classList.remove("nbsl-collapsed");
      bar.remove();
    });
    card.prepend(bar);
  }
}

async function processPost(card: HTMLElement): Promise<void> {
  if (card.hasAttribute(PROCESSED_ATTR)) return;
  card.setAttribute(PROCESSED_ATTR, "1");
  if (!settings.enabled) return;

  const text = extractText(card);
  if (!text.trim()) return;

  const result = scorePost(text);
  if (result.score < THRESHOLDS[settings.strictness]) return;

  flagged.set(card, result);
  applyManipulation(card, result);
  await recordFlag();
}

function scanForPosts(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(POST_SELECTOR).forEach((card) => {
    void processPost(card);
  });
}

function reapplyAllFlagged(): void {
  for (const [card, info] of flagged) {
    if (!card.isConnected) {
      flagged.delete(card);
      continue;
    }
    applyManipulation(card, info);
  }
}

function startObserver(): void {
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (node.matches(POST_SELECTOR)) {
          void processPost(node);
        }
        scanForPosts(node);
      });
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  const change = changes[STORAGE_KEYS.settings];
  if (change) {
    settings = { ...DEFAULT_SETTINGS, ...(change.newValue as Settings) };
    reapplyAllFlagged();
  }
});

async function init(): Promise<void> {
  await loadState();
  scanForPosts(document);
  startObserver();
}

void init();
