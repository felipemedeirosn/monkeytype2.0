import { Show } from "solid-js";

import { getActiveWordIndex } from "../../../../states/test";
import { Button } from "../../../common/Button";
import { getRaceAnimal, RACE_WORDS } from "./race";
import { activeMinigame, stopRace } from "./state";

export function RaceResult(props: { wpm: number }) {
  const reachedFinish = () => getActiveWordIndex() >= RACE_WORDS - 1;

  return (
    <Show when={activeMinigame() === "race"}>
      <div
        class="mb-4 rounded-(--roundness) bg-sub-alt p-4 text-center"
        data-ui-element="animalRaceResult"
      >
        <div
          class="text-3xl"
          role="img"
          aria-label={getRaceAnimal(props.wpm).name}
        >
          {getRaceAnimal(props.wpm).emoji} ⚑
        </div>
        <div class="mt-2 text-main">
          {reachedFinish() ? "Finish line" : "Race ended early"} · {RACE_WORDS}{" "}
          word course
        </div>
        <div class="text-sub">
          {getRaceAnimal(props.wpm).name} · {Math.round(props.wpm)} WPM
        </div>
        <Button variant="text" text="normal test" onClick={stopRace} />
      </div>
    </Show>
  );
}
