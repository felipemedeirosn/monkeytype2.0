import { BALANCE } from "./config";
import type { Combo, Enemy, Loot, Point, Stats } from "./types";

export function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
export function normalizeWord(word: string): string {
  return word.normalize("NFC").toLowerCase();
}
export function visibleWord(
  target: Enemy | Loot,
  time: number,
  typed = 0,
): string {
  if (!("hp" in target) || target.kind !== "stalker") return target.word;
  const revealed = Math.floor((time - target.born) / 1.5);
  return target.word
    .split("")
    .map((char, index) => (index <= revealed || index < typed ? char : "·"))
    .join("");
}
export function distance(a: Point, b: Point = { x: 0, y: 0 }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
export function selectTarget<T extends Point & { id: number; word: string }>(
  matches: T[],
  prefix: string,
  preferredId: number | null,
): T | undefined {
  return (
    matches.find((target) => target.word === prefix) ??
    matches.find((target) => target.id === preferredId) ??
    matches.sort((a, b) => distance(a) - distance(b) || a.id - b.id)[0]
  );
}
export function prepareWords(
  words: string[],
  min: number,
  max: number,
): string[] {
  return [...new Set(words.map(normalizeWord))].filter(
    (word) =>
      /^[a-záàâãéêíóôõúüç]+$/u.test(word) &&
      word.length >= min &&
      word.length <= max,
  );
}
export function chooseWord(
  words: string[],
  used: string[],
  rng: () => number,
  weights: [number, number, number],
  progress: number,
): string {
  const available = words.filter((word) => !used.includes(word));
  if (available.length === 0) return "";
  const clean = available.filter(
    (word) =>
      !used.some(
        (other) =>
          other.startsWith(word) ||
          word.startsWith(other) ||
          other.slice(0, 2) === word.slice(0, 2),
      ),
  );
  const pool = clean.length > 0 ? clean : available;
  const adjusted = [weights[0], weights[1] + progress, weights[2] + progress];
  let roll = rng() * adjusted.reduce((sum, weight) => sum + weight, 0);
  let bucket = 2;
  for (let index = 0; index < adjusted.length; index++) {
    roll -= adjusted[index] ?? 0;
    if (roll < 0) {
      bucket = index;
      break;
    }
  }
  const preferred = pool.filter(
    (word) => (word.length <= 4 ? 0 : word.length <= 7 ? 1 : 2) === bucket,
  );
  const candidates = preferred.length > 0 ? preferred : pool;
  return candidates[Math.floor(rng() * candidates.length)] ?? "";
}
export function createCombo(): Combo {
  return {
    rush: 0,
    perfect: 0,
    bestRush: 0,
    bestPerfect: 0,
    lastWord: -Infinity,
    decayAt: Infinity,
    wordError: false,
  };
}
export function comboError(combo: Combo): void {
  combo.rush = Math.max(0, combo.rush - 1);
  combo.perfect = 0;
  combo.wordError = true;
}
export function comboWord(combo: Combo, time: number): void {
  combo.rush = Math.min(
    BALANCE.maxRush,
    time - combo.lastWord <= BALANCE.rushWindow ? combo.rush + 1 : 1,
  );
  combo.perfect = combo.wordError ? 0 : combo.perfect + 1;
  combo.bestRush = Math.max(combo.bestRush, combo.rush);
  combo.bestPerfect = Math.max(combo.bestPerfect, combo.perfect);
  combo.lastWord = time;
  combo.decayAt = time + BALANCE.rushWindow;
  combo.wordError = false;
}
export function decayCombo(combo: Combo, time: number): void {
  if (time >= combo.decayAt) {
    combo.rush = Math.max(0, combo.rush - 1);
    combo.decayAt = time + BALANCE.rushDecay;
  }
}
export function perfectBonus(combo: Combo): number {
  return Math.min(0.1, Math.floor(combo.perfect / 5) * 0.02);
}
export function typingMetrics(
  stats: Stats,
  seconds: number,
): { raw: number; net: number; accuracy: number; wordAccuracy: number } {
  const factor = seconds > 0 ? 12 / seconds : 0;
  const total = stats.correct + stats.incorrect;
  return {
    raw: total * factor,
    net: stats.correct * factor,
    accuracy: total > 0 ? (stats.correct / total) * 100 : 100,
    wordAccuracy:
      stats.words > 0 ? (stats.perfectWords / stats.words) * 100 : 100,
  };
}
