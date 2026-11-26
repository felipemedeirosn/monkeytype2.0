import { afterEach, describe, expect, it, vi } from "vitest";
import { createGame, resumeGame } from "../../src/ts/survival/engine";
import { bindSurvivalInput } from "../../src/ts/survival/input";
import { spawnEnemy } from "../../src/ts/survival/world";

const words = [
  "ação",
  "casa",
  "vento",
  "terra",
  "mar",
  "sol",
  "lua",
  "chuva",
  "pedra",
  "fogo",
  "brisa",
  "nuvem",
  "rio",
];
afterEach(() => {
  document.body.replaceChildren();
});

describe("survival keyboard integration", () => {
  it("commits decomposed IME input once, isolates shortcuts and cleans listeners", () => {
    const game = createGame(words);
    const target = spawnEnemy(game, "drone");
    if (target === undefined) throw new Error("missing target");
    target.word = "ação";
    const input = document.createElement("input");
    document.body.append(input);
    const changed = vi.fn();
    const globalKey = vi.fn();
    document.addEventListener("keydown", globalKey);
    const cleanup = bindSurvivalInput(input, () => game, changed);
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(globalKey).not.toHaveBeenCalled();
    expect(game.phase).toBe("paused");
    resumeGame(game);
    input.dispatchEvent(
      new CompositionEvent("compositionstart", { bubbles: true }),
    );
    input.value = "ac\u0327a\u0303o";
    input.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        isComposing: true,
        inputType: "insertCompositionText",
      }),
    );
    expect(game.stats.words).toBe(0);
    input.dispatchEvent(
      new CompositionEvent("compositionend", {
        bubbles: true,
        data: input.value,
      }),
    );
    input.dispatchEvent(
      new InputEvent("input", { bubbles: true, inputType: "insertText" }),
    );
    expect(game.stats.words).toBe(1);
    expect(game.stats.correct).toBe(4);
    cleanup();
    input.value = "casa";
    input.dispatchEvent(
      new InputEvent("input", { bubbles: true, inputType: "insertText" }),
    );
    expect(game.stats.words).toBe(1);
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(globalKey).toHaveBeenCalledOnce();
    document.removeEventListener("keydown", globalKey);
  });
  it("rejects paste and pauses on focus loss", () => {
    const game = createGame(words);
    const target = spawnEnemy(game, "drone");
    if (target === undefined) throw new Error("missing target");
    target.word = "casa";
    const input = document.createElement("input");
    document.body.append(input);
    const cleanup = bindSurvivalInput(
      input,
      () => game,
      () => undefined,
    );
    input.value = "casa";
    input.dispatchEvent(
      new InputEvent("input", { bubbles: true, inputType: "insertFromPaste" }),
    );
    expect(game.stats.words).toBe(0);
    const paste = new Event("paste", { cancelable: true });
    input.dispatchEvent(paste);
    expect(paste.defaultPrevented).toBe(true);
    input.dispatchEvent(new FocusEvent("blur"));
    expect(game.phase).toBe("paused");
    cleanup();
  });
  it("corrects without native input duplication and cancels before pausing", () => {
    const game = createGame(words);
    const target = spawnEnemy(game, "drone");
    if (target === undefined) throw new Error("missing target");
    target.word = "casa";
    const input = document.createElement("input");
    const cleanup = bindSurvivalInput(
      input,
      () => game,
      () => undefined,
    );
    input.value = "cx";
    input.dispatchEvent(new InputEvent("input", { inputType: "insertText" }));
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Backspace", cancelable: true }),
    );
    expect(game.input).toBe("c");
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", cancelable: true }),
    );
    expect(game.target).toBeNull();
    expect(game.phase).toBe("playing");
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", cancelable: true }),
    );
    expect(game.phase).toBe("paused");
    cleanup();
  });
  it("uses Enter to confirm a complete word that is also a prefix", () => {
    const game = createGame(words);
    const shorter = spawnEnemy(game, "drone");
    const longer = spawnEnemy(game, "drone");
    if (shorter === undefined || longer === undefined) {
      throw new Error("missing targets");
    }
    shorter.word = "casa";
    longer.word = "casal";
    const input = document.createElement("input");
    const cleanup = bindSurvivalInput(input, () => game, vi.fn());
    input.value = "casa";
    input.dispatchEvent(new InputEvent("input", { inputType: "insertText" }));
    expect(game.projectiles).toHaveLength(0);
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      cancelable: true,
    });
    input.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(game.projectiles[0]?.target).toBe(shorter.id);
    cleanup();
  });
});
