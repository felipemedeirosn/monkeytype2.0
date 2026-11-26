import { createMemo, JSXElement, Show } from "solid-js";

import { getConfig } from "../../../../config/store";
import { getFormatting } from "../../../../states/core";
import { CompletedResult } from "../../../../states/test";
import {
  getMissedWords,
  getWordIndexesForSecond,
} from "../../../../test/events/stats";
import { EventLog } from "../../../../test/events/types";
import {
  buildWordsHistory,
  isWordsHistoryOpen,
  toggleResultWords,
} from "../../../../test/words-history";
import { get as getTypingSpeedUnit } from "../../../../utils/typing-speed-units";
import { Button } from "../../../common/Button";

type Props = {
  result: CompletedResult;
  eventLog: EventLog;
};

type IntervalInsight = {
  second: number;
  value: number;
  words: string[];
};

type Analysis = {
  lowestPace: IntervalInsight | undefined;
  paceVaries: boolean;
  hasEnoughPaceData: boolean;
  highestErrors: IntervalInsight[];
  errorCount: number;
  repeatedErrorWords: [string, number][];
};

export function ResultImprovementInsights(props: Props): JSXElement {
  const analysis = createMemo(() =>
    buildAnalysis(props.result, props.eventLog),
  );

  const formatPace = (wpm: number): string => {
    const unit = getTypingSpeedUnit(getConfig.typingSpeedUnit);
    return getFormatting().typingSpeed(unit.fromWpm(wpm));
  };

  return (
    <section class="mb-4 border-l-2 border-sub pl-4 md:col-span-2">
      <div class="mb-2 text-sub">Practice insights</div>
      <Show
        when={analysis()}
        fallback={
          <p class="text-sub">
            Not enough data in this test to identify a reliable pattern.
          </p>
        }
      >
        {(data) => (
          <div class="grid gap-2 text-sm text-sub">
            <Show when={data().paceVaries ? data().lowestPace : undefined}>
              {(lowestPace) => (
                <p>
                  Lowest nonzero pace: {formatPace(lowestPace().value)}
                  {" at second "}
                  {lowestPace().second + 1}
                  <Words words={lowestPace().words} />
                </p>
              )}
            </Show>
            <Show
              when={!data().hasEnoughPaceData}
              fallback={
                <Show when={!data().paceVaries}>
                  <p>
                    No clear pace variation stood out in the available
                    intervals.
                  </p>
                </Show>
              }
            >
              <p>Not enough pace data to compare intervals.</p>
            </Show>
            <Show
              when={data().highestErrors.length > 0}
              fallback={
                <p>
                  No insertion errors were recorded in the available intervals.
                </p>
              }
            >
              <p>
                Highest error count: {data().errorCount} at{" "}
                {data()
                  .highestErrors.slice(0, 3)
                  .map((interval) => `second ${interval.second + 1}`)
                  .join(", ")}
                {data().highestErrors.length > 3
                  ? ` and ${data().highestErrors.length - 3} more intervals`
                  : ""}
                <Words
                  label="Words in the first listed interval"
                  words={data().highestErrors[0]?.words ?? []}
                />
              </p>
            </Show>
            <Show when={data().repeatedErrorWords.length > 0}>
              <p>
                Words with the most incorrect entries:{" "}
                {data()
                  .repeatedErrorWords.map(
                    ([word, count]) => `${word} (${count})`,
                  )
                  .join(", ")}
              </p>
            </Show>
          </div>
        )}
      </Show>
      <Show when={!isWordsHistoryOpen()}>
        <Button
          variant="text"
          class="mt-2 px-0 text-sm text-sub"
          text="Review input history"
          onClick={() => toggleResultWords()}
        />
      </Show>
    </section>
  );
}

function Words(props: { words: string[]; label?: string }): JSXElement {
  return (
    <Show when={props.words.length > 0}>
      {` — ${props.label ?? "Words in this interval"}: `}
      {props.words.join(", ")}
    </Show>
  );
}

function buildAnalysis(
  result: CompletedResult,
  eventLog: EventLog,
): Analysis | undefined {
  const chartData = result.chartData;
  if (chartData === "toolong") return undefined;

  const { wpm, err } = chartData;
  if (
    wpm.length < 3 ||
    wpm.length !== err.length ||
    !wpm.every((value) => Number.isFinite(value) && value >= 0) ||
    !err.every((value) => Number.isFinite(value) && value >= 0)
  ) {
    return undefined;
  }

  const wordsHistory = buildWordsHistory(eventLog);
  const wordsAtSecond = (second: number): string[] =>
    getWordIndexesForSecond(eventLog, second)
      .map((index) => wordsHistory[index]?.input.replace(/_/g, " ").trim())
      .filter((word): word is string => word !== undefined && word.length > 0)
      .filter((word, index, words) => words.indexOf(word) === index)
      .slice(0, 3);

  const paceSamples = wpm
    .map((value, second) => ({ value, second }))
    .filter((sample) => sample.value > 0);
  let lowestPace: IntervalInsight | undefined;
  const paceVaries =
    new Set(paceSamples.map((sample) => sample.value)).size > 1;
  if (paceSamples.length >= 3) {
    const lowestSample = paceSamples.reduce((lowest, sample) =>
      sample.value < lowest.value ? sample : lowest,
    );
    lowestPace = {
      second: lowestSample.second,
      value: lowestSample.value,
      words: wordsAtSecond(lowestSample.second),
    };
  }

  const errorCount = err.reduce(
    (highest, value) => Math.max(highest, value),
    0,
  );
  const highestErrorSeconds =
    errorCount > 0
      ? err
          .map((value, second) => ({ value, second }))
          .filter((sample) => sample.value === errorCount)
      : [];

  const highestErrors = highestErrorSeconds.map(({ second, value }) => ({
    second,
    value,
    words: wordsAtSecond(second),
  }));
  const repeatedErrorWords = Object.entries(getMissedWords(eventLog))
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return {
    lowestPace,
    paceVaries,
    hasEnoughPaceData: paceSamples.length >= 3,
    highestErrors,
    errorCount,
    repeatedErrorWords,
  };
}
