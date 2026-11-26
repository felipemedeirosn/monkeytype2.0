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
  Balloon: (props: { children: ReactNode }) => <div>{props.children}</div>,
}));
vi.mock("../../../../../src/ts/components/common/anime", () => ({
  AnimeShow: () => null,
}));

import { ResultMainStats } from "../../../../../src/ts/components/pages/test/result/ResultMainStats";
import { CompletedResult } from "../../../../../src/ts/states/test";

const result = (consistency: number | undefined): CompletedResult =>
  ({ wpm: 72, acc: 96, consistency }) as unknown as CompletedResult;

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

  it("shows an unavailable fallback when consistency is undefined", () => {
    const { getByText } = render(() => (
      <ResultMainStats result={result(undefined)} eventLog={{} as never} />
    ));

    expect(getByText("unavailable")).toBeInTheDocument();
  });
});
