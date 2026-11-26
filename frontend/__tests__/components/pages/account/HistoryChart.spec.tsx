import "../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

const chartState = vi.hoisted(() => ({ chart: undefined as unknown }));

vi.mock("../../../../src/ts/components/common/ChartJs", () => ({
  ChartJs: (props: {
    name: string;
    data: { datasets: { data: unknown[] }[] };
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
});
