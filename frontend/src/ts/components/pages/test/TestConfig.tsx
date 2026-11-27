import { For, JSXElement, Show } from "solid-js";

import { setConfig } from "../../../config/setters";
import { getConfig } from "../../../config/store";
import { showModal } from "../../../states/modals";
import {
  isFocusMode,
  isTestFinished,
  isTestRestarting,
} from "../../../states/test";
import { restartTest } from "../../../test/test-logic";
import { cn } from "../../../utils/cn";
import { Button } from "../../common/Button";
import { activeMinigame } from "./minigames/state";

const times = [15, 30, 60, 120];

export function TestConfig(): JSXElement {
  const selected = (time: number): boolean =>
    getConfig.mode === "time" && getConfig.time === time;
  const custom = (): boolean =>
    getConfig.mode === "time" && !times.includes(getConfig.time);

  return (
    <Show when={activeMinigame() === null && !isTestFinished()}>
      <div
        role="group"
        aria-label="Duração do teste"
        data-ui-element="testConfig"
        inert={isFocusMode()}
        class={cn(
          "mb-4 flex max-w-full flex-wrap justify-center self-start justify-self-center rounded-(--roundness) bg-sub-alt px-1 text-sm transition-opacity",
          {
            "opacity-0": isFocusMode(),
          },
        )}
      >
        <For each={times}>
          {(time) => (
            <Button
              variant="text"
              text={String(time)}
              class="min-h-10 px-3"
              active={selected(time)}
              disabled={isTestRestarting()}
              dataset={{
                "aria-label": `${time} segundos`,
                "aria-pressed": String(selected(time)),
              }}
              onClick={() => {
                if (setConfig("time", time)) void restartTest();
              }}
            />
          )}
        </For>
        <Button
          variant="text"
          fa={{ icon: "fa-tools", fixedWidth: true }}
          balloon={{ text: "Tempo personalizado", position: "down" }}
          class="min-h-10 px-3"
          active={custom()}
          disabled={isTestRestarting()}
          dataset={{ "aria-pressed": String(custom()) }}
          onClick={() => showModal("TestDuration")}
        />
      </div>
    </Show>
  );
}
