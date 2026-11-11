import { createSignal } from "solid-js";

import { setConfig } from "../../../../config/setters";
import { getConfig } from "../../../../config/store";
import { restartTest } from "../../../../test/test-logic";
import { RACE_WORDS } from "./race";

const [activeMinigame, setActiveMinigame] = createSignal<"race" | null>(null);
export { activeMinigame };

let previousSettings: { mode: typeof getConfig.mode; words: number } | null =
  null;

export function startRace(): void {
  if (activeMinigame() === "race") return;
  previousSettings = { mode: getConfig.mode, words: getConfig.words };
  if (!setConfig("words", RACE_WORDS)) {
    previousSettings = null;
    return;
  }
  setActiveMinigame("race");
  void restartTest();
}

export function restoreTestSettings(): void {
  if (activeMinigame() === null && previousSettings === null) return;
  setActiveMinigame(null);
  if (previousSettings !== null) {
    setConfig("words", previousSettings.words);
    setConfig("mode", previousSettings.mode);
    previousSettings = null;
  }
}

export function stopRace(): void {
  if (activeMinigame() === null) return;
  restoreTestSettings();
  void restartTest();
}

export function leaveRaceForTestSetting(): void {
  restoreTestSettings();
}

/** A setting changed outside the minigame controls. Keep its new value. */
export function forgetRaceForExternalSetting(): void {
  if (activeMinigame() === null) return;
  setActiveMinigame(null);
  previousSettings = null;
}
