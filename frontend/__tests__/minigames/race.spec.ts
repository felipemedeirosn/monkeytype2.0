import { describe, expect, it } from "vitest";

import {
  getRaceAnimal,
  getRaceProgress,
} from "../../src/ts/components/pages/test/minigames/race";

describe("animal race", () => {
  it.each([
    [0, "Snail"],
    [14, "Snail"],
    [15, "Turtle"],
    [29, "Turtle"],
    [30, "Human"],
    [44, "Human"],
    [45, "Hare"],
    [59, "Hare"],
    [60, "Cheetah"],
    [120, "Cheetah"],
  ])("maps %i WPM to %s", (wpm, animal) => {
    expect(getRaceAnimal(wpm).name).toBe(animal);
  });

  it("reaches the finish only at 200 completed words", () => {
    expect(getRaceProgress(0)).toBe(0);
    expect(getRaceProgress(100)).toBe(50);
    expect(getRaceProgress(199)).toBe(99.5);
    expect(getRaceProgress(200)).toBe(100);
  });
});
