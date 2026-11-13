/** Deterministic typing bot for balance smoke checks; not a substitute for playtesting. */
import { readFileSync } from "node:fs";
import { DEFAULT_SETTINGS } from "../src/ts/survival/config";
import { createGame, stepGame, typeCharacter } from "../src/ts/survival/engine";
import { chooseUpgrade } from "../src/ts/survival/progression";
import { distance } from "../src/ts/survival/typing";
import type { Settings } from "../src/ts/survival/types";

const dictionary = JSON.parse(
  readFileSync(
    new URL("../static/languages/portuguese_1k.json", import.meta.url),
    "utf8",
  ),
) as { words: string[] };
const scenarios: { difficulty: Settings["difficulty"]; wpm: number }[] = [
  { difficulty: "easy", wpm: 45 },
  { difficulty: "normal", wpm: 75 },
  { difficulty: "hard", wpm: 100 },
];
for (const scenario of scenarios) {
  const game = createGame(
    dictionary.words,
    { ...DEFAULT_SETTINGS, difficulty: scenario.difficulty },
    42,
  );
  const priorities = [
    "evolve-drones",
    "weapon-drones",
    "aux-support",
    "aux-turret",
    "damage",
    "rate",
    "evolve-burst",
    "aux-mine",
    "aux-orb",
    "aux-ricochet",
    "aux-blade",
    "crit",
    "heal",
    "speed",
    "pierce",
  ];
  let nextKey = 0;
  for (
    let frame = 0;
    frame < 900 * 60 && game.phase !== "lost" && game.phase !== "won";
    frame++
  ) {
    if (game.phase === "upgrade") {
      const choice = [...game.choices].sort((a, b) => {
        const rank = (id: string): number =>
          id === "heal" && game.hp < game.maxHp * 0.5
            ? -1
            : priorities.includes(id)
              ? priorities.indexOf(id)
              : 99;
        return rank(a.id) - rank(b.id);
      })[0];
      if (choice !== undefined) chooseUpgrade(game, choice.id);
    }
    if (game.time >= nextKey) {
      const entities = [...game.enemies, ...game.loot];
      const locked = entities.find((target) => target.id === game.target);
      const healing =
        game.hp < game.maxHp * 0.8
          ? game.loot.find(
              (loot) => loot.kind === "health" || loot.kind === "shield",
            )
          : undefined;
      const target =
        locked ??
        healing ??
        [...game.enemies].sort((a, b) => distance(a) - distance(b))[0];
      if (target !== undefined) {
        typeCharacter(game, target.word[game.input.length] ?? "Backspace");
      }
      nextKey = game.time + 12 / scenario.wpm;
    }
    stepGame(game, 1 / 60);
  }
  console.log(
    JSON.stringify({
      ...scenario,
      phase: game.phase,
      seconds: Math.round(game.time),
      kills: game.stats.kills,
      level: game.level,
      health: Math.round(game.hp),
      weapon: game.weapon,
      evolved: game.evolved,
    }),
  );
}
