import { BALANCE, DEFAULT_SETTINGS } from "./config";
import {
  addStatus,
  damageCore,
  dealDamage,
  fireWeapon,
  updateCombat,
} from "./combat";
import { checkLevel, openRewards } from "./progression";
import {
  comboError,
  comboWord,
  createCombo,
  decayCombo,
  distance,
  normalizeWord,
  prepareWords,
  seededRandom,
  selectTarget,
  typingMetrics,
} from "./typing";
import { feedback, nextWord, spawnEnemy, updateDirector } from "./world";
import type { Enemy, Game, Loot, Profile, Settings } from "./types";

export function createGame(
  words: string[],
  settings: Settings = DEFAULT_SETTINGS,
  seed = Date.now(),
  profile?: Profile,
): Game {
  const dictionary = prepareWords(
    words,
    settings.minLength,
    settings.maxLength,
  );
  if (dictionary.length < 12) {
    throw new Error(
      "Escolha comprimentos com pelo menos 12 palavras disponíveis.",
    );
  }
  const overclock =
    settings.modifier === "overclock" && profile?.overclock === true;
  const maxHp =
    (BALANCE.health + (profile?.armor ?? 0) * 30) * (overclock ? 0.75 : 1);
  return {
    phase: "playing",
    settings: structuredClone(settings),
    time: 0,
    rng: seededRandom(seed),
    nextId: 1,
    words: dictionary,
    enemies: [],
    loot: [],
    projectiles: [],
    zones: [],
    beams: [],
    feedback: [],
    hp: maxHp,
    maxHp,
    shield: 0,
    level: 1,
    xp: 0,
    nextXp: BALANCE.initialXp,
    target: null,
    input: "",
    matchedLength: 0,
    combo: createCombo(),
    stats: {
      correct: 0,
      incorrect: 0,
      keys: 0,
      words: 0,
      perfectWords: 0,
      kills: 0,
      damage: {},
      weaponKills: {},
      history: [{ time: 0, wpm: 0, accuracy: 100 }],
    },
    weapon: settings.weapon,
    evolved: [],
    auxiliaries: {},
    upgrades: {},
    choices: [],
    choiceReason: "level",
    rerolls: 2 + (profile?.reroll ?? 0),
    damageMultiplier: 1 + (profile?.power ?? 0) * 0.05,
    rate: overclock ? 1.2 : 1,
    projectileSpeed: 1,
    range: 1,
    crit: 0.05,
    critMultiplier: 2,
    pierce: 0,
    explosive: 1,
    freezeUntil: 0,
    doubleUntil: 0,
    spawnAt: 0.3,
    lootAt: 18,
    auxiliaryAt: 1,
    bossSpawned: false,
    settled: false,
    lastSample: 0,
  };
}
export function cancelWord(game: Game): void {
  game.target = null;
  game.input = "";
  game.matchedLength = 0;
  game.combo.wordError = false;
}
export function pauseGame(game: Game): void {
  if (game.phase === "playing") game.phase = "paused";
}
export function resumeGame(game: Game): void {
  if (game.phase === "paused") game.phase = "playing";
}
export function finishGame(game: Game): void {
  if (game.phase !== "won") game.phase = "lost";
}
export function collectLoot(game: Game, loot: Loot): void {
  if (
    !game.loot.some((item) => item.id === loot.id) ||
    loot.expires <= game.time
  ) {
    return;
  }
  game.loot = game.loot.filter((item) => item.id !== loot.id);
  if (loot.kind === "health") {
    game.hp = Math.min(game.maxHp, game.hp + game.maxHp * 0.2);
  }
  if (loot.kind === "shield") game.shield = Math.min(150, game.shield + 60);
  if (loot.kind === "freeze") game.freezeUntil = game.time + 6;
  if (loot.kind === "double") game.doubleUntil = game.time + 10;
  if (loot.kind === "reroll") game.rerolls++;
  if (loot.kind === "chest") openRewards(game, "chest");
  feedback(game, loot, "collect", loot.kind);
}
function matchingTargets(game: Game, prefix: string): (Enemy | Loot)[] {
  return [...game.enemies, ...game.loot].filter((entity) =>
    entity.word.startsWith(prefix),
  );
}
function completeWord(game: Game, target: Enemy | Loot): void {
  const word = target.word;
  game.stats.words++;
  if (!game.combo.wordError) game.stats.perfectWords++;
  comboWord(game.combo, game.time);
  cancelWord(game);
  if ("hp" in target) {
    fireWeapon(game, target, word);
    if (target.hp > 0) target.word = nextWord(game) || word;
  } else {
    collectLoot(game, target);
  }
}
export function typeCharacter(game: Game, character: string): void {
  if (game.phase !== "playing") return;
  if (character === "Enter") {
    const target = [...game.enemies, ...game.loot].find(
      (entity) => entity.id === game.target && entity.word === game.input,
    );
    if (target !== undefined && game.input.length === game.matchedLength) {
      completeWord(game, target);
    }
    return;
  }
  if (character === "Backspace") {
    game.stats.keys++;
    game.input = game.input.slice(0, -1);
    game.matchedLength = Math.min(game.matchedLength, game.input.length);
    const prefix = game.input.slice(0, game.matchedLength);
    game.target =
      prefix === ""
        ? null
        : (selectTarget(matchingTargets(game, prefix), prefix, game.target)
            ?.id ?? null);
    return;
  }
  const char = normalizeWord(character);
  // Printable typos (including spaces, digits and punctuation) must be corrected.
  if (
    char.length !== 1 ||
    char.charCodeAt(0) < 32 ||
    char.charCodeAt(0) === 127
  ) {
    return;
  }
  game.stats.keys++;
  const candidate = game.input + char;
  const matches =
    game.input.length === game.matchedLength
      ? matchingTargets(game, candidate)
      : [];
  const target = selectTarget(matches, candidate, game.target);
  game.input = candidate.slice(0, 64);
  if (target === undefined) {
    game.stats.incorrect++;
    comboError(game.combo);
    return;
  }
  game.stats.correct++;
  game.matchedLength = candidate.length;
  game.target = target.id;
  // An exact match can also be the beginning of a longer word. Enter accepts it.
  if (matches.length === 1 && candidate === target.word) {
    completeWord(game, target);
  }
}
function updateEnemies(game: Game, dt: number): void {
  for (const enemy of [...game.enemies]) {
    enemy.effects = enemy.effects.filter((effect) => effect.until > game.time);
    for (const effect of enemy.effects) {
      if (effect.damage > 0 && game.time >= effect.tick) {
        dealDamage(
          game,
          enemy,
          effect.damage * 0.25,
          effect.type,
          effect.source,
          false,
        );
        effect.tick = game.time + 0.25;
      }
    }
    if (enemy.hp <= 0) continue;
    if (enemy.maxShield > 0 && game.time - enemy.lastHit > 5) {
      enemy.shield = Math.min(enemy.maxShield, enemy.shield + 12 * dt);
    }
    const frozen =
      game.freezeUntil > game.time ||
      enemy.effects.some((effect) => effect.kind === "freeze");
    if (frozen) continue;
    const slow = enemy.effects.some((effect) => effect.kind === "slow")
      ? 0.5
      : 1;
    const speed = enemy.speed * slow * (game.doubleUntil > game.time ? 1.2 : 1);
    const dist = distance(enemy);
    const ranged = enemy.kind === "shooter" || enemy.kind === "boss";
    enemy.state = ranged && dist <= 185 ? "attack" : "advance";
    if (enemy.kind === "boss") {
      enemy.phase =
        enemy.hp / enemy.maxHp < 0.33
          ? 3
          : enemy.hp / enemy.maxHp < 0.66
            ? 2
            : 1;
      if (enemy.phase === 3 && Math.floor(game.time / 6) % 2 === 0) {
        enemy.state = "charge";
      }
    }
    if (enemy.state !== "attack") {
      const move = Math.min(
        dist,
        speed * dt * (enemy.state === "charge" ? 5 : 1),
      );
      enemy.x -= (enemy.x / Math.max(1, dist)) * move;
      enemy.y -= (enemy.y / Math.max(1, dist)) * move;
    }
    if (game.time >= enemy.cooldown) {
      if (ranged) {
        const count = enemy.kind === "boss" ? enemy.phase + 1 : 1;
        for (let index = 0; index < count; index++) {
          spawnEnemy(game, "missile", {
            x: enemy.x + (index - (count - 1) / 2) * 25,
            y: enemy.y,
          });
        }
        if (enemy.kind === "boss" && enemy.phase >= 2) {
          spawnEnemy(game, enemy.phase === 3 ? "shield" : "fast");
        }
      }
      if (enemy.kind === "swarmer") {
        spawnEnemy(game, "mini", { x: enemy.x + 12, y: enemy.y });
      }
      enemy.cooldown =
        game.time + (enemy.kind === "boss" ? 4 / enemy.phase : 5);
    }
    if (dist < enemy.radius + 22) {
      damageCore(game, enemy.damage);
      if (enemy.kind === "boss") {
        enemy.x = 0;
        enemy.y = -210;
        addStatus(game, enemy, "slow", 2, 0, "core", "electric");
      } else {
        game.enemies = game.enemies.filter((other) => other.id !== enemy.id);
      }
    }
    if (game.phase !== "playing") break;
  }
}
/** Fixed substeps, capped catch-up: hidden tabs pause instead of accumulating damage. */
export function stepGame(game: Game, elapsed: number): void {
  let remaining = Math.max(0, Math.min(0.1, elapsed));
  while (remaining > 0.00001 && game.phase === "playing") {
    const dt = Math.min(1 / 60, remaining);
    remaining -= dt;
    game.time += dt;
    decayCombo(game.combo, game.time);
    updateCombat(game, dt);
    if (game.phase !== "playing") break;
    updateEnemies(game, dt);
    if (game.phase !== "playing") break;
    updateDirector(game);
    game.loot = game.loot.filter((loot) => loot.expires > game.time);
    game.feedback = game.feedback.filter(
      (effect) => game.time - effect.born < 0.8,
    );
    checkLevel(game);
    if (game.time - game.lastSample >= 5) {
      const metrics = typingMetrics(game.stats, game.time);
      game.stats.history.push({
        time: game.time,
        wpm: metrics.net,
        accuracy: metrics.accuracy,
      });
      // Bounded history even in endless mode, preserving the whole run's shape.
      if (game.stats.history.length > 720) {
        game.stats.history = game.stats.history.filter(
          (_, index) => index % 2 === 0,
        );
      }
      game.lastSample = game.time;
    }
  }
  if (
    game.target !== null &&
    ![...game.enemies, ...game.loot].some((entity) => entity.id === game.target)
  ) {
    const prefix = game.input.slice(0, game.matchedLength);
    const target = selectTarget(matchingTargets(game, prefix), prefix, null);
    if (target === undefined) cancelWord(game);
    else game.target = target.id;
  }
}
export function scoreGame(game: Game): number {
  return Math.round(
    game.stats.kills * 100 +
      game.stats.words * 10 +
      game.time * 2 +
      (game.phase === "won" ? 5000 : 0),
  );
}
