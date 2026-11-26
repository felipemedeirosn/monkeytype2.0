import "../../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const historyMocks = vi.hoisted(() => ({ toggle: vi.fn() }));
vi.mock("../../../../../src/ts/test/events/stats", () => ({
  getWordIndexesForSecond: (_eventLog: unknown, second: number) =>
    second === 0 ? [0] : [1],
  getMissedWords: () => ({ typo: 3 }),
}));
vi.mock("../../../../../src/ts/test/words-history", () => ({
  buildWordsHistory: () => [{ input: "typo" }, { input: "other" }],
  isWordsHistoryOpen: () => false,
  toggleResultWords: historyMocks.toggle,
}));

import { ResultImprovementInsights } from "../../../../../src/ts/components/pages/test/result/ResultImprovementInsights";
import { CompletedResult } from "../../../../../src/ts/states/test";

const result = (wpm: number[], err: number[]): CompletedResult =>
  ({ chartData: { wpm, err } }) as unknown as CompletedResult;

describe("ResultImprovementInsights", () => {
  afterEach(() => historyMocks.toggle.mockClear());

  it("reports the slowest nonzero interval, highest errors, and most missed words", () => {
    const { container } = render(() => (
      <ResultImprovementInsights
        result={result([0, 40, 20, 60], [0, 1, 3, 0])}
        eventLog={{} as never}
      />
    ));

    expect(container).toHaveTextContent("Lowest nonzero pace: 20 at second 3");
    expect(container).toHaveTextContent("Highest error count: 3 at second 3");
    expect(container).toHaveTextContent(
      "Words with the most incorrect entries: typo (3)",
    );
    expect(container).toHaveTextContent(
      "Words in the first listed interval: other",
    );
  });

  it("opens the input history when requested", async () => {
    const user = userEvent.setup();
    const { getByRole } = render(() => (
      <ResultImprovementInsights
        result={result([10, 20, 30], [0, 0, 0])}
        eventLog={{} as never}
      />
    ));

    await user.click(getByRole("button", { name: "Review input history" }));
    expect(historyMocks.toggle).toHaveBeenCalledOnce();
  });

  it("explains when there is not enough test data", () => {
    const { getByText } = render(() => (
      <ResultImprovementInsights
        result={result([10, 20], [0, 1])}
        eventLog={{} as never}
      />
    ));

    expect(
      getByText("Not enough data in this test to identify a reliable pattern."),
    ).toBeInTheDocument();
  });
});
