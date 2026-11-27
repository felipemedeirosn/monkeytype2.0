import type {
  AuxiliaryId,
  EnemyKind,
  Settings,
  Upgrade,
  WeaponId,
} from "./types";

export const BALANCE = {
  health: 300,
  damage: 40,
  duration: 600,
  maxEnemies: 40,
  maxProjectiles: 160,
  maxZones: 24,
  maxFeedback: 100,
  initialXp: 120,
  spawnInterval: 2,
  rushWindow: 4,
  rushDecay: 3,
  maxRush: 5,
  evolutionKills: 12,
};
export const DEFAULT_SETTINGS: Settings = {
  mode: "survival",
  difficulty: "normal",
  language: "portuguese",
  vocabulary: "common",
  minLength: 3,
  maxLength: 10,
  lengths: [5, 3, 1],
  weapon: "burst",
  modifier: "standard",
  effects: true,
  sound: true,
  music: true,
};
export const DIFFICULTY = {
  easy: { health: 0.8, speed: 0.65, spawn: 1.5, budget: 0.7 },
  normal: { health: 1, speed: 1, spawn: 1, budget: 1 },
  hard: { health: 1.25, speed: 1.2, spawn: 0.8, budget: 1.2 },
};
export const WEAPON_TUNING = {
  burst: { count: 3, interval: 0.1, speed: 500, lifetime: 4 },
  laser: { duration: 1.2, interval: 0.2, damage: 8, burn: 4, chainRange: 180 },
  rocket: {
    multiplier: 1.4,
    speed: 220,
    radius: 70,
    evolvedRadius: 110,
    chainRange: 180,
  },
  chemical: {
    multiplier: 0.6,
    radius: 65,
    evolvedRadius: 95,
    duration: 5,
    damage: 8,
    interval: 0.5,
  },
  drones: {
    multiplier: 0.3,
    count: 2,
    evolvedCount: 3,
    speed: 160,
    duration: 5,
    interval: 0.65,
  },
  hybrid: { beamDamage: 4 },
};
export const UPGRADE_VALUES = {
  damage: 0.15,
  rate: 0.1,
  speed: 0.05,
  range: 0.1,
  crit: 0.02,
  heal: 0.2,
  explosive: 0.2,
};
type EnemyConfig = {
  hp: number;
  speed: number;
  damage: number;
  xp: number;
  radius: number;
  shield: number;
  cost: number;
  unlock: number;
  sides: number;
  label: string;
};
export const ENEMIES: Record<EnemyKind, EnemyConfig> = {
  drone: {
    hp: 80,
    speed: 10,
    damage: 18,
    xp: 25,
    radius: 10,
    shield: 0,
    cost: 1,
    unlock: 0,
    sides: 4,
    label: "Drone",
  },
  fast: {
    hp: 40,
    speed: 23,
    damage: 12,
    xp: 20,
    radius: 7,
    shield: 0,
    cost: 1,
    unlock: 20,
    sides: 3,
    label: "Veloz",
  },
  tank: {
    hp: 240,
    speed: 5,
    damage: 40,
    xp: 60,
    radius: 17,
    shield: 0,
    cost: 3,
    unlock: 35,
    sides: 6,
    label: "Tanque",
  },
  shield: {
    hp: 90,
    speed: 9,
    damage: 24,
    xp: 45,
    radius: 12,
    shield: 60,
    cost: 2,
    unlock: 50,
    sides: 4,
    label: "Escudo",
  },
  shooter: {
    hp: 90,
    speed: 9,
    damage: 16,
    xp: 50,
    radius: 11,
    shield: 0,
    cost: 3,
    unlock: 70,
    sides: 3,
    label: "Atirador",
  },
  splitter: {
    hp: 100,
    speed: 9,
    damage: 20,
    xp: 40,
    radius: 13,
    shield: 0,
    cost: 2,
    unlock: 90,
    sides: 5,
    label: "Divisor",
  },
  stalker: {
    hp: 65,
    speed: 12,
    damage: 18,
    xp: 40,
    radius: 9,
    shield: 0,
    cost: 2,
    unlock: 110,
    sides: 3,
    label: "Oculto",
  },
  warder: {
    hp: 130,
    speed: 6,
    damage: 20,
    xp: 70,
    radius: 13,
    shield: 0,
    cost: 4,
    unlock: 130,
    sides: 6,
    label: "Guardião",
  },
  swarmer: {
    hp: 140,
    speed: 6,
    damage: 20,
    xp: 65,
    radius: 14,
    shield: 0,
    cost: 4,
    unlock: 160,
    sides: 5,
    label: "Colmeia",
  },
  wurm: {
    hp: 200,
    speed: 8,
    damage: 30,
    xp: 75,
    radius: 13,
    shield: 0,
    cost: 4,
    unlock: 190,
    sides: 6,
    label: "Wurm",
  },
  mini: {
    hp: 25,
    speed: 19,
    damage: 8,
    xp: 10,
    radius: 6,
    shield: 0,
    cost: 0.5,
    unlock: Infinity,
    sides: 3,
    label: "Fragmento",
  },
  missile: {
    hp: 10,
    speed: 37,
    damage: 16,
    xp: 8,
    radius: 5,
    shield: 0,
    cost: 0.25,
    unlock: Infinity,
    sides: 3,
    label: "Projétil",
  },
  boss: {
    hp: 3200,
    speed: 5,
    damage: 28,
    xp: 500,
    radius: 30,
    shield: 0,
    cost: 12,
    unlock: Infinity,
    sides: 8,
    label: "O Arquivista",
  },
};
export const WEAPONS: Record<
  WeaponId,
  {
    name: string;
    description: string;
    evolution: string;
    cost: number;
    level: number;
  }
> = {
  burst: {
    name: "Pulso",
    description: "Rajada de três projéteis cinéticos.",
    evolution: "Ricochetes e perfuração",
    cost: 0,
    level: 1,
  },
  laser: {
    name: "Facho",
    description: "Feixe contínuo que queima por 1,2 s.",
    evolution: "Feixe em três alvos",
    cost: 60,
    level: 2,
  },
  rocket: {
    name: "Ruptura",
    description: "Foguete com explosão em área.",
    evolution: "Detonações em cadeia",
    cost: 90,
    level: 3,
  },
  chemical: {
    name: "Reagente",
    description: "Poças persistentes de veneno e lentidão.",
    evolution: "Poças maiores e congelamento",
    cost: 90,
    level: 3,
  },
  drones: {
    name: "Enxame",
    description: "Drones perseguem e atacam repetidamente.",
    evolution: "Três drones por palavra",
    cost: 120,
    level: 4,
  },
  hybrid: {
    name: "Prisma",
    description: "Rajada cinética e arco térmico simultâneos.",
    evolution: "Perfuração e eletrificação",
    cost: 160,
    level: 5,
  },
};
export const AUXILIARIES: Record<
  AuxiliaryId,
  { name: string; description: string }
> = {
  turret: {
    name: "Torreta",
    description: "Dispara automaticamente no inimigo mais próximo.",
  },
  blade: {
    name: "Lâmina",
    description: "Cada palavra gira uma lâmina ao redor do núcleo.",
  },
  orb: { name: "Orbe", description: "Orbita e eletrifica inimigos próximos." },
  mine: {
    name: "Mina vocálica",
    description: "Palavras iniciadas por vogal deixam uma mina elétrica.",
  },
  support: {
    name: "Drone auxiliar",
    description: "Persegue inimigos automaticamente.",
  },
  ricochet: {
    name: "Rebote",
    description: "Cada palavra lança um tiro que ricocheteia.",
  },
};
export const UPGRADES: Upgrade[] = [
  {
    id: "damage",
    name: "Amplificador",
    description: "+15% de dano",
    rarity: "common",
    max: 8,
  },
  {
    id: "rate",
    name: "Acelerador",
    description: "+10% de cadência e pulsos",
    rarity: "common",
    max: 8,
  },
  {
    id: "speed",
    name: "Propulsão",
    description: "+5% de velocidade dos projéteis",
    rarity: "common",
    max: 8,
  },
  {
    id: "range",
    name: "Expansão",
    description: "+10% de alcance e raio de área",
    rarity: "common",
    max: 6,
  },
  {
    id: "crit",
    name: "Precisão",
    description: "+2 pontos percentuais de crítico",
    rarity: "uncommon",
    max: 10,
  },
  {
    id: "heal",
    name: "Reparo",
    description: "Recupera 20% da vida máxima",
    rarity: "common",
    max: 999,
  },
  {
    id: "pierce",
    name: "Perfuração",
    description: "+1 alvo atravessado pelos projéteis cinéticos",
    rarity: "uncommon",
    max: 3,
  },
  {
    id: "explosive",
    name: "Carga extra",
    description: "+20% de dano explosivo",
    rarity: "uncommon",
    max: 5,
    weapon: "rocket",
  },
  ...Object.entries(WEAPONS)
    .filter(([id]) => id !== "burst")
    .map(([id, weapon]): Upgrade => ({
      id: `weapon-${id}`,
      name: weapon.name,
      description: `Trocar arma principal: ${weapon.description}`,
      rarity: "uncommon",
      max: 999,
      weapon: id as WeaponId,
    })),
  ...Object.entries(AUXILIARIES).map(([id, auxiliary]): Upgrade => ({
    id: `aux-${id}`,
    name: auxiliary.name,
    description: auxiliary.description,
    rarity: "uncommon",
    max: 3,
    auxiliary: id as AuxiliaryId,
  })),
  ...Object.entries(WEAPONS).map(([id, weapon]): Upgrade => ({
    id: `evolve-${id}`,
    name: `${weapon.name} II`,
    description: weapon.evolution,
    rarity: "rare",
    max: 1,
    evolution: id as WeaponId,
  })),
];
