import { cancelWord, pauseGame, typeCharacter } from "./engine";
import type { Game } from "./types";

/** Own only the game's input. Capture phase isolates it from global command shortcuts. */
export function bindSurvivalInput(
  input: HTMLInputElement,
  getGame: () => Game | undefined,
  changed: () => void,
): () => void {
  let composing = false;
  const handleKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    const game = getGame();
    if (
      game === undefined ||
      event.isComposing ||
      composing ||
      event.key === "Dead"
    ) {
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (game.input !== "") cancelWord(game);
      else pauseGame(game);
      changed();
    }
    if (event.key === "Backspace" || event.key === "Enter") {
      event.preventDefault();
      typeCharacter(game, event.key);
      changed();
    }
  };
  const commit = (text: string): void => {
    const game = getGame();
    if (game !== undefined) {
      for (const character of text.normalize("NFC")) {
        typeCharacter(game, character);
      }
    }
    input.value = "";
    changed();
  };
  const handleInput = (event: Event): void => {
    const typed = event as InputEvent;
    if (composing || typed.isComposing) return;
    if (typed.inputType === "deleteContentBackward") {
      const game = getGame();
      if (game !== undefined) typeCharacter(game, "Backspace");
      input.value = "";
      changed();
      return;
    }
    if (
      typed.inputType === "insertFromPaste" ||
      typed.inputType === "insertFromDrop"
    ) {
      input.value = "";
      return;
    }
    commit(input.value);
  };
  const startComposition = (): void => {
    composing = true;
  };
  const endComposition = (): void => {
    composing = false;
    commit(input.value);
  };
  const rejectPaste = (event: Event): void => {
    event.preventDefault();
  };
  const handleBlur = (): void => {
    const game = getGame();
    if (game !== undefined) pauseGame(game);
    changed();
  };
  input.addEventListener("keydown", handleKey, true);
  input.addEventListener("input", handleInput);
  input.addEventListener("compositionstart", startComposition);
  input.addEventListener("compositionend", endComposition);
  input.addEventListener("paste", rejectPaste);
  input.addEventListener("drop", rejectPaste);
  input.addEventListener("blur", handleBlur);
  return () => {
    input.removeEventListener("keydown", handleKey, true);
    input.removeEventListener("input", handleInput);
    input.removeEventListener("compositionstart", startComposition);
    input.removeEventListener("compositionend", endComposition);
    input.removeEventListener("paste", rejectPaste);
    input.removeEventListener("drop", rejectPaste);
    input.removeEventListener("blur", handleBlur);
  };
}
