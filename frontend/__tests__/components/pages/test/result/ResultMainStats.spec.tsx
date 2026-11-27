import "../../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { JSXElement as ReactNode } from "solid-js";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../../../src/ts/states/core", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../../../../src/ts/states/core")
  >()),
  getFormatting: () => ({
    typingSpeed: (value: number) => value.toFixed(2),
    percentage: (value: number) => `${value}%`,
    accuracy: (value: number) => `${value}%`,
  }),
}));
vi.mock("../../../../../src/ts/test/events/stats", () => ({
  getAccuracy: () => ({ correct: 10, incorrect: 1 }),
}));
vi.mock("../../../../../src/ts/components/common/Balloon", () => ({
  Balloon: (props: {
    children: ReactNode;
    text?: string;
    "data-ui-element"?: string;
    class?: string;
  }) => (
    <div
      aria-label={props.text}
      class={props.class}
      data-ui-element={props["data-ui-element"]}
    >
      {props.children}
    </div>
  ),
}));
vi.mock("../../../../../src/ts/components/common/anime", () => ({
  AnimeShow: () => null,
}));

import { ResultMainStats } from "../../../../../src/ts/components/pages/test/result/ResultMainStats";
import { CompletedResult } from "../../../../../src/ts/states/test";

const result = (
  consistency: unknown,
  keyConsistency: unknown = 75,
): CompletedResult =>
  ({
    wpm: 72,
    acc: 96,
    consistency,
    keyConsistency,
  }) as unknown as CompletedResult;

describe("ResultMainStats", () => {
  it("shows speed, accuracy, and consistency with units", () => {
    const { getByText } = render(() => (
      <ResultMainStats result={result(84)} eventLog={{} as never} />
    ));

    expect(getByText("wpm")).toBeInTheDocument();
    expect(getByText("72.00")).toBeInTheDocument();
    expect(getByText("acc")).toBeInTheDocument();
    expect(getByText("96%")).toBeInTheDocument();
    expect(getByText("consistency")).toBeInTheDocument();
    expect(getByText("84%")).toBeInTheDocument();
  });

  it.each([undefined, null, Number.NaN, Number.POSITIVE_INFINITY])(
    "keeps the consistency label and reports unavailable for %s",
    (consistency) => {
      const { getByText } = render(() => (
        <ResultMainStats result={result(consistency)} eventLog={{} as never} />
      ));

      const label = getByText("consistency");
      expect(label.parentElement?.parentElement).toHaveTextContent(
        "unavailable",
      );
      expect(getByText("unavailable")).toBeInTheDocument();
    },
  );

  it("explains overall and per-key consistency in the tooltip", () => {
    const { getByLabelText } = render(() => (
      <ResultMainStats result={result(84, 75)} eventLog={{} as never} />
    ));

    expect(getByLabelText(/Overall consistency/)).toHaveAttribute(
      "aria-label",
      "Overall consistency\nKey consistency: 75%",
    );
  });
});
