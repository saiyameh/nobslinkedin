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

export function todayStr(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
