import { describe, expect, it } from "vitest";

import {
  BALANCE,
  DEFAULT_SETTINGS,
  UPGRADES,
} from "../../src/ts/survival/config";
import {
  addStatus,
  damageCore,
  dealDamage,
  fireWeapon,
  projectile,
} from "../../src/ts/survival/combat";
import {
  cancelWord,
  collectLoot,
  createGame,
  finishGame,
  pauseGame,
  resumeGame,
  stepGame,
  typeCharacter,
} from "../../src/ts/survival/engine";
import {
  buyModifier,
  buyPermanent,
  buyUnlock,
  loadProfile,
  newProfile,
  saveProfile,
  settleGame,
  SURVIVAL_STORAGE_KEY,
} from "../../src/ts/survival/persistence";
import {
  checkLevel,
  chooseUpgrade,
  eligibleUpgrade,
  rerollUpgrades,
  rollUpgrades,
} from "../../src/ts/survival/progression";
import {
  chooseWord,
  comboError,
  comboWord,
  createCombo,
  decayCombo,
  perfectBonus,
  prepareWords,
  seededRandom,
  selectTarget,
  typingMetrics,
} from "../../src/ts/survival/typing";
import {
  spawnEnemy,
  spawnLoot,
  updateDirector,
} from "../../src/ts/survival/world";
import type {
  Enemy,
  EnemyKind,
  Game,
  LootKind,
  WeaponId,
} from "../../src/ts/survival/types";

const words = [
  "casa",
  "casal",
  "cama",
  "ação",
  "mar",
  "sol",
  "terra",
  "vento",
  "fogo",
  "pedra",
  "lua",
  "rio",
  "monte",
  "vale",
  "campo",
  "brisa",
  "nuvem",
  "folha",
  "tronco",
  "areia",
  "navio",
  "barco",
  "sonho",
  "livro",
  "porta",
  "janela",
  "estrela",
  "viagem",
  "motor",
  "disco",
  "prato",
  "gato",
  "lobo",
  "urso",
  "peixe",
  "ave",
  "tigre",
  "leão",
  "arco",
  "ponte",
  "jardim",
  "metal",
  "vidro",
  "planta",
  "lago",
  "serra",
  "chão",
  "piso",
  "copo",
  "pano",
  "teto",
  "chuva",
];
function game(): Game {
  const result = createGame(words, DEFAULT_SETTINGS, 123);
  result.spawnAt = Infinity;
  result.lootAt = Infinity;
  result.crit = 0;
  return result;
}
function enemy(
  current: Game,
  kind: EnemyKind = "drone",
  x = 160,
  word = "casa",
): Enemy {
  const target = spawnEnemy(current, kind, { x, y: 0 });
  if (target === undefined) throw new Error("Enemy capacity reached");
  target.word = word;
  target.speed = 0;
  return target;
}
function advance(current: Game, seconds: number): void {
  for (let index = 0; index < Math.ceil(seconds * 60); index++) {
    stepGame(current, 1 / 60);
  }
}
function type(current: Game, text: string): void {
  for (const char of text) typeCharacter(current, char);
}

describe("survival targeting and statistics", () => {
  it("prefers an exact match, then the current target, then distance and stable id", () => {
    const targets = [
      { id: 3, word: "casa", x: 100, y: 0 },
      { id: 2, word: "casal", x: 60, y: 0 },
      { id: 1, word: "cama", x: -60, y: 0 },
    ];
    expect(selectTarget(targets, "ca", null)?.id).toBe(1);
    expect(selectTarget(targets, "ca", 3)?.id).toBe(3);
    expect(selectTarget(targets, "casa", 2)?.id).toBe(3);
    expect(
      selectTarget<(typeof targets)[number]>([], "z", null),
    ).toBeUndefined();
  });
  it("locks a target even if another compatible enemy moves closer", () => {
    const current = game();
    const first = enemy(current);
    const second = enemy(current, "drone", 200, "casco");
    type(current, "c");
    second.x = 40;
    type(current, "as");
    expect(current.target).toBe(first.id);
    expect(current.projectiles).toHaveLength(0);
    type(current, "a");
    expect(current.projectiles).toHaveLength(3);
    expect(first.hp).toBe(80);
    expect(first.word).not.toBe("casa");
  });
  it.each(["abajur", "abacaxi"])(
    "fires at %s even when the other word with the same prefix is closer",
    (word) => {
      const current = game();
      const other = word === "abajur" ? "abacaxi" : "abajur";
      const closer = enemy(current, "drone", 100, other);
      const target = enemy(current, "drone", 200, word);
      type(current, "aba");
      expect(current.target).toBe(closer.id);
      type(current, word.slice(3));
      expect(current.projectiles.map((shot) => shot.target)).toEqual(
        Array.from({ length: 3 }, () => target.id),
      );
      expect(current.stats.incorrect).toBe(0);
      expect(current.stats.perfectWords).toBe(1);
    },
  );
  it("can change branches after backspacing to the shared prefix", () => {
    const current = game();
    const shorter = enemy(current, "drone", 100, "abajur");
    const longer = enemy(current, "drone", 200, "abacaxi");
    type(current, "abaj");
    expect(current.target).toBe(shorter.id);
    typeCharacter(current, "Backspace");
    type(current, "caxi");
    expect(current.projectiles[0]?.target).toBe(longer.id);
    expect(current.stats.incorrect).toBe(0);
  });
  it.each(["casa", "casal"])(
    "can complete %s when both words exist",
    (word) => {
      const current = game();
      const shorter = enemy(current, "drone", 200, "casa");
      const longer = enemy(current, "drone", 100, "casal");
      type(current, "casa");
      expect(current.projectiles).toHaveLength(0);
      typeCharacter(current, word === "casa" ? "Enter" : "l");
      expect(current.projectiles[0]?.target).toBe(
        word === "casa" ? shorter.id : longer.id,
      );
      expect(current.stats.correct).toBe(word.length);
      expect(current.stats.perfectWords).toBe(1);
    },
  );
  it("preserves the prefix when a compatible target survives", () => {
    const current = game();
    const closer = enemy(current, "drone", 100, "abacaxi");
    const target = enemy(current, "drone", 200, "abajur");
    type(current, "aba");
    dealDamage(current, closer, closer.hp, "kinetic", "burst");
    advance(current, 1 / 60);
    expect(current.target).toBe(target.id);
    expect(current.input).toBe("aba");
    type(current, "jur");
    expect(current.stats.perfectWords).toBe(1);
  });
  it("rejects shots through typos and requires backspace", () => {
    const current = game();
    enemy(current);
    type(current, "cxasa");
    expect(current.stats.words).toBe(0);
    expect(current.projectiles).toHaveLength(0);
    for (let index = 0; index < 4; index++) typeCharacter(current, "Backspace");
    type(current, "asa");
    expect(current.stats.words).toBe(1);
    expect(current.stats.perfectWords).toBe(0);
    expect(current.stats.incorrect).toBe(4);
  });
  it("cancels and reacquires without artificial words or shots", () => {
    const current = game();
    enemy(current);
    type(current, "ca");
    cancelWord(current);
    expect(current.target).toBeNull();
    expect(current.input).toBe("");
    expect(current.stats.words).toBe(0);
    type(current, "c");
    typeCharacter(current, "Backspace");
    expect(current.target).toBeNull();
  });
  it("normalizes accented words and filters punctuation, numbers and duplicates", () => {
    expect(
      prepareWords(
        ["ac\u0327a\u0303o", "AÇÃO", "abc!", "abc1", "中文", "sol"],
        3,
        8,
      ),
    ).toEqual(["ação", "sol"]);
    const current = game();
    enemy(current, "drone", 100, "ação");
    type(current, "AÇÃO");
    expect(current.stats.words).toBe(1);
  });
  it("avoids duplicate words and ambiguous prefixes whenever possible", () => {
    expect(
      chooseWord(["casa", "casal", "vento"], ["casa"], () => 0, [1, 1, 1], 0),
    ).toBe("vento");
    expect(chooseWord(["casa"], ["casa"], () => 0, [1, 1, 1], 0)).toBe("");
  });
  it("uses a repeatable seeded generator", () => {
    const a = seededRandom(17);
    const b = seededRandom(17);
    expect(Array.from({ length: 20 }, a)).toEqual(
      Array.from({ length: 20 }, b),
    );
  });
  it("calculates raw/net WPM using actual character input and active time", () => {
    const current = game();
    current.stats.correct = 250;
    current.stats.incorrect = 50;
    current.stats.keys = 330;
    current.stats.words = 20;
    current.stats.perfectWords = 15;
    expect(typingMetrics(current.stats, 60)).toEqual({
      raw: 60,
      net: 50,
      accuracy: (250 / 300) * 100,
      wordAccuracy: 75,
    });
    expect(typingMetrics(current.stats, 0).net).toBe(0);
  });
  it("caps Word Rush, decays on inactivity and breaks Perfect Input on error", () => {
    const combo = createCombo();
    for (let index = 0; index < 30; index++) comboWord(combo, index);
    expect(combo.rush).toBe(5);
    expect(perfectBonus(combo)).toBe(0.1);
    decayCombo(combo, 34);
    expect(combo.rush).toBe(4);
    comboError(combo);
    expect(combo.perfect).toBe(0);
    expect(combo.rush).toBe(3);
    comboWord(combo, 35);
    expect(combo.perfect).toBe(0);
    expect(combo.bestPerfect).toBe(30);
  });
});

describe("survival combat", () => {
  it("does not silently accept spaces, punctuation or digits inside a word", () => {
    for (const typo of [" ", "!", "3"]) {
      const current = game();
      enemy(current);
      type(current, `ca${typo}sa`);
      expect(current.projectiles).toHaveLength(0);
      expect(current.stats.words).toBe(0);
      expect(current.stats.incorrect).toBe(3);
    }
  });
  it("applies damage only on projectile collision, requiring multiple words", () => {
    const current = game();
    const target = enemy(current);
    type(current, "casa");
    expect(target.hp).toBe(80);
    advance(current, 1);
    expect(target.hp).toBeCloseTo(40);
    expect(current.stats.kills).toBe(0);
    type(current, target.word);
    advance(current, 1);
    expect(current.stats.kills).toBe(1);
    expect(current.stats.weaponKills["burst"]).toBe(1);
    expect(current.xp).toBe(25);
  });
  it("critical damage uses a controlled RNG and tracks actual damage", () => {
    const current = game();
    const target = enemy(current);
    current.crit = 0.5;
    current.rng = () => 0;
    expect(dealDamage(current, target, 20, "thermal", "laser")).toBe(40);
    expect(current.stats.damage["laser"]).toBe(40);
    expect(current.stats.correct).toBe(0);
  });
  it("splits a Splitter once and awards XP only once", () => {
    const current = game();
    const target = enemy(current, "splitter");
    dealDamage(current, target, 999, "thermal", "laser");
    dealDamage(current, target, 999, "thermal", "laser");
    expect(current.enemies.map((item) => item.kind)).toEqual(["mini", "mini"]);
    expect(current.stats.kills).toBe(1);
  });
  it("regenerates shields only after the no-hit interval", () => {
    const current = game();
    const target = enemy(current, "shield");
    dealDamage(current, target, 30, "kinetic", "burst");
    advance(current, 4);
    expect(target.shield).toBe(30);
    expect(target.hp).toBe(90);
    advance(current, 2);
    expect(target.shield).toBeGreaterThan(40);
  });
  it("warders mitigate nearby damage; tanks resist kinetic damage", () => {
    const current = game();
    const target = enemy(current);
    enemy(current, "warder", 190, "vento");
    expect(dealDamage(current, target, 20, "thermal", "laser")).toBe(11);
    current.enemies = [];
    const tank = enemy(current, "tank");
    expect(dealDamage(current, tank, 20, "kinetic", "burst")).toBe(16);
  });
  it("expires status effects and resumes movement after freezing", () => {
    const current = game();
    const target = enemy(current);
    target.speed = 10;
    addStatus(current, target, "freeze", 1, 0, "chemical", "chemical");
    advance(current, 0.5);
    expect(target.x).toBe(160);
    advance(current, 1);
    expect(target.x).toBeLessThan(160);
    expect(target.effects).toHaveLength(0);
  });
  it("shooters launch word-bearing interceptable missiles", () => {
    const current = game();
    const shooter = enemy(current, "shooter");
    shooter.cooldown = 0;
    stepGame(current, 0.1);
    const missile = current.enemies.find((target) => target.kind === "missile");
    expect(missile?.word.length).toBeGreaterThan(0);
    if (missile === undefined) throw new Error("missing missile");
    dealDamage(current, missile, 20, "kinetic", "burst");
    expect(current.enemies).not.toContain(missile);
  });
  it("swarmers create minions and segmented wurms break apart", () => {
    const current = game();
    const swarmer = enemy(current, "swarmer");
    swarmer.cooldown = 0;
    stepGame(current, 0.1);
    expect(current.enemies.some((target) => target.kind === "mini")).toBe(true);
    const wurm = enemy(current, "wurm", 250, "metal");
    dealDamage(current, wurm, 999, "thermal", "laser");
    expect(
      current.enemies.filter((target) => target.kind === "mini"),
    ).toHaveLength(4);
  });
  it.each([
    "burst",
    "laser",
    "rocket",
    "chemical",
    "drones",
    "hybrid",
  ] as WeaponId[])(
    "%s produces real damage and keeps automatic attacks out of typing metrics",
    (weapon) => {
      const current = game();
      current.weapon = weapon;
      const target = enemy(current, "tank");
      fireWeapon(current, target, "casa");
      advance(current, 2);
      expect(target.hp).toBeLessThan(target.maxHp);
      expect(current.stats.damage[weapon]).toBeGreaterThan(0);
      expect(current.stats.words).toBe(0);
      expect(current.stats.correct).toBe(0);
    },
  );
  it("rockets damage nearby enemies; chemicals leave persistent zones", () => {
    const current = game();
    const first = enemy(current, "tank");
    const second = enemy(current, "tank", 190, "vento");
    current.weapon = "rocket";
    fireWeapon(current, first, "casa");
    advance(current, 1);
    expect(second.hp).toBeLessThan(second.maxHp);
    current.weapon = "chemical";
    fireWeapon(current, first, "casa");
    advance(current, 1);
    expect(current.zones.length).toBeGreaterThan(0);
    expect(first.effects.some((effect) => effect.kind === "poison")).toBe(true);
  });
  it("ricochets reach another target without tunnelling", () => {
    const current = game();
    const first = enemy(current);
    const second = enemy(current, "drone", 220, "vento");
    projectile(current, first, "burst", "bullet", 10, {
      bounce: 1,
      speed: 4000,
    });
    advance(current, 0.3);
    expect(first.hp).toBe(70);
    expect(second.hp).toBe(73);
  });
  it("auxiliaries activate automatically, by word, and by initial vowel", () => {
    const current = game();
    const target = enemy(current, "tank", 70, "ação");
    current.auxiliaries = {
      turret: 1,
      blade: 1,
      orb: 1,
      mine: 1,
      support: 1,
      ricochet: 1,
    };
    fireWeapon(current, target, "ação");
    expect(current.zones.some((zone) => zone.source === "mine")).toBe(true);
    expect(current.stats.damage["blade"]).toBeGreaterThan(0);
    advance(current, 2);
    expect(current.stats.damage["turret"]).toBeGreaterThan(0);
    expect(current.stats.words).toBe(0);
  });
});

describe("survival progression and lifecycle", () => {
  it("unlocks an optional modifier with a real damage-rate/health tradeoff", () => {
    const profile = newProfile();
    profile.coins = 120;
    expect(buyModifier(profile)).toBe(true);
    expect(buyModifier(profile)).toBe(false);
    const current = createGame(
      words,
      { ...DEFAULT_SETTINGS, modifier: "overclock" },
      42,
      profile,
    );
    expect(current.maxHp).toBe(225);
    expect(current.rate).toBe(1.2);
    expect(profile.coins).toBe(0);
  });
  it("pauses on leveling, offers three eligible unique options and resumes", () => {
    const current = game();
    current.xp = BALANCE.initialXp - 1;
    checkLevel(current);
    expect(current.phase).toBe("playing");
    current.xp++;
    checkLevel(current);
    expect(current.phase).toBe("upgrade");
    expect(current.level).toBe(2);
    expect(new Set(current.choices.map((choice) => choice.id)).size).toBe(3);
    expect(
      current.choices.every((choice) => eligibleUpgrade(current, choice)),
    ).toBe(true);
    const before = current.time;
    stepGame(current, 0.1);
    expect(current.time).toBe(before);
    expect(chooseUpgrade(current, "invalid")).toBe(false);
    expect(chooseUpgrade(current, current.choices[0]?.id ?? "")).toBe(true);
    expect(current.phase).toBe("playing");
  });
  it("handles XP spanning multiple levels without dropping choices", () => {
    const current = game();
    current.xp = 300;
    checkLevel(current);
    chooseUpgrade(current, current.choices[0]?.id ?? "");
    expect(current.level).toBe(3);
    expect(current.phase).toBe("upgrade");
  });
  it("only offers applicable upgrades, respecting caps and limited rerolls", () => {
    const current = game();
    current.upgrades["damage"] = 8;
    for (const id of [
      "damage",
      "heal",
      "explosive",
      "weapon-hybrid",
      "evolve-burst",
    ]) {
      const upgrade = UPGRADES.find((item) => item.id === id);
      if (upgrade === undefined) throw new Error("missing upgrade");
      expect(eligibleUpgrade(current, upgrade)).toBe(false);
    }
    current.xp = current.nextXp;
    checkLevel(current);
    expect(rerollUpgrades(current)).toBe(true);
    expect(rerollUpgrades(current)).toBe(true);
    expect(rerollUpgrades(current)).toBe(false);
  });
  it("offers an earned weapon evolution and changes its attack pattern", () => {
    const current = game();
    current.weapon = "laser";
    current.stats.weaponKills["laser"] = BALANCE.evolutionKills;
    current.phase = "upgrade";
    rollUpgrades(current);
    expect(current.choices[0]?.id).toBe("evolve-laser");
    chooseUpgrade(current, "evolve-laser");
    const first = enemy(current);
    enemy(current, "tank", 180, "vento");
    enemy(current, "tank", 200, "metal");
    fireWeapon(current, first, "casa");
    expect(current.beams).toHaveLength(3);
  });
  it.each([
    "health",
    "shield",
    "freeze",
    "double",
    "reroll",
    "chest",
  ] as LootKind[])("collects %s once, with a real effect", (kind) => {
    const current = game();
    current.hp = 100;
    const loot = spawnLoot(current, kind);
    if (loot === undefined) throw new Error("missing loot");
    type(current, loot.word);
    collectLoot(current, loot);
    expect(current.loot).toHaveLength(0);
    expect(current.stats.words).toBe(1);
    if (kind === "health") expect(current.hp).toBe(160);
    if (kind === "shield") expect(current.shield).toBe(60);
    if (kind === "freeze") expect(current.freezeUntil).toBe(6);
    if (kind === "double") expect(current.doubleUntil).toBe(10);
    if (kind === "reroll") expect(current.rerolls).toBe(3);
    if (kind === "chest") expect(current.phase).toBe("upgrade");
  });
  it("expires loot and powerups, releasing a stale selected target", () => {
    const current = game();
    const loot = spawnLoot(current, "health");
    if (loot === undefined) throw new Error("missing loot");
    loot.word = "casa";
    loot.expires = 0.1;
    type(current, "c");
    advance(current, 0.2);
    expect(current.loot).toHaveLength(0);
    expect(current.target).toBeNull();
  });
  it("pause freezes simulation and input; restart creates clean state", () => {
    const current = game();
    const target = enemy(current);
    target.speed = 20;
    pauseGame(current);
    advance(current, 2);
    type(current, "casa");
    expect(current.time).toBe(0);
    expect(target.x).toBe(160);
    expect(current.stats.keys).toBe(0);
    resumeGame(current);
    advance(current, 1);
    expect(target.x).toBeLessThan(160);
    expect(game().time).toBe(0);
    expect(game().enemies).toHaveLength(0);
  });
  it("loses on core destruction; training stays alive", () => {
    const current = game();
    current.hp = 1;
    enemy(current, "drone", 0);
    stepGame(current, 0.1);
    expect(current.phase).toBe("lost");
    const training = game();
    training.settings.mode = "training";
    damageCore(training, 1000);
    expect(training.hp).toBe(1);
    expect(training.phase).toBe("playing");
  });
  it("spawns the final boss at 10 minutes and wins only on its death", () => {
    const current = game();
    current.time = 600;
    updateDirector(current);
    const boss = current.enemies.find((target) => target.kind === "boss");
    if (boss === undefined) throw new Error("missing boss");
    expect(current.phase).toBe("playing");
    boss.hp = boss.maxHp * 0.25;
    stepGame(current, 0.1);
    expect(boss.phase).toBe(3);
    dealDamage(current, boss, 99999, "thermal", "laser");
    expect(current.phase).toBe("won");
  });
  it("bounds threat counts and projectile counts", () => {
    const current = game();
    for (let index = 0; index < 100; index++) spawnEnemy(current, "drone");
    expect(current.enemies).toHaveLength(40);
    const target = current.enemies[0];
    if (target === undefined) throw new Error("missing target");
    for (let index = 0; index < 300; index++) {
      projectile(current, target, "burst", "bullet", 10);
    }
    expect(current.projectiles).toHaveLength(160);
  });
  it("persists unlocks independently, rejects corrupt saves and settles only once", () => {
    const store = new Map<string, string>();
    store.set("monkeytype.config", "untouched");
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };
    const profile = newProfile();
    profile.coins = 200;
    expect(buyUnlock(profile, "laser")).toBe(true);
    expect(buyUnlock(profile, "laser")).toBe(false);
    expect(buyPermanent(profile, "armor")).toBe(true);
    expect(saveProfile(storage, profile)).toBe(true);
    expect(loadProfile(storage)).toEqual(profile);
    expect(store.get("monkeytype.config")).toBe("untouched");
    const current = game();
    current.stats.kills = 20;
    finishGame(current);
    expect(settleGame(profile, current)).toBe(10);
    expect(settleGame(profile, current)).toBe(0);
    store.set(SURVIVAL_STORAGE_KEY, '{"version":99}');
    expect(loadProfile(storage)).toEqual(newProfile());
    expect(
      saveProfile(
        {
          setItem: () => {
            throw new Error("quota");
          },
        },
        profile,
      ),
    ).toBe(false);
  });
});
