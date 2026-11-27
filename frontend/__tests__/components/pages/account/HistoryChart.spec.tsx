import "../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

const chartState = vi.hoisted(() => ({ chart: undefined as unknown }));

vi.mock("../../../../src/ts/components/common/ChartJs", () => ({
  ChartJs: (props: {
    name: string;
    data: { datasets: { data: (number | null)[] }[] };
    options: {
      plugins: {
        tooltip: {
          callbacks: {
            beforeLabel: (item: {
              dataIndex: number;
              datasetIndex: number;
            }) => string;
          };
        };
      };
    };
  }) => {
    chartState.chart = props;
    return (
      <div data-testid="history-chart">
        {props.data.datasets.map((dataset) => dataset.data.length).join(",")}
      </div>
    );
  },
}));
vi.mock("../../../../src/ts/components/common/Button", () => ({
  Button: () => <button />,
}));
vi.mock("../../../../src/ts/config/setters", () => ({ setConfig: vi.fn() }));
vi.mock("../../../../src/ts/states/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../../src/ts/states/core")>()),
  getFormatting: () => ({
    typingSpeed: (value: number) => `${value}`,
    typingSpeedUnit: "wpm",
  }),
}));
vi.mock("../../../../src/ts/states/theme", () => ({
  getTheme: () => ({ main: "#fff", bg: "#000", sub: "#aaa", text: "#eee" }),
}));

import { HistoryChart } from "../../../../src/ts/components/pages/account/HistoryChart";
import { SnapshotResult } from "../../../../src/ts/constants/default-snapshot";
import { Formatting } from "../../../../src/ts/utils/format";
import { TypingSpeedUnitSettings } from "../../../../src/ts/utils/typing-speed-units";

describe("HistoryChart", () => {
  it("shows the single result without trend or moving average data", () => {
    const result = {
      _id: "one",
      wpm: 50,
      rawWpm: 55,
      acc: 96,
      consistency: 80,
      timestamp: Date.now(),
      mode: "time",
      mode2: "15",
      timeTyping: 15,
    } as unknown as SnapshotResult<"time">;
    const format = {
      accuracy: (value: number) => `${value}%`,
      typingSpeed: (value: number) => `${value}`,
      typingSpeedUnit: "wpm",
    } as unknown as Formatting;
    const unit = {
      fromWpm: (value: number) => value,
      historyStepSize: 10,
      fullUnitString: "Words per Minute",
    } as TypingSpeedUnitSettings;

    const { getByTestId, queryByText } = render(() => (
      <HistoryChart
        results={[result]}
        beginAtZero={false}
        typingSpeedUnit={unit}
        format={format}
      />
    ));

    expect(getByTestId("history-chart")).toHaveTextContent("1,1,1,0,0,0,0,1");
    expect(queryByText(/Speed change per hour spent typing/)).toBeNull();
    expect(chartState.chart).toBeDefined();
  });

  it("plots speed, accuracy, and consistency with missing legacy values left absent", () => {
    const results = [
      { wpm: 20, acc: 95, consistency: 0 },
      { wpm: 30, acc: 90, consistency: undefined },
      { wpm: 35, acc: 99, consistency: Number.NaN },
      { wpm: 25, acc: 92, consistency: 82 },
    ].map(
      (item, index) =>
        ({
          ...item,
          _id: `result-${index}`,
          rawWpm: item.wpm,
          timestamp: Date.now() - index * 1000,
          mode: "time",
          mode2: "15",
          timeTyping: 15,
        }) as unknown as SnapshotResult<"time">,
    );
    const format = {
      accuracy: (value: number) => `${value}%`,
      typingSpeed: (value: number) => `${value}`,
      typingSpeedUnit: "cpm",
    } as unknown as Formatting;
    const unit = {
      fromWpm: (value: number) => value * 5,
      historyStepSize: 50,
      fullUnitString: "Characters per Minute",
    } as TypingSpeedUnitSettings;

    render(() => (
      <HistoryChart
        results={results}
        beginAtZero={false}
        typingSpeedUnit={unit}
        format={format}
      />
    ));

    const chart = chartState.chart as {
      data: { datasets: { data: (number | null)[] }[] };
      options: {
        plugins: {
          tooltip: {
            callbacks: {
              beforeLabel: (item: {
                dataIndex: number;
                datasetIndex: number;
              }) => string;
            };
          };
        };
      };
    };
    expect(chart.data.datasets[0]?.data).toEqual([100, 150, 175, 125]);
    expect(chart.data.datasets[2]?.data).toEqual([95, 90, 99, 92]);
    expect(chart.data.datasets[7]?.data).toEqual([0, null, null, 82]);
    expect(
      chart.options.plugins.tooltip.callbacks.beforeLabel({
        dataIndex: 1,
        datasetIndex: 7,
      }),
    ).toBe("consistency: unavailable");
    expect(
      chart.options.plugins.tooltip.callbacks.beforeLabel({
        dataIndex: 0,
        datasetIndex: 7,
      }),
    ).toBe("consistency: 0%");
  });
});
