import { BALANCE, WEAPON_TUNING } from "./config";
import { distance, perfectBonus } from "./typing";
import { feedback, nearestEnemy, spawnEnemy, spawnLoot } from "./world";
import type {
  AuxiliaryId,
  DamageType,
  Enemy,
  Game,
  Point,
  Projectile,
  StatusKind,
  WeaponId,
} from "./types";

export function addStatus(
  game: Game,
  enemy: Enemy,
  kind: StatusKind,
  duration: number,
  damage: number,
  source: string,
  type: DamageType,
): void {
  const current = enemy.effects.find((effect) => effect.kind === kind);
  if (current !== undefined) {
    current.until = game.time + duration;
    current.damage = Math.max(current.damage, damage);
    return;
  }
  enemy.effects.push({
    kind,
    until: game.time + duration,
    tick: game.time + 0.25,
    damage,
    source,
    type,
  });
}
export function dealDamage(
  game: Game,
  enemy: Enemy,
  base: number,
  type: DamageType,
  source: string,
  canCrit = true,
): number {
  if (enemy.hp <= 0 || game.phase === "won" || game.phase === "lost") return 0;
  const critical =
    canCrit && game.rng() < Math.min(0.8, game.crit + perfectBonus(game.combo));
  const protectedByWarder =
    enemy.kind !== "warder" &&
    game.enemies.some(
      (other) =>
        other.kind === "warder" && other.hp > 0 && distance(enemy, other) < 100,
    );
  const resistance = enemy.kind === "tank" && type === "kinetic" ? 0.8 : 1;
  const electric = enemy.effects.some(
    (effect) => effect.kind === "shock" && effect.until > game.time,
  )
    ? 1.15
    : 1;
  const amount =
    base *
    game.damageMultiplier *
    (game.doubleUntil > game.time ? 2 : 1) *
    (critical ? game.critMultiplier : 1) *
    (protectedByWarder ? 0.55 : 1) *
    resistance *
    electric *
    (type === "explosive" ? game.explosive : 1);
  const shieldDamage = Math.min(enemy.shield, amount);
  enemy.shield -= shieldDamage;
  const actual = Math.min(enemy.hp, amount - shieldDamage);
  enemy.hp -= actual;
  enemy.lastHit = game.time;
  game.stats.damage[source] =
    (game.stats.damage[source] ?? 0) + actual + shieldDamage;
  feedback(game, enemy, "hit", `${Math.ceil(actual + shieldDamage)}`, critical);
  if (enemy.hp <= 0) {
    game.stats.kills++;
    game.xp += enemy.xp;
    game.stats.weaponKills[source] = (game.stats.weaponKills[source] ?? 0) + 1;
    game.enemies = game.enemies.filter((other) => other.id !== enemy.id);
    feedback(game, enemy, "kill", `+${enemy.xp} xp`);
    if (game.target === enemy.id) {
      game.target = null;
      game.input = "";
      game.combo.wordError = false;
    }
    if (enemy.kind === "splitter") {
      spawnEnemy(game, "mini", { x: enemy.x - 16, y: enemy.y });
      spawnEnemy(game, "mini", { x: enemy.x + 16, y: enemy.y });
    }
    if (enemy.kind === "wurm") {
      for (let index = 0; index < 3; index++) {
        spawnEnemy(game, "mini", { x: enemy.x + index * 17, y: enemy.y + 10 });
      }
    }
    if (game.rng() < 0.06) spawnLoot(game, undefined, enemy);
    if (enemy.kind === "boss" && game.settings.mode === "survival") {
      game.phase = "won";
    }
  }
  return actual + shieldDamage;
}
export function damageCore(game: Game, amount: number): void {
  const absorbed = Math.min(game.shield, amount);
  game.shield -= absorbed;
  game.hp = Math.max(
    game.settings.mode === "training" ? 1 : 0,
    game.hp - amount + absorbed,
  );
  feedback(game, { x: 0, y: 0 }, "core", `−${Math.round(amount)}`);
  if (game.hp === 0) game.phase = "lost";
}
export function projectile(
  game: Game,
  target: Enemy,
  source: WeaponId | AuxiliaryId,
  behavior: Projectile["behavior"],
  damage: number,
  options: Partial<Projectile> = {},
): void {
  if (game.projectiles.length >= BALANCE.maxProjectiles) return;
  game.projectiles.push({
    id: game.nextId++,
    x: 0,
    y: 0,
    target: target.id,
    damage,
    source,
    behavior,
    type:
      behavior === "rocket"
        ? "explosive"
        : behavior === "chemical"
          ? "chemical"
          : behavior === "drone"
            ? "electric"
            : "kinetic",
    speed:
      (behavior === "rocket"
        ? WEAPON_TUNING.rocket.speed
        : behavior === "drone"
          ? WEAPON_TUNING.drones.speed
          : WEAPON_TUNING.burst.speed) * game.projectileSpeed,
    expires:
      game.time +
      (behavior === "drone"
        ? WEAPON_TUNING.drones.duration
        : WEAPON_TUNING.burst.lifetime),
    delay: game.time,
    radius: 3,
    pierce: 0,
    bounce: 0,
    hit: [],
    ...options,
  });
}
function areaDamage(
  game: Game,
  point: Point,
  radius: number,
  damage: number,
  type: DamageType,
  source: string,
): void {
  for (const enemy of [...game.enemies]) {
    if (distance(point, enemy) <= radius + enemy.radius) {
      dealDamage(game, enemy, damage, type, source);
      if (type === "electric") {
        addStatus(game, enemy, "shock", 2, 0, source, type);
      }
    }
  }
}
export function fireWeapon(game: Game, target: Enemy, word: string): void {
  const weapon = game.weapon;
  const evolved = game.evolved.includes(weapon);
  const rate = game.rate * (1 + game.combo.rush * 0.1);
  const damage = BALANCE.damage;
  if (weapon === "burst" || weapon === "hybrid") {
    for (let index = 0; index < WEAPON_TUNING.burst.count; index++) {
      projectile(
        game,
        target,
        weapon,
        "bullet",
        damage / WEAPON_TUNING.burst.count,
        {
          delay: game.time + (index * WEAPON_TUNING.burst.interval) / rate,
          pierce: game.pierce + (evolved ? 1 : 0),
          bounce: evolved ? 2 : 0,
        },
      );
    }
  }
  if (weapon === "laser" || weapon === "hybrid") {
    const targets = [
      target,
      ...game.enemies.filter(
        (enemy) =>
          enemy.id !== target.id &&
          distance(enemy, target) < WEAPON_TUNING.laser.chainRange * game.range,
      ),
    ].slice(0, evolved ? 3 : 1);
    for (const enemy of targets) {
      game.beams.push({
        target: enemy.id,
        expires: game.time + WEAPON_TUNING.laser.duration,
        tick: game.time,
        damage:
          weapon === "hybrid"
            ? WEAPON_TUNING.hybrid.beamDamage
            : WEAPON_TUNING.laser.damage,
        source: weapon,
      });
    }
    game.beams = game.beams.slice(-24);
  }
  if (weapon === "rocket") {
    projectile(
      game,
      target,
      weapon,
      "rocket",
      damage * WEAPON_TUNING.rocket.multiplier,
      {
        radius: evolved
          ? WEAPON_TUNING.rocket.evolvedRadius
          : WEAPON_TUNING.rocket.radius,
      },
    );
  }
  if (weapon === "chemical") {
    projectile(
      game,
      target,
      weapon,
      "chemical",
      damage * WEAPON_TUNING.chemical.multiplier,
      {
        radius: evolved
          ? WEAPON_TUNING.chemical.evolvedRadius
          : WEAPON_TUNING.chemical.radius,
      },
    );
  }
  if (weapon === "drones") {
    for (
      let index = 0;
      index <
      (evolved
        ? WEAPON_TUNING.drones.evolvedCount
        : WEAPON_TUNING.drones.count);
      index++
    ) {
      projectile(
        game,
        target,
        weapon,
        "drone",
        damage * WEAPON_TUNING.drones.multiplier,
        {
          x: index * 15,
          y: -20,
        },
      );
    }
  }
  const blade = game.auxiliaries.blade ?? 0;
  if (blade > 0) {
    areaDamage(
      game,
      { x: 0, y: 0 },
      90 * game.range,
      30 * blade,
      "kinetic",
      "blade",
    );
    feedback(game, { x: 0, y: 0 }, "shot", "lâmina");
  }
  const mine = game.auxiliaries.mine ?? 0;
  if (mine > 0 && /^[aeiouáàâãéêíóôõúü]/u.test(word)) {
    game.zones.push({
      x: target.x,
      y: target.y,
      radius: 55 * game.range,
      expires: game.time + 8,
      damage: mine * 20,
      source: "mine",
      type: "electric",
      tick: game.time + 0.4,
    });
  }
  if ((game.auxiliaries.ricochet ?? 0) > 0) {
    projectile(game, target, "ricochet", "bullet", 18, {
      bounce: 2 + (game.auxiliaries.ricochet ?? 0),
    });
  }
  feedback(game, { x: 0, y: 0 }, "shot");
}
function impact(game: Game, shot: Projectile, enemy: Enemy): void {
  if (shot.behavior === "rocket") {
    feedback(game, enemy, "blast", "", false, shot.radius * game.range);
    areaDamage(
      game,
      enemy,
      shot.radius * game.range,
      shot.damage,
      shot.type,
      shot.source,
    );
    if (game.evolved.includes("rocket")) {
      const next = nearestEnemy(game, enemy, [enemy.id]);
      if (
        next !== undefined &&
        distance(next, enemy) < WEAPON_TUNING.rocket.chainRange * game.range
      ) {
        feedback(game, next, "blast", "", false, 70 * game.range);
        areaDamage(
          game,
          next,
          70 * game.range,
          shot.damage * 0.5,
          "explosive",
          shot.source,
        );
      }
    }
  } else if (shot.behavior === "chemical") {
    dealDamage(game, enemy, shot.damage, shot.type, shot.source);
    game.zones.push({
      x: enemy.x,
      y: enemy.y,
      radius: shot.radius * game.range,
      expires: game.time + WEAPON_TUNING.chemical.duration,
      damage: WEAPON_TUNING.chemical.damage,
      type: "chemical",
      source: shot.source,
      tick: game.time,
    });
  } else {
    dealDamage(game, enemy, shot.damage, shot.type, shot.source);
    if (shot.type === "electric") {
      addStatus(game, enemy, "shock", 2, 0, shot.source, "electric");
    }
    if (shot.source === "hybrid" && game.evolved.includes("hybrid")) {
      addStatus(game, enemy, "shock", 3, 4, shot.source, "electric");
    }
  }
}
export function updateCombat(game: Game, dt: number): void {
  const rate = game.rate * (1 + game.combo.rush * 0.1);
  for (const shot of game.projectiles) {
    if (game.time < shot.delay || game.time >= shot.expires) continue;
    let target = game.enemies.find((enemy) => enemy.id === shot.target);
    if (target === undefined) {
      target = nearestEnemy(game, shot, shot.hit);
      if (target !== undefined) shot.target = target.id;
    }
    if (target === undefined) {
      shot.expires = 0;
      continue;
    }
    const travel = shot.speed * dt;
    const dist = distance(shot, target);
    const previous = { x: shot.x, y: shot.y };
    shot.x +=
      ((target.x - shot.x) / Math.max(1, dist)) * Math.min(dist, travel);
    shot.y +=
      ((target.y - shot.y) / Math.max(1, dist)) * Math.min(dist, travel);
    // Swept segment collision prevents fast projectiles tunnelling through enemies.
    const candidates = game.enemies.filter(
      (enemy) =>
        !shot.hit.includes(enemy.id) &&
        (enemy.id === target?.id || shot.pierce > 0),
    );
    for (const enemy of candidates) {
      const dx = shot.x - previous.x;
      const dy = shot.y - previous.y;
      const t = Math.max(
        0,
        Math.min(
          1,
          ((enemy.x - previous.x) * dx + (enemy.y - previous.y) * dy) /
            Math.max(0.001, dx * dx + dy * dy),
        ),
      );
      if (
        distance(enemy, { x: previous.x + t * dx, y: previous.y + t * dy }) >
        enemy.radius + 4
      ) {
        continue;
      }
      impact(game, shot, enemy);
      shot.hit.push(enemy.id);
      if (shot.behavior === "drone") {
        shot.delay = game.time + WEAPON_TUNING.drones.interval / rate;
        shot.hit = [];
        break;
      }
      if (shot.pierce > 0 || shot.bounce > 0) {
        if (shot.pierce > 0) {
          shot.pierce--;
        } else {
          shot.bounce--;
          shot.damage *= 0.7;
        }
        const next = nearestEnemy(game, shot, shot.hit);
        if (next !== undefined) {
          shot.target = next.id;
          break;
        }
      }
      shot.expires = 0;
      break;
    }
  }
  game.projectiles = game.projectiles.filter(
    (shot) => shot.expires > game.time,
  );
  for (const beam of game.beams) {
    const enemy = game.enemies.find((target) => target.id === beam.target);
    if (
      enemy !== undefined &&
      game.time >= beam.tick &&
      beam.expires > game.time
    ) {
      dealDamage(game, enemy, beam.damage, "thermal", beam.source);
      addStatus(
        game,
        enemy,
        "burn",
        2,
        WEAPON_TUNING.laser.burn,
        beam.source,
        "thermal",
      );
      beam.tick = game.time + WEAPON_TUNING.laser.interval / rate;
    }
  }
  game.beams = game.beams.filter(
    (beam) =>
      beam.expires > game.time &&
      game.enemies.some((enemy) => enemy.id === beam.target),
  );
  for (const zone of game.zones) {
    if (game.time < zone.tick || game.time >= zone.expires) continue;
    for (const enemy of [...game.enemies]) {
      if (distance(enemy, zone) <= zone.radius) {
        dealDamage(game, enemy, zone.damage, zone.type, zone.source, false);
        addStatus(
          game,
          enemy,
          zone.type === "chemical" ? "poison" : "shock",
          2,
          3,
          zone.source,
          zone.type,
        );
        addStatus(game, enemy, "slow", 1, 0, zone.source, zone.type);
        if (zone.source === "chemical" && game.evolved.includes("chemical")) {
          addStatus(game, enemy, "freeze", 0.6, 0, zone.source, zone.type);
        }
        if (zone.source === "mine") zone.expires = 0;
      }
    }
    zone.tick = game.time + WEAPON_TUNING.chemical.interval / rate;
  }
  game.zones = game.zones
    .filter((zone) => zone.expires > game.time)
    .slice(-BALANCE.maxZones);
  if (game.time >= game.auxiliaryAt) {
    const enemy = nearestEnemy(game);
    if (enemy !== undefined) {
      const turret = game.auxiliaries.turret ?? 0;
      if (turret > 0 && distance(enemy) < 330 * game.range) {
        projectile(game, enemy, "turret", "bullet", 16 * turret);
      }
      const support = game.auxiliaries.support ?? 0;
      if (support > 0) {
        projectile(game, enemy, "support", "drone", 6 * support, {
          expires: game.time + 2,
        });
      }
      const orb = game.auxiliaries.orb ?? 0;
      if (orb > 0) {
        const point = {
          x: Math.cos(game.time * 2) * 100,
          y: Math.sin(game.time * 2) * 100,
        };
        areaDamage(game, point, 50 * game.range, 25 * orb, "electric", "orb");
      }
    }
    game.auxiliaryAt = game.time + 1 / rate;
  }
}
