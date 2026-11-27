import "../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  results: [] as unknown[],
  setSelection: undefined as ((selection: string) => void) | undefined,
}));

vi.mock("../../../../src/ts/collections/results", () => ({
  createResultsQueryState: (filters: { selection: string }) => ({
    selection: filters.selection,
  }),
  getResultsQueryOnce: vi.fn(),
  useResultsLiveQuery: () =>
    Object.assign(() => mocks.results, { isLoading: false, isError: false }),
}));
vi.mock("../../../../src/ts/states/core", () => ({
  isAuthenticated: () => true,
}));
vi.mock("../../../../src/ts/states/result-filters", async () => {
  const { createStore } = await import("solid-js/store");
  const [filters, setFilters] = createStore({ selection: "all" });
  mocks.setSelection = (selection) => setFilters("selection", selection);
  return { filters, setFilters };
});
vi.mock("../../../../src/ts/components/common/Advertisement", () => ({
  Advertisement: () => null,
}));
vi.mock("../../../../src/ts/components/common/Button", () => ({
  Button: (props: { text: string }) => <button>{props.text}</button>,
}));
vi.mock("../../../../src/ts/components/pages/account/VerifyNotice", () => ({
  VerifyNotice: () => null,
}));
vi.mock("../../../../src/ts/components/pages/account/MyProfile", () => ({
  MyProfile: () => null,
}));
vi.mock("../../../../src/ts/components/pages/account/Filters", () => ({
  Filters: (props: {
    onChangeFilters: (key: string, value: string) => void;
  }) => (
    <button onClick={() => props.onChangeFilters("selection", "last month")}>
      choose last month
    </button>
  ),
}));
vi.mock("../../../../src/ts/components/pages/account/Charts", () => ({
  Charts: (props: { queryState: () => { selection: string } }) => (
    <div data-testid="charts">{props.queryState().selection}</div>
  ),
}));
vi.mock("../../../../src/ts/components/pages/account/TestStats", () => ({
  TestStats: (props: { queryState: () => { selection: string } }) => (
    <div data-testid="stats">{props.queryState().selection}</div>
  ),
}));
vi.mock("../../../../src/ts/components/pages/account/Table", () => ({
  Table: (props: { data: unknown[] }) => (
    <div data-testid="table">{props.data.length} rows</div>
  ),
}));
vi.mock("../../../../src/ts/components/common/AsyncContent", () => ({
  default: (props: {
    collections: { resultsQuery: () => unknown[] };
    children: (data: { resultsQueryData: () => unknown[] }) => unknown;
  }) => props.children({ resultsQueryData: props.collections.resultsQuery }),
}));

import { AccountPage } from "../../../../src/ts/components/pages/account/AccountPage";

describe("AccountPage", () => {
  beforeEach(() => {
    mocks.results = [];
    mocks.setSelection?.("all");
  });

  it("shows one shared empty state and hides chart, summary, and table at zero results", () => {
    const { getByText, queryByTestId } = render(() => <AccountPage />);

    expect(getByText("No data found. Check your filters.")).toBeInTheDocument();
    expect(queryByTestId("charts")).toBeNull();
    expect(queryByTestId("stats")).toBeNull();
    expect(queryByTestId("table")).toBeNull();
  });

  it("keeps the chart, summary, and list available with one result", () => {
    mocks.results = [{ _id: "only-result" }];
    const { getByTestId } = render(() => <AccountPage />);

    expect(getByTestId("charts")).toHaveTextContent("all");
    expect(getByTestId("stats")).toHaveTextContent("all");
    expect(getByTestId("table")).toHaveTextContent("1 rows");
  });

  it("passes the same active selection to chart and summary when filters change", async () => {
    mocks.results = [{ _id: "selected-result" }];
    const user = userEvent.setup();
    const { getByRole, getByTestId } = render(() => <AccountPage />);

    expect(getByTestId("charts")).toHaveTextContent("all");
    expect(getByTestId("stats")).toHaveTextContent("all");

    await user.click(getByRole("button", { name: "choose last month" }));

    expect(getByTestId("charts")).toHaveTextContent("last month");
    expect(getByTestId("stats")).toHaveTextContent("last month");
  });
});
