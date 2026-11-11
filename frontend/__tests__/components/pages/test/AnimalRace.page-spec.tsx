import { afterEach, describe, expect, it } from "vitest";

import {
  cleanupTestPage,
  renderTestPage,
} from "../../../__harness__/test-page";

afterEach(async () => cleanupTestPage());

describe("animal race", () => {
  it("selects a 200 word test and advances with completed words", async () => {
    const page = await renderTestPage();
    const { activeMinigame, stopRace } =
      await import("../../../../src/ts/components/pages/test/minigames/state");
    const { getConfig } = await import("../../../../src/ts/config/store");
    const { setCurrentLiveStats } =
      await import("../../../../src/ts/states/test");
    const previous = { mode: getConfig.mode, words: getConfig.words };
    const click = (text: string): void => {
      const button = [...document.querySelectorAll("button")].find(
        (candidate) => candidate.textContent?.trim() === text,
      );
      if (!button) throw new Error(`Missing button: ${text}`);
      button.click();
    };

    click("minigames");
    click("play");
    expect(activeMinigame()).toBe("race");
    expect(getConfig.mode).toBe("words");
    expect(getConfig.words).toBe(200);

    for (let i = 0; i < 50; i++) await page.frame();
    expect(page.phase()).toBe("ready");
    expect(
      document.querySelector('[data-ui-element="animalRace"]'),
    ).not.toBeNull();
    expect(
      document
        .querySelector('[role="progressbar"]')
        ?.getAttribute("aria-valuenow"),
    ).toBe("0");

    const firstWord = page
      .word(0)
      .letters()
      .map((letter) => letter.char)
      .join("");
    await page.type(`${firstWord} `);
    expect(
      document
        .querySelector('[role="progressbar"]')
        ?.getAttribute("aria-valuenow"),
    ).toBe("1");

    setCurrentLiveStats({ wpm: 60 });
    await page.frame();
    expect(
      document
        .querySelector('[data-ui-element="animalRace"] [role="img"]')
        ?.getAttribute("aria-label"),
    ).toBe("Cheetah");

    stopRace();
    expect(activeMinigame()).toBeNull();
    expect(getConfig.mode).toBe(previous.mode);
    expect(getConfig.words).toBe(previous.words);
    for (let i = 0; i < 50; i++) await page.frame();
  });
});
