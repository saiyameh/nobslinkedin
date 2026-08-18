import type { Strictness } from "./types";

/**
 * Pattern categories are grounded in documented, widely-reported
 * AI-slop tells (Bloomberg's Jan 2026 LinkedIn-emoji coverage, the
 * "humble brag" template callouts, and community pattern lists),
 * not guesswork.
 */

interface Category {
  name: string;
  weight: number;
  patterns: RegExp[];
}

const CATEGORIES: Category[] = [
  {
    name: "humble-brag opener",
    weight: 3,
    patterns: [
      /\bi'?m (?:humbled|thrilled|excited|honou?red|proud) to (?:announce|share)\b/i,
      /\bhumbled and honou?red\b/i,
      /\bexcited to share that i\b/i,
      /\bhonestly,? i almost didn'?t\b/i,
    ],
  },
  {
    name: "AI telltale phrase",
    weight: 2,
    patterns: [
      /\blet that sink in\b/i,
      /\bhere'?s the thing\b/i,
      /\bit'?s not (?:just )?about .{3,60}, it'?s about\b/i,
      /\bin today'?s fast-paced world\b/i,
      /\bat the end of the day\b/i,
      /\bthis changes everything\b/i,
      /\bgame[\s-]?changer\b/i,
      /\bunpopular opinion\b/i,
      /\bi used to think\b.{0,80}\bbut then\b/i,
      /\bthe truth is\b/i,
      /\bnobody talks about this\b/i,
    ],
  },
  {
    name: "engagement bait",
    weight: 2,
    patterns: [
      /\bagree\?/i,
      /\bthoughts\?\s*$/im,
      /\bcomment ['"]?yes['"]? if\b/i,
      /\brepost (?:this )?if\b/i,
      /\bwhat (?:would|do) you (?:think|do)\?/i,
      /(?:👇|💬)\s*$/m,
    ],
  },
];

const BUZZWORDS = [
  "synergy",
  "leverage",
  "unlock",
  "elevate",
  "disrupt",
  "reshape",
  "paradigm",
  "holistic",
  "bandwidth",
  "circle back",
  "deep dive",
  "low-hanging fruit",
  "move the needle",
  "game-changing",
  "cutting-edge",
  "seamless",
  "empower",
  "robust",
  "journey",
];

const EMOJI_LINE_START = /^\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}]/u;

export interface ScoreResult {
  score: number;
  reasons: string[];
}

function countMatches(text: string, patterns: RegExp[]): boolean {
  return patterns.some((p) => p.test(text));
}

function buzzwordDensity(text: string, wordCount: number): number {
  if (wordCount === 0) return 0;
  const lower = text.toLowerCase();
  let hits = 0;
  for (const word of BUZZWORDS) {
    const re = new RegExp(`\\b${word.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "g");
    hits += (lower.match(re) ?? []).length;
  }
  return (hits / wordCount) * 100;
}

function emojiBulletLineCount(text: string): number {
  return text
    .split("\n")
    .filter((line) => EMOJI_LINE_START.test(line)).length;
}

export function scorePost(text: string): ScoreResult {
  const reasons: string[] = [];
  let score = 0;

  for (const category of CATEGORIES) {
    if (countMatches(text, category.patterns)) {
      score += category.weight;
      reasons.push(category.name);
    }
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;

  const emojiLines = emojiBulletLineCount(text);
  if (emojiLines >= 3) {
    score += 3;
    reasons.push("emoji-bullet listicle");
  } else if (emojiLines === 2) {
    score += 1;
    reasons.push("emoji-bullet formatting");
  }

  const density = buzzwordDensity(text, wordCount);
  if (density > 5) {
    score += 3;
    reasons.push("high buzzword density");
  } else if (density > 2.5) {
    score += 2;
    reasons.push("buzzword density");
  }

  return { score, reasons };
}

export const THRESHOLDS: Record<Strictness, number> = {
  strict: 4,
  balanced: 6,
  lenient: 9,
};

export function isSlop(text: string, strictness: Strictness): ScoreResult & { flagged: boolean } {
  const result = scorePost(text);
  return { ...result, flagged: result.score >= THRESHOLDS[strictness] };
}
