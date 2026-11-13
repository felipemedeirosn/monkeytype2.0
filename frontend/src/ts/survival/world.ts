import { BALANCE, DIFFICULTY, ENEMIES } from "./config";
import { chooseWord, distance } from "./typing";
import type {
  Enemy,
  EnemyKind,
  Feedback,
  Game,
  Loot,
  LootKind,
  Point,
} from "./types";

export function nextWord(game: Game): string {
  return chooseWord(
    game.words,
    [...game.enemies, ...game.loot].map((entity) => entity.word),
    game.rng,
    game.settings.lengths,
    Math.min(3, game.time / 180),
  );
}
export function feedback(
  game: Game,
  point: Point,
  kind: Feedback["kind"],
  text = "",
  critical = false,
  radius = 70,
): void {
  game.feedback.push({
    ...point,
    kind,
    text,
    critical,
    born: game.time,
    radius,
  });
  if (game.feedback.length > BALANCE.maxFeedback) game.feedback.shift();
}
export function spawnEnemy(
  game: Game,
  kind: EnemyKind,
  position?: Point,
): Enemy | undefined {
  if (game.enemies.length >= BALANCE.maxEnemies) return undefined;
  const word = nextWord(game);
  if (word === "") return undefined;
  const config = ENEMIES[kind];
  const difficulty = DIFFICULTY[game.settings.difficulty];
  const angle = game.rng() * Math.PI * 2;
  // Edges of a fixed 1000 x 600 world, with room for labels.
  const radius = Math.min(
    450 / Math.max(0.01, Math.abs(Math.cos(angle))),
    245 / Math.max(0.01, Math.abs(Math.sin(angle))),
  );
  const hp =
    config.hp * difficulty.health * (1 + Math.min(2.5, game.time / 600));
  const enemy: Enemy = {
    id: game.nextId++,
    kind,
    word,
    hp,
    maxHp: hp,
    shield: config.shield,
    maxShield: config.shield,
    speed:
      config.speed * difficulty.speed * (1 + Math.min(0.8, game.time / 900)),
    damage: config.damage,
    xp: config.xp,
    radius: config.radius,
    cooldown: game.time + 4,
    lastHit: -Infinity,
    born: game.time,
    state: "advance",
    phase: 1,
    effects: [],
    ...(position ?? {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    }),
  };
  game.enemies.push(enemy);
  return enemy;
}
export function spawnLoot(
  game: Game,
  kind?: LootKind,
  point?: Point,
): Loot | undefined {
  if (game.loot.length >= 4) return undefined;
  const word = nextWord(game);
  if (word === "") return undefined;
  const kinds: LootKind[] = [
    "health",
    "shield",
    "freeze",
    "double",
    "reroll",
    "chest",
  ];
  const loot: Loot = {
    id: game.nextId++,
    kind: kind ?? kinds[Math.floor(game.rng() * kinds.length)] ?? "health",
    word,
    expires: game.time + 18,
    ...(point ?? { x: (game.rng() - 0.5) * 620, y: (game.rng() - 0.5) * 350 }),
  };
  game.loot.push(loot);
  return loot;
}
export function updateDirector(game: Game): void {
  if (
    game.settings.mode === "survival" &&
    game.time >= BALANCE.duration &&
    !game.bossSpawned
  ) {
    // Reserve capacity for the boss even when the ordinary threat budget is full.
    if (game.enemies.length >= BALANCE.maxEnemies) game.enemies.pop();
    if (spawnEnemy(game, "boss", { x: 0, y: -220 }) !== undefined) {
      game.bossSpawned = true;
    }
  }
  if (game.time >= game.lootAt) {
    spawnLoot(game);
    game.lootAt = game.time + 25 + game.rng() * 15;
  }
  if (game.time < game.spawnAt) return;
  const difficulty = DIFFICULTY[game.settings.difficulty];
  const budget = Math.min(
    48,
    (5 + game.time / 18 + game.level * 0.6) * difficulty.budget,
  );
  const current = game.enemies.reduce(
    (sum, enemy) => sum + ENEMIES[enemy.kind].cost,
    0,
  );
  const specialCount = game.enemies.filter(
    (enemy) => ENEMIES[enemy.kind].cost >= 3,
  ).length;
  const eligible = (Object.keys(ENEMIES) as EnemyKind[]).filter(
    (kind) =>
      ENEMIES[kind].unlock <= game.time &&
      ENEMIES[kind].cost + current <= budget &&
      (ENEMIES[kind].cost < 3 || specialCount < 6),
  );
  const kind = eligible[Math.floor(game.rng() * eligible.length)];
  if (kind !== undefined) spawnEnemy(game, kind);
  game.spawnAt =
    game.time +
    Math.max(
      0.55,
      (BALANCE.spawnInterval * difficulty.spawn) / (1 + game.time / 240),
    );
}
export function nearestEnemy(
  game: Game,
  point: Point = { x: 0, y: 0 },
  excluded: number[] = [],
): Enemy | undefined {
  return game.enemies
    .filter((enemy) => enemy.hp > 0 && !excluded.includes(enemy.id))
    .sort((a, b) => distance(a, point) - distance(b, point) || a.id - b.id)[0];
}
