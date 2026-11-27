import "../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

const chartState = vi.hoisted(() => ({
  props: undefined as unknown,
  consistency: undefined as number | undefined,
}));

vi.mock("../../../../src/ts/collections/results", () => ({
  useResultStatsLiveQuery: () => () => [
    {
      dayTimestamp: 1_700_000_000_000,
      timeTyping: 60,
      completed: 1,
      restarted: 0,
      maxWpm: 40,
      avgWpm: 40,
      avgAcc: 95,
      avgConsistency: chartState.consistency,
    },
  ],
}));
vi.mock("../../../../src/ts/components/common/AsyncContent", () => ({
  default: (props: {
    collections: Record<string, () => unknown>;
    children: (data: Record<string, () => unknown>) => unknown;
  }) =>
    props.children(
      Object.fromEntries(
        Object.entries(props.collections).map(([key, value]) => [
          `${key}Data`,
          value,
        ]),
      ),
    ),
}));
vi.mock("../../../../src/ts/components/common/ChartJs", () => ({
  ChartJs: (props: unknown) => {
    chartState.props = props;
    return <div data-testid="daily-activity-chart" />;
  },
}));
vi.mock("../../../../src/ts/states/theme", () => ({
  getTheme: () => ({ main: "#fff", sub: "#aaa" }),
}));

import { DailyActivityChart } from "../../../../src/ts/components/pages/account/DailyActivityChart";
import { Formatting } from "../../../../src/ts/utils/format";
import { TypingSpeedUnitSettings } from "../../../../src/ts/utils/typing-speed-units";

describe("DailyActivityChart", () => {
  it.each([
    { label: "missing", consistency: undefined },
    { label: "NaN", consistency: Number.NaN },
    { label: "infinite", consistency: Number.POSITIVE_INFINITY },
  ])("shows unavailable for $label daily consistency", ({ consistency }) => {
    chartState.consistency = consistency;
    render(() => (
      <DailyActivityChart
        queryState={() => ({}) as never}
        beginAtZero={false}
        typingSpeedUnit={
          { fromWpm: (value: number) => value } as TypingSpeedUnitSettings
        }
        format={
          {
            typingSpeed: (value: number) => `${value}`,
            typingSpeedUnit: "wpm",
            accuracy: (value: number) => `${value}%`,
            percentage: (value: number) => `${value}%`,
          } as unknown as Formatting
        }
      />
    ));

    const chart = chartState.props as {
      options: {
        plugins: {
          tooltip: {
            callbacks: { beforeLabel: (item: { dataIndex: number }) => string };
          };
        };
      };
    };
    expect(
      chart.options.plugins.tooltip.callbacks.beforeLabel({ dataIndex: 0 }),
    ).toContain("Average Consistency: unavailable");
  });
});
