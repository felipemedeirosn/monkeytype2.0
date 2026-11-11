export const RACE_WORDS = 200;

// Minigame thresholds use the player's live, net WPM.
export const raceAnimals = [
  { name: "Snail", emoji: "🐌", minWpm: 0 },
  { name: "Turtle", emoji: "🐢", minWpm: 15 },
  { name: "Human", emoji: "🏃", minWpm: 30 },
  { name: "Hare", emoji: "🐇", minWpm: 45 },
  { name: "Cheetah", emoji: "🐆", minWpm: 60 },
] as const;

export function getRaceAnimal(wpm: number): (typeof raceAnimals)[number] {
  return (
    raceAnimals.findLast((animal) => wpm >= animal.minWpm) ?? raceAnimals[0]
  );
}

export function getRaceProgress(completedWords: number): number {
  return Math.min(100, (Math.max(0, completedWords) / RACE_WORDS) * 100);
}
