import { z } from "zod";
import { DEFAULT_SETTINGS, WEAPONS } from "./config";
import { scoreGame } from "./engine";
import type { Game, Profile, WeaponId } from "./types";

export const SURVIVAL_STORAGE_KEY = "monkeytype.typing-survival.v1";
const weaponSchema = z.enum([
  "burst",
  "laser",
  "rocket",
  "chemical",
  "drones",
  "hybrid",
]);
const finiteCount = z.number().finite().int().min(0).max(1e12);
const profileSchema = z.object({
  version: z.literal(1),
  overclock: z.boolean().default(false),
  coins: finiteCount,
  unlocked: z.array(weaponSchema).max(6),
  armor: finiteCount.max(5),
  power: finiteCount.max(5),
  reroll: finiteCount.max(3),
  records: z.record(z.number().finite().nonnegative()),
  runs: finiteCount,
  kills: finiteCount,
  words: finiteCount,
  seconds: z.number().finite().nonnegative(),
  settings: z
    .object({
      mode: z.enum(["survival", "endless", "training"]),
      difficulty: z.enum(["easy", "normal", "hard"]),
      language: z.enum(["portuguese", "english"]),
      vocabulary: z.enum(["common", "expanded"]),
      minLength: z.number().int().min(2).max(16),
      maxLength: z.number().int().min(2).max(16),
      lengths: z.tuple([
        z.number().min(0).max(10),
        z.number().min(0).max(10),
        z.number().min(0).max(10),
      ]),
      weapon: weaponSchema,
      modifier: z.enum(["standard", "overclock"]).default("standard"),
      effects: z.boolean(),
      sound: z.boolean(),
      music: z.boolean().optional(),
    })
    .transform((settings) => ({
      ...settings,
      music: settings.music ?? settings.sound,
    }))
    .refine(
      (settings) =>
        settings.minLength <= settings.maxLength &&
        settings.lengths.some((weight) => weight > 0),
    ),
});
export function newProfile(): Profile {
  return {
    version: 1,
    overclock: false,
    coins: 0,
    unlocked: ["burst"],
    armor: 0,
    power: 0,
    reroll: 0,
    records: {},
    runs: 0,
    kills: 0,
    words: 0,
    seconds: 0,
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}
export function loadProfile(storage: Pick<Storage, "getItem">): Profile {
  try {
    const parsed = profileSchema.safeParse(
      JSON.parse(storage.getItem(SURVIVAL_STORAGE_KEY) ?? "null"),
    );
    if (!parsed.success) return newProfile();
    const profile = parsed.data;
    profile.unlocked = [...new Set<WeaponId>(["burst", ...profile.unlocked])];
    if (!profile.unlocked.includes(profile.settings.weapon)) {
      profile.settings.weapon = "burst";
    }
    if (!profile.overclock) profile.settings.modifier = "standard";
    return profile;
  } catch {
    return newProfile();
  }
}
export function saveProfile(
  storage: Pick<Storage, "setItem">,
  profile: Profile,
): boolean {
  try {
    storage.setItem(SURVIVAL_STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}
export function buyUnlock(profile: Profile, weapon: WeaponId): boolean {
  if (
    profile.unlocked.includes(weapon) ||
    profile.coins < WEAPONS[weapon].cost
  ) {
    return false;
  }
  profile.coins -= WEAPONS[weapon].cost;
  profile.unlocked.push(weapon);
  return true;
}
export function buyPermanent(
  profile: Profile,
  stat: "armor" | "power" | "reroll",
): boolean {
  const cost = (profile[stat] + 1) * 60;
  if (profile[stat] >= (stat === "reroll" ? 3 : 5) || profile.coins < cost) {
    return false;
  }
  profile.coins -= cost;
  profile[stat]++;
  return true;
}
export function buyModifier(profile: Profile): boolean {
  if (profile.overclock || profile.coins < 120) return false;
  profile.coins -= 120;
  profile.overclock = true;
  return true;
}
export function settleGame(profile: Profile, game: Game): number {
  if (game.settled || (game.phase !== "won" && game.phase !== "lost")) return 0;
  game.settled = true;
  // Training is deliberately excluded from currency and competitive records.
  if (game.settings.mode === "training") return 0;
  const coins = Math.floor(
    game.stats.kills / 2 + game.time / 15 + (game.phase === "won" ? 100 : 0),
  );
  profile.coins += coins;
  profile.runs++;
  profile.kills += game.stats.kills;
  profile.words += game.stats.words;
  profile.seconds += game.time;
  const key = `${game.settings.mode}-${game.settings.difficulty}`;
  profile.records[key] = Math.max(profile.records[key] ?? 0, scoreGame(game));
  return coins;
}
