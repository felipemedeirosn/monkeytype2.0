import "../../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
vi.mock("../../../../../src/ts/test/events/stats", () => ({
  getWordIndexesForSecond: (_eventLog: unknown, second: number) =>
    second === 0 ? [0] : [1],
  getMissedWords: () => ({ typo: 3 }),
}));
vi.mock("../../../../../src/ts/test/words-history", () => ({
  buildWordsHistory: () => [{ input: "typo" }, { input: "other" }],
}));

import { ResultImprovementInsights } from "../../../../../src/ts/components/pages/test/result/ResultImprovementInsights";
import { CompletedResult } from "../../../../../src/ts/states/test";

const result = (wpm: number[], err: number[]): CompletedResult =>
  ({ chartData: { wpm, err } }) as unknown as CompletedResult;

describe("ResultImprovementInsights", () => {
  it("shows one pace card and one errors card with values and associated words", () => {
    const { getAllByRole, getByRole } = render(() => (
      <ResultImprovementInsights
        result={result([0, 40, 20, 60], [0, 1, 3, 0])}
        eventLog={{} as never}
      />
    ));

    expect(
      getAllByRole("heading", { level: 3 }).map(
        (heading) => heading.textContent,
      ),
    ).toEqual(["Pace", "Errors"]);

    const pace = getByRole("region", { name: "Pace" });
    expect(pace).toHaveTextContent("20 wpm · second 3");
    expect(pace).toHaveTextContent("other");

    const errors = getByRole("region", { name: "Errors" });
    expect(errors).toHaveTextContent("3 errors · second 3");
    expect(errors).toHaveTextContent("other, typo");
    expect(errors.querySelectorAll("h3")).toHaveLength(1);
  });

  it("associates insufficient-data messages with pace and errors", () => {
    const { getByRole } = render(() => (
      <ResultImprovementInsights
        result={result([10, 20], [0, 1])}
        eventLog={{} as never}
      />
    ));

    const pace = getByRole("region", { name: "Pace" });
    const errors = getByRole("region", { name: "Errors" });
    expect(pace).toHaveTextContent(
      "Not enough pace data to compare intervals.",
    );
    expect(errors).toHaveTextContent(
      "Not enough error data to compare intervals.",
    );
    expect(pace).not.toHaveTextContent("0 wpm");
    expect(errors).not.toHaveTextContent("0 errors");
  });

  it("reports no errors when the available intervals contain none", () => {
    const { getByRole } = render(() => (
      <ResultImprovementInsights
        result={result([10, 20, 30], [0, 0, 0])}
        eventLog={{} as never}
      />
    ));

    expect(getByRole("region", { name: "Errors" })).toHaveTextContent(
      "No errors recorded in the available intervals.",
    );
  });
});
