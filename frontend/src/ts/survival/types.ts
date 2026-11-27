export type WeaponId =
  | "burst"
  | "laser"
  | "rocket"
  | "chemical"
  | "drones"
  | "hybrid";
export type AuxiliaryId =
  | "turret"
  | "blade"
  | "orb"
  | "mine"
  | "support"
  | "ricochet";
export type DamageType =
  | "kinetic"
  | "thermal"
  | "electric"
  | "chemical"
  | "explosive";
export type EnemyKind =
  | "drone"
  | "fast"
  | "tank"
  | "shield"
  | "shooter"
  | "splitter"
  | "stalker"
  | "warder"
  | "swarmer"
  | "wurm"
  | "mini"
  | "missile"
  | "boss";
export type LootKind =
  | "health"
  | "shield"
  | "freeze"
  | "double"
  | "reroll"
  | "chest";
export type StatusKind = "slow" | "freeze" | "burn" | "poison" | "shock";
export type Phase = "playing" | "paused" | "upgrade" | "won" | "lost";
export type Point = { x: number; y: number };
export type Settings = {
  mode: "survival" | "endless" | "training";
  difficulty: "easy" | "normal" | "hard";
  language: "portuguese" | "english";
  vocabulary: "common" | "expanded";
  minLength: number;
  maxLength: number;
  lengths: [number, number, number];
  weapon: WeaponId;
  modifier: "standard" | "overclock";
  effects: boolean;
  sound: boolean;
  music: boolean;
};
export type Status = {
  kind: StatusKind;
  until: number;
  tick: number;
  damage: number;
  source: string;
  type: DamageType;
};
export type Enemy = Point & {
  id: number;
  kind: EnemyKind;
  word: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  speed: number;
  damage: number;
  xp: number;
  radius: number;
  cooldown: number;
  lastHit: number;
  born: number;
  state: "advance" | "attack" | "charge";
  phase: number;
  effects: Status[];
};
export type Loot = Point & {
  id: number;
  kind: LootKind;
  word: string;
  expires: number;
};
export type Projectile = Point & {
  id: number;
  target: number;
  damage: number;
  type: DamageType;
  source: WeaponId | AuxiliaryId;
  speed: number;
  expires: number;
  delay: number;
  radius: number;
  behavior: "bullet" | "rocket" | "chemical" | "drone";
  pierce: number;
  bounce: number;
  hit: number[];
};
export type Zone = Point & {
  radius: number;
  expires: number;
  damage: number;
  source: WeaponId | AuxiliaryId;
  type: DamageType;
  tick: number;
};
export type Beam = {
  target: number;
  expires: number;
  tick: number;
  damage: number;
  source: WeaponId;
};
export type Feedback = Point & {
  kind: "hit" | "kill" | "shot" | "collect" | "core" | "blast";
  text: string;
  born: number;
  critical: boolean;
  radius: number;
};
export type Combo = {
  rush: number;
  perfect: number;
  bestRush: number;
  bestPerfect: number;
  lastWord: number;
  decayAt: number;
  wordError: boolean;
};
export type Stats = {
  correct: number;
  incorrect: number;
  keys: number;
  words: number;
  perfectWords: number;
  kills: number;
  damage: Record<string, number>;
  weaponKills: Record<string, number>;
  history: { time: number; wpm: number; accuracy: number }[];
};
export type Upgrade = {
  id: string;
  name: string;
  description: string;
  rarity: "common" | "uncommon" | "rare";
  max: number;
  weapon?: WeaponId;
  auxiliary?: AuxiliaryId;
  evolution?: WeaponId;
};
export type Game = {
  phase: Phase;
  settings: Settings;
  time: number;
  rng: () => number;
  nextId: number;
  words: string[];
  enemies: Enemy[];
  loot: Loot[];
  projectiles: Projectile[];
  zones: Zone[];
  beams: Beam[];
  feedback: Feedback[];
  hp: number;
  maxHp: number;
  shield: number;
  level: number;
  xp: number;
  nextXp: number;
  target: number | null;
  input: string;
  matchedLength: number;
  combo: Combo;
  stats: Stats;
  weapon: WeaponId;
  evolved: WeaponId[];
  auxiliaries: Partial<Record<AuxiliaryId, number>>;
  upgrades: Record<string, number>;
  choices: Upgrade[];
  choiceReason: "level" | "chest";
  rerolls: number;
  damageMultiplier: number;
  rate: number;
  projectileSpeed: number;
  range: number;
  crit: number;
  critMultiplier: number;
  pierce: number;
  explosive: number;
  freezeUntil: number;
  doubleUntil: number;
  spawnAt: number;
  lootAt: number;
  auxiliaryAt: number;
  bossSpawned: boolean;
  settled: boolean;
  lastSample: number;
};
export type Profile = {
  version: 1;
  overclock: boolean;
  coins: number;
  unlocked: WeaponId[];
  armor: number;
  power: number;
  reroll: number;
  records: Record<string, number>;
  runs: number;
  kills: number;
  words: number;
  seconds: number;
  settings: Settings;
};
