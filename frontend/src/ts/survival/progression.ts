import { BALANCE, UPGRADES, UPGRADE_VALUES, WEAPONS } from "./config";
import type { Game, Upgrade } from "./types";

export function eligibleUpgrade(game: Game, upgrade: Upgrade): boolean {
  if ((game.upgrades[upgrade.id] ?? 0) >= upgrade.max) return false;
  if (upgrade.evolution !== undefined) {
    return (
      game.weapon === upgrade.evolution &&
      !game.evolved.includes(upgrade.evolution) &&
      (game.stats.weaponKills[upgrade.evolution] ?? 0) >= BALANCE.evolutionKills
    );
  }
  if (upgrade.id.startsWith("weapon-") && upgrade.weapon !== undefined) {
    return (
      game.weapon !== upgrade.weapon &&
      game.level >= WEAPONS[upgrade.weapon].level
    );
  }
  if (upgrade.weapon !== undefined && upgrade.weapon !== game.weapon) {
    return false;
  }
  if (upgrade.id === "heal") return game.hp < game.maxHp;
  if (upgrade.id === "pierce") {
    return game.weapon === "burst" || game.weapon === "hybrid";
  }
  if (upgrade.id === "range") {
    return (
      game.weapon === "rocket" ||
      game.weapon === "chemical" ||
      ((game.weapon === "laser" || game.weapon === "hybrid") &&
        game.evolved.includes(game.weapon)) ||
      ["turret", "blade", "orb", "mine"].some(
        (id) =>
          (game.auxiliaries[id as keyof typeof game.auxiliaries] ?? 0) > 0,
      )
    );
  }
  if (upgrade.id === "speed") {
    return (
      game.weapon !== "laser" ||
      Object.keys(game.auxiliaries).some((id) =>
        ["turret", "support", "ricochet"].includes(id),
      )
    );
  }
  return true;
}
export function rollUpgrades(game: Game): void {
  const pool = UPGRADES.filter(
    (upgrade) =>
      eligibleUpgrade(game, upgrade) &&
      (game.choiceReason !== "chest" ||
        (upgrade.weapon === undefined && upgrade.evolution === undefined)),
  );
  const weights = { common: 6, uncommon: 3, rare: 1 };
  game.choices = [];
  // A newly earned evolution is always visible; other choices remain weighted.
  const evolution = pool.find((upgrade) => upgrade.evolution !== undefined);
  if (evolution !== undefined) {
    game.choices.push(evolution);
    pool.splice(pool.indexOf(evolution), 1);
  }
  while (game.choices.length < 3 && pool.length > 0) {
    let roll =
      game.rng() *
      pool.reduce((sum, upgrade) => sum + weights[upgrade.rarity], 0);
    const index = pool.findIndex((upgrade) => {
      roll -= weights[upgrade.rarity];
      return roll < 0;
    });
    const selected = pool.splice(Math.max(0, index), 1)[0];
    if (selected !== undefined) game.choices.push(selected);
  }
}
export function openRewards(game: Game, reason: "level" | "chest"): void {
  if (game.phase === "won" || game.phase === "lost") return;
  game.phase = "upgrade";
  game.choiceReason = reason;
  rollUpgrades(game);
}
export function checkLevel(game: Game): void {
  if (game.phase !== "playing" || game.xp < game.nextXp) return;
  game.xp -= game.nextXp;
  game.level++;
  game.nextXp = Math.round(game.nextXp * 1.25);
  openRewards(game, "level");
}
export function chooseUpgrade(game: Game, id: string): boolean {
  if (game.phase !== "upgrade") return false;
  const upgrade = game.choices.find((choice) => choice.id === id);
  if (upgrade === undefined) return false;
  game.upgrades[id] = (game.upgrades[id] ?? 0) + 1;
  if (upgrade.evolution !== undefined) {
    game.evolved.push(upgrade.evolution);
  } else if (upgrade.auxiliary !== undefined) {
    game.auxiliaries[upgrade.auxiliary] =
      (game.auxiliaries[upgrade.auxiliary] ?? 0) + 1;
  } else if (id.startsWith("weapon-") && upgrade.weapon !== undefined) {
    game.weapon = upgrade.weapon;
  } else if (id === "damage") {
    game.damageMultiplier += UPGRADE_VALUES.damage;
  } else if (id === "rate") {
    game.rate += UPGRADE_VALUES.rate;
  } else if (id === "speed") {
    game.projectileSpeed += UPGRADE_VALUES.speed;
  } else if (id === "range") {
    game.range += UPGRADE_VALUES.range;
  } else if (id === "crit") {
    game.crit += UPGRADE_VALUES.crit;
  } else if (id === "heal") {
    game.hp = Math.min(game.maxHp, game.hp + game.maxHp * UPGRADE_VALUES.heal);
  } else if (id === "pierce") {
    game.pierce++;
  } else if (id === "explosive") {
    game.explosive += UPGRADE_VALUES.explosive;
  }
  game.choices = [];
  game.phase = "playing";
  checkLevel(game);
  return true;
}
export function rerollUpgrades(game: Game): boolean {
  if (game.phase !== "upgrade" || game.rerolls <= 0) return false;
  game.rerolls--;
  rollUpgrades(game);
  return true;
}
