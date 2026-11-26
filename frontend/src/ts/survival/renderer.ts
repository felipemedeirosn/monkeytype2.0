import { ENEMIES } from "./config";
import type { Game, LootKind, Point } from "./types";

export type Palette = {
  background: string;
  foreground: string;
  main: string;
  muted: string;
  panel: string;
  error: string;
};
export const LOOT_LABELS: Record<LootKind, string> = {
  health: "+ vida",
  shield: "+ escudo",
  freeze: "congelar",
  double: "2× dano / +20% velocidade",
  reroll: "+ reroll",
  chest: "baú",
};
export function readPalette(element: HTMLElement): Palette {
  const style = getComputedStyle(element);
  return {
    background: style.getPropertyValue("--bg-color"),
    foreground: style.getPropertyValue("--text-color"),
    main: style.getPropertyValue("--main-color"),
    muted: style.getPropertyValue("--sub-color"),
    panel: style.getPropertyValue("--sub-alt-color"),
    error: style.getPropertyValue("--error-color"),
  };
}
function circle(
  ctx: CanvasRenderingContext2D,
  point: Point,
  radius: number,
): void {
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
}
function polygon(
  ctx: CanvasRenderingContext2D,
  point: Point,
  radius: number,
  sides: number,
  rotation = 0,
): void {
  ctx.beginPath();
  for (let index = 0; index <= sides; index++) {
    const angle = (index / sides) * Math.PI * 2 + rotation;
    const x = point.x + Math.cos(angle) * radius;
    const y = point.y + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
}
export function drawArena(
  canvas: HTMLCanvasElement,
  game: Game | undefined,
  palette: Palette,
  reduced: boolean,
): void {
  const ctx = canvas.getContext("2d");
  if (ctx === null) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (
    canvas.width !== Math.round(width * dpr) ||
    canvas.height !== Math.round(height * dpr)
  ) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const scale = Math.min(width / 1000, height / 600);
  if (scale <= 0) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.lineWidth = 1 / scale;
  const time = game?.time ?? 0;
  const animated = !reduced && (game?.settings.effects ?? true);
  ctx.strokeStyle = palette.muted;
  ctx.globalAlpha = 0.15;
  for (const radius of [100, 190, 280, 380, 480]) {
    circle(ctx, { x: 0, y: 0 }, radius);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-500, 0);
  ctx.lineTo(500, 0);
  ctx.moveTo(0, -300);
  ctx.lineTo(0, 300);
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (game !== undefined) {
    for (const zone of game.zones) {
      ctx.fillStyle = palette.main;
      ctx.globalAlpha = 0.12;
      circle(ctx, zone, zone.radius);
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = palette.main;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      if (zone.source === "mine") {
        polygon(ctx, zone, 8, 4);
        ctx.stroke();
      }
    }
    for (const beam of game.beams) {
      const enemy = game.enemies.find((target) => target.id === beam.target);
      if (enemy === undefined) continue;
      ctx.strokeStyle = palette.main;
      ctx.lineWidth = animated ? 4 + Math.sin(time * 40) * 2 : 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(enemy.x, enemy.y);
      ctx.stroke();
    }
    for (const shot of game.projectiles) {
      if (shot.delay > time && shot.behavior !== "drone") continue;
      ctx.fillStyle = shot.type === "chemical" ? palette.muted : palette.main;
      if (shot.behavior === "drone") {
        polygon(ctx, shot, 7, 3, time);
        ctx.fill();
      } else {
        circle(ctx, shot, shot.behavior === "bullet" ? 3 : 6);
        ctx.fill();
      }
      if (animated) {
        const enemy = game.enemies.find((target) => target.id === shot.target);
        const angle =
          enemy === undefined
            ? 0
            : Math.atan2(enemy.y - shot.y, enemy.x - shot.x);
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 2;
        ctx.strokeStyle = palette.main;
        ctx.beginPath();
        ctx.moveTo(shot.x, shot.y);
        ctx.lineTo(
          shot.x - Math.cos(angle) * 17,
          shot.y - Math.sin(angle) * 17,
        );
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    for (const enemy of game.enemies) {
      const selected = enemy.id === game.target;
      const hit = time - enemy.lastHit < 0.12;
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.strokeStyle = selected || hit ? palette.main : palette.foreground;
      ctx.fillStyle = hit ? palette.main : palette.panel;
      if (enemy.kind === "warder") {
        ctx.globalAlpha = 0.15;
        circle(ctx, enemy, 100);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (enemy.kind === "wurm") {
        for (let index = 3; index > 0; index--) {
          const length = Math.hypot(enemy.x, enemy.y) || 1;
          circle(
            ctx,
            {
              x:
                enemy.x +
                (enemy.x / length) * index * 15 +
                Math.sin(time * 3 + index) * 5,
              y: enemy.y + (enemy.y / length) * index * 15,
            },
            enemy.radius - index * 2,
          );
          ctx.fill();
          ctx.stroke();
        }
      }
      polygon(
        ctx,
        enemy,
        enemy.radius,
        ENEMIES[enemy.kind].sides,
        Math.atan2(-enemy.y, -enemy.x),
      );
      ctx.fill();
      ctx.stroke();
      if (enemy.kind === "shooter" || enemy.kind === "boss") {
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y);
        const length = Math.hypot(enemy.x, enemy.y) || 1;
        ctx.lineTo(
          enemy.x - (enemy.x / length) * (enemy.radius + 8),
          enemy.y - (enemy.y / length) * (enemy.radius + 8),
        );
        ctx.stroke();
      }
      if (enemy.shield > 0) {
        circle(ctx, enemy, enemy.radius + 5);
        ctx.strokeStyle = palette.main;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (enemy.effects.length > 0) {
        circle(ctx, enemy, enemy.radius + 8);
        ctx.strokeStyle = palette.main;
        ctx.globalAlpha = 0.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = palette.muted;
      ctx.fillRect(enemy.x - 15, enemy.y + enemy.radius + 6, 30, 2);
      ctx.fillStyle = palette.main;
      ctx.fillRect(
        enemy.x - 15,
        enemy.y + enemy.radius + 6,
        (30 * enemy.hp) / enemy.maxHp,
        2,
      );
      if (selected) {
        circle(
          ctx,
          enemy,
          enemy.radius + 13 + (animated ? Math.sin(time * 6) * 2 : 0),
        );
        ctx.strokeStyle = palette.main;
        ctx.stroke();
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(enemy.x, enemy.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    for (const loot of game.loot) {
      ctx.strokeStyle = palette.main;
      ctx.lineWidth = 2;
      polygon(ctx, loot, 12, 4, Math.PI / 4);
      ctx.stroke();
      ctx.fillStyle = palette.main;
      ctx.font = "14px monospace";
      ctx.textAlign = "center";
      ctx.fillText("+", loot.x, loot.y + 5);
    }
    if ((game.auxiliaries.orb ?? 0) > 0) {
      circle(
        ctx,
        { x: Math.cos(time * 2) * 100, y: Math.sin(time * 2) * 100 },
        8,
      );
      ctx.fillStyle = palette.main;
      ctx.fill();
    }
    if ((game.auxiliaries.turret ?? 0) > 0) {
      polygon(ctx, { x: 32, y: 25 }, 7, 4, time);
      ctx.fillStyle = palette.main;
      ctx.fill();
    }
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.main;
  ctx.fillStyle = palette.panel;
  polygon(
    ctx,
    { x: 0, y: 0 },
    22 + (animated ? Math.sin(time * 3) * 1.5 : 0),
    6,
    animated ? time * 0.2 : 0,
  );
  ctx.fill();
  ctx.stroke();
  circle(ctx, { x: 0, y: 0 }, 6);
  ctx.fillStyle = palette.main;
  ctx.fill();
  if ((game?.shield ?? 0) > 0) {
    circle(ctx, { x: 0, y: 0 }, 31);
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (
    animated &&
    game?.feedback.some(
      (effect) =>
        effect.kind === "shot" &&
        effect.text === "lâmina" &&
        time - effect.born < 0.4,
    )
  ) {
    const angle = time * 18;
    ctx.strokeStyle = palette.main;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 90 * game.range, angle, angle + Math.PI * 0.6);
    ctx.stroke();
  }
  if (game === undefined) return;
  // Label collision avoidance, with selected target placed first. Font keeps a CSS-pixel minimum.
  const fontSize = Math.max(16, 12 / scale);
  const lineHeight = fontSize * 1.35;
  const bounds: { x: number; y: number; width: number }[] = [];
  const targets = [...game.enemies, ...game.loot].sort(
    (a, b) =>
      Number(b.id === game.target) - Number(a.id === game.target) || a.y - b.y,
  );
  const prefix = game.input.slice(0, game.matchedLength);
  for (const target of targets) {
    const selected = target.id === game.target;
    const compatible = prefix !== "" && target.word.startsWith(prefix);
    ctx.font = `${selected || compatible ? "bold " : ""}${fontSize}px monospace`;
    const textWidth = ctx.measureText(target.word).width + 12;
    const x = Math.max(
      -490 + textWidth / 2,
      Math.min(490 - textWidth / 2, target.x),
    );
    let y = target.y - ("radius" in target ? target.radius : 12) - 15;
    for (let attempt = 0; attempt < 12; attempt++) {
      if (
        !bounds.some(
          (bound) =>
            Math.abs(bound.x - x) < (bound.width + textWidth) / 2 &&
            Math.abs(bound.y - y) < lineHeight,
        )
      ) {
        break;
      }
      y += lineHeight;
    }
    y = Math.max(-280, Math.min(280, y));
    bounds.push({ x, y, width: textWidth });
    ctx.strokeStyle = palette.muted;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(target.x, target.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = palette.background;
    ctx.globalAlpha = 0.95;
    ctx.fillRect(x - textWidth / 2, y - fontSize, textWidth, lineHeight);
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
    let cursor = x - (textWidth - 12) / 2;
    for (let index = 0; index < target.word.length; index++) {
      const typed = compatible && index < prefix.length;
      const wrong =
        selected && index >= prefix.length && index < game.input.length;
      ctx.fillStyle = wrong
        ? palette.error
        : typed
          ? palette.main
          : palette.foreground;
      const hidden =
        "hp" in target &&
        target.kind === "stalker" &&
        index > Math.floor((time - target.born) / 1.5) &&
        !typed;
      const letter = hidden ? "·" : (target.word[index] ?? "");
      ctx.fillText(letter, cursor, y);
      cursor += ctx.measureText(letter).width;
    }
    if (!("hp" in target)) {
      ctx.fillStyle = palette.main;
      ctx.font = `${fontSize * 0.75}px monospace`;
      ctx.textAlign = "center";
      ctx.fillText(
        `${LOOT_LABELS[target.kind]} ${Math.ceil(target.expires - time)}s`,
        x,
        y + lineHeight,
      );
    }
  }
  if (animated) {
    for (const effect of game.feedback) {
      const age = time - effect.born;
      ctx.globalAlpha = Math.max(0, 1 - age / 0.8);
      ctx.strokeStyle = effect.kind === "core" ? palette.error : palette.main;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = effect.critical ? 3 : 1.5;
      if (
        effect.kind === "kill" ||
        effect.kind === "shot" ||
        effect.kind === "core" ||
        effect.kind === "blast"
      ) {
        circle(
          ctx,
          effect,
          effect.kind === "blast"
            ? effect.radius * Math.min(1, age * 3)
            : 10 + age * (effect.text === "lâmina" ? 180 : 70),
        );
        ctx.stroke();
      }
      if (effect.kind === "kill") {
        for (let index = 0; index < 6; index++) {
          const angle = (index * Math.PI) / 3;
          ctx.fillRect(
            effect.x + Math.cos(angle) * age * 80,
            effect.y + Math.sin(angle) * age * 80,
            3,
            3,
          );
        }
      }
      ctx.textAlign = "center";
      ctx.font = `${effect.critical ? "bold " : ""}${Math.max(13, 11 / scale)}px monospace`;
      ctx.fillText(effect.text, effect.x, effect.y - 15 - age * 25);
    }
  }
  ctx.globalAlpha = 1;
}
