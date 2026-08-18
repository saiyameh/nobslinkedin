export type ManipulationMode = "collapse" | "blur" | "badge" | "off";
export type Strictness = "strict" | "balanced" | "lenient";

export interface Settings {
  enabled: boolean;
  mode: ManipulationMode;
  strictness: Strictness;
}

export interface Stats {
  totalFlagged: number;
  todayFlagged: number;
  lastResetDate: string; // YYYY-MM-DD, local date of the last daily reset
}

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  mode: "collapse",
  strictness: "balanced",
};

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export const DEFAULT_STATS: Stats = {
  totalFlagged: 0,
  todayFlagged: 0,
  lastResetDate: todayStr(),
};

export const STORAGE_KEYS = {
  settings: "nbsl_settings",
  stats: "nbsl_stats",
} as const;
