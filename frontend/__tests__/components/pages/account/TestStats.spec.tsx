import "../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

import type { ResultStats } from "../../../../src/ts/collections/results";

const statsMocks = vi.hoisted(() => ({
  all: undefined as unknown,
  lastTen: undefined as unknown,
}));

vi.mock("../../../../src/ts/collections/results", () => ({
  useResultStatsLiveQuery:
    (_queryState: unknown, options?: { lastTen?: true }) => () => [
      options?.lastTen ? statsMocks.lastTen : statsMocks.all,
    ],
}));
vi.mock("../../../../src/ts/states/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../../src/ts/states/core")>()),
  getFormatting: () => ({
    typingSpeed: (value: number) => `${value}`,
    typingSpeedUnit: "wpm",
    percentage: (value: number) => `${value}%`,
  }),
}));
vi.mock("../../../../src/ts/components/common/AsyncContent", () => ({
  default: (props: { children: () => unknown }) => props.children(),
}));
vi.mock("../../../../src/ts/components/common/Fa", () => ({ Fa: () => null }));

import { TestStats } from "../../../../src/ts/components/pages/account/TestStats";

function makeStats(consistency: number | undefined): ResultStats {
  return {
    words: 100,
    restarted: 2,
    completed: 10,
    maxWpm: 70,
    avgWpm: 50,
    maxRaw: 80,
    avgRaw: 60,
    maxAcc: 100,
    avgAcc: 95,
    maxConsistency: consistency,
    avgConsistency: consistency,
    timeTyping: 150,
  };
}

describe("TestStats", () => {
  it("marks consistency unavailable when legacy results have no values", () => {
    statsMocks.all = makeStats(undefined);
    statsMocks.lastTen = makeStats(undefined);
    const { getAllByText } = render(() => (
      <TestStats queryState={() => ({}) as never} />
    ));

    expect(getAllByText("unavailable")).toHaveLength(3);
  });

  it("preserves a real zero consistency value", () => {
    statsMocks.all = makeStats(0);
    statsMocks.lastTen = makeStats(0);
    const { getAllByText } = render(() => (
      <TestStats queryState={() => ({}) as never} />
    ));

    expect(getAllByText("0%")).toHaveLength(3);
  });
});
