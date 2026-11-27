import { createMemo, JSXElement, Show } from "solid-js";

import { getConfig } from "../../../../config/store";
import { getFormatting } from "../../../../states/core";
import { CompletedResult } from "../../../../states/test";
import {
  getMissedWords,
  getWordIndexesForSecond,
} from "../../../../test/events/stats";
import { EventLog } from "../../../../test/events/types";
import { buildWordsHistory } from "../../../../test/words-history";
import { get as getTypingSpeedUnit } from "../../../../utils/typing-speed-units";

type Props = {
  result: CompletedResult;
  eventLog: EventLog;
};

type IntervalInsight = {
  second: number;
  value: number;
  words: string[];
};

type InsightCardData = {
  headline: string | undefined;
  status: string | undefined;
  words: string[];
};

type Analysis = {
  pace: InsightCardData;
  errors: InsightCardData;
};

export function ResultImprovementInsights(props: Props): JSXElement {
  const analysis = createMemo(() =>
    buildAnalysis(props.result, props.eventLog),
  );

  return (
    <section
      aria-labelledby="practice-insights-title"
      class="mb-4 md:col-span-2"
    >
      <h2 id="practice-insights-title" class="mb-3 text-base text-sub">
        Practice insights
      </h2>
      <div class="grid gap-3 sm:grid-cols-2">
        <InsightCard
          headingId="practice-insight-pace"
          title="Pace"
          headline={analysis().pace.headline}
          status={analysis().pace.status}
          words={analysis().pace.words}
        />
        <InsightCard
          headingId="practice-insight-errors"
          title="Errors"
          headline={analysis().errors.headline}
          status={analysis().errors.status}
          words={analysis().errors.words}
        />
      </div>
    </section>
  );
}

function formatPace(wpm: number): string {
  const unit = getTypingSpeedUnit(getConfig.typingSpeedUnit);
  return getFormatting().typingSpeed(unit.fromWpm(wpm));
}

function InsightCard(props: {
  headingId: string;
  title: "Pace" | "Errors";
  headline: string | undefined;
  status: string | undefined;
  words: string[];
}): JSXElement {
  return (
    <section
      aria-labelledby={props.headingId}
      class="grid content-start gap-2 rounded border border-sub/30 bg-sub-alt/20 p-3 sm:p-4"
    >
      <h3 id={props.headingId} class="text-sm text-sub">
        {props.title}
      </h3>
      <Show
        when={props.headline}
        fallback={
          <p role="status" class="text-sub">
            {props.status}
          </p>
        }
      >
        {(headline) => <p class="text-main">{headline()}</p>}
      </Show>
      <Show when={props.words.length > 0}>
        <p class="text-sm text-sub">{props.words.join(", ")}</p>
      </Show>
    </section>
  );
}

function buildAnalysis(result: CompletedResult, eventLog: EventLog): Analysis {
  const chartData = result.chartData;
  const wpm = chartData === "toolong" ? [] : chartData.wpm;
  const err = chartData === "toolong" ? [] : chartData.err;
  const validPaceData =
    wpm.length >= 3 &&
    wpm.every((value) => Number.isFinite(value) && value >= 0);
  const validErrorData =
    err.length >= 3 &&
    err.every((value) => Number.isFinite(value) && value >= 0);

  const wordsHistory = buildWordsHistory(eventLog);
  const wordsAtSecond = (second: number): string[] =>
    getWordIndexesForSecond(eventLog, second)
      .map((index) => wordsHistory[index]?.input.replace(/_/g, " ").trim())
      .filter((word): word is string => word !== undefined && word.length > 0)
      .filter((word, index, words) => words.indexOf(word) === index)
      .slice(0, 3);

  const paceSamples = (validPaceData ? wpm : [])
    .map((value, second) => ({ value, second }))
    .filter((sample) => sample.value > 0);
  const paceVaries =
    new Set(paceSamples.map((sample) => sample.value)).size > 1;
  const lowestSample =
    paceSamples.length >= 3
      ? paceSamples.reduce((lowest, sample) =>
          sample.value < lowest.value ? sample : lowest,
        )
      : undefined;

  const errorCount = (validErrorData ? err : []).reduce(
    (highest, value) => Math.max(highest, value),
    0,
  );
  const highestErrors: IntervalInsight[] =
    validErrorData && errorCount > 0
      ? err
          .map((value, second) => ({ value, second }))
          .filter((sample) => sample.value === errorCount)
          .map(({ second, value }) => ({
            second,
            value,
            words: wordsAtSecond(second),
          }))
      : [];
  const repeatedErrorWords = Object.entries(getMissedWords(eventLog))
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  let pace: InsightCardData;
  if (!validPaceData || lowestSample === undefined) {
    pace = {
      headline: undefined,
      status: "Not enough pace data to compare intervals.",
      words: [],
    };
  } else if (!paceVaries) {
    pace = {
      headline: undefined,
      status: "No clear pace variation stood out in the available intervals.",
      words: [],
    };
  } else {
    const unit = getConfig.typingSpeedUnit;
    pace = {
      headline: `${formatPace(lowestSample.value)} ${unit} · second ${lowestSample.second + 1}`,
      status: undefined,
      words: wordsAtSecond(lowestSample.second),
    };
  }

  let errors: InsightCardData;
  if (!validErrorData) {
    errors = {
      headline: undefined,
      status: "Not enough error data to compare intervals.",
      words: repeatedErrorWords.map(([word]) => word),
    };
  } else if (highestErrors.length === 0) {
    errors = {
      headline: undefined,
      status: "No errors recorded in the available intervals.",
      words: [],
    };
  } else {
    const intervals = highestErrors.map((interval) => interval.second + 1);
    const intervalLabel =
      intervals.length === 1
        ? `second ${intervals[0]}`
        : `seconds ${intervals.slice(0, 3).join(", ")}${intervals.length > 3 ? ` + ${intervals.length - 3} more` : ""}`;
    const associatedWords = [
      ...highestErrors.flatMap((interval) => interval.words),
      ...repeatedErrorWords.map(([word]) => word),
    ].filter((word, index, words) => words.indexOf(word) === index);

    errors = {
      headline: `${errorCount} ${errorCount === 1 ? "error" : "errors"} · ${intervalLabel}`,
      status: undefined,
      words: associatedWords.slice(0, 3),
    };
  }

  return { pace, errors };
}
