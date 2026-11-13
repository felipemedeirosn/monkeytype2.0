import { For, Show, createEffect, createSignal } from "solid-js";

import { getConfig } from "../../../../config/store";
import {
  currentLiveStats,
  getActiveWordIndex,
  isFocusMode,
  isTestFinished,
  isTestRestarting,
} from "../../../../states/test";
import { cn } from "../../../../utils/cn";
import { Button } from "../../../common/Button";
import { Fa } from "../../../common/Fa";
import {
  getRaceAnimal,
  getRaceProgress,
  raceAnimals,
  RACE_WORDS,
} from "./race";
import {
  activeMinigame,
  forgetRaceForExternalSetting,
  startRace,
  stopRace,
} from "./state";

export function Minigames() {
  const [isMenuOpen, setMenuOpen] = createSignal(false);
  const completedWords = () => Math.min(getActiveWordIndex(), RACE_WORDS);
  const wpm = () => currentLiveStats.wpm ?? 0;
  const animal = () => getRaceAnimal(wpm());

  createEffect(() => {
    if (
      activeMinigame() === "race" &&
      (getConfig.mode !== "words" || getConfig.words !== RACE_WORDS)
    ) {
      forgetRaceForExternalSetting();
    }
  });

  return (
    <section
      class={cn(
        "mx-auto mb-6 w-full max-w-3xl text-sm",
        isTestFinished() && "pointer-events-none opacity-0",
      )}
      data-ui-element="minigames"
    >
      <div
        class={cn(
          "flex flex-wrap items-center justify-center gap-2",
          isFocusMode() && "pointer-events-none opacity-0",
        )}
      >
        <Button
          variant="text"
          text="minigames"
          fa={{ icon: "fa-gamepad" }}
          active={activeMinigame() !== null}
          onClick={() => setMenuOpen(!isMenuOpen())}
        />
        <Show when={activeMinigame() === "race"}>
          <Button
            variant="text"
            text="normal test"
            onClick={stopRace}
            disabled={isTestRestarting()}
          />
        </Show>
      </div>

      <Show when={isMenuOpen()}>
        <div class="mx-auto mt-2 flex w-fit max-w-full flex-wrap items-center justify-center gap-3 rounded-(--roundness) bg-sub-alt px-4 py-2">
          <span aria-hidden="true">🐌</span>
          <div>
            <div class="text-text">Animal race</div>
            <div class="text-sub">
              Type 200 words. Evolve as your WPM rises.
            </div>
          </div>
          <Button
            text={activeMinigame() === "race" ? "selected" : "play"}
            active={activeMinigame() === "race"}
            disabled={isTestRestarting() || isTestFinished()}
            onClick={() => {
              startRace();
              setMenuOpen(false);
            }}
          />
        </div>
      </Show>

      <Show when={isMenuOpen()}>
        <div class="mx-auto mt-2 flex w-fit max-w-full flex-wrap items-center justify-center gap-3 rounded-(--roundness) bg-sub-alt px-4 py-2">
          <span aria-hidden="true">
            <Fa icon="fa-crosshairs" />
          </span>
          <div>
            <div class="text-text">Typing Survival</div>
            <div class="text-sub">
              Defend the core by typing enemy words. Upgrade weapons and
              survive.
            </div>
          </div>
          <Button text="play" to="/survival" />
        </div>
      </Show>

      <Show when={activeMinigame() === "race"}>
        <div
          class="mt-3 rounded-(--roundness) bg-sub-alt p-4"
          data-ui-element="animalRace"
        >
          <div class="mb-3 flex items-center justify-between gap-2 text-sub">
            <span>
              Animal race · {completedWords()}/{RACE_WORDS} words
            </span>
            <span>
              {animal().name} · {wpm()} WPM
            </span>
          </div>
          <div
            class="relative h-12 rounded-(--roundness) bg-bg"
            role="progressbar"
            aria-label="Race progress"
            aria-valuenow={completedWords()}
            aria-valuemin={0}
            aria-valuemax={RACE_WORDS}
          >
            <div
              class="absolute inset-y-0 left-0 rounded-(--roundness) bg-main opacity-25 transition-[width] duration-500"
              style={{ width: `${getRaceProgress(completedWords())}%` }}
            ></div>
            <span
              class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-3xl transition-[left] duration-500 ease-linear"
              style={{
                left: `clamp(1.25rem, ${getRaceProgress(completedWords())}%, calc(100% - 1.25rem))`,
              }}
              aria-label={animal().name}
              role="img"
            >
              {animal().emoji}
            </span>
            <span
              class="absolute top-1/2 right-2 -translate-y-1/2 text-main"
              aria-hidden="true"
            >
              ⚑
            </span>
          </div>
          <div class="mt-3 flex flex-wrap justify-between gap-x-3 text-sub">
            <For each={raceAnimals}>
              {(tier) => (
                <span class={wpm() >= tier.minWpm ? "text-main" : ""}>
                  {tier.emoji} {tier.name} {tier.minWpm}+ WPM
                </span>
              )}
            </For>
          </div>
          <a
            class="mt-2 block text-xs text-sub underline"
            href="https://www.ratatype.com/typing-tips/3004-what-typing-speed-is-considered-good-real-data-from-506000-tests/"
            target="_blank"
            rel="noopener noreferrer"
          >
            About typing speed data
          </a>
        </div>
      </Show>
    </section>
  );
}
