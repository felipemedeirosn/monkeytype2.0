import "../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ results: [] as unknown[] }));

vi.mock("../../../../src/ts/collections/results", () => ({
  createResultsQueryState: () => ({}),
  getResultsQueryOnce: vi.fn(),
  useResultsLiveQuery: () =>
    Object.assign(() => mocks.results, { isLoading: false, isError: false }),
}));
vi.mock("../../../../src/ts/states/core", () => ({
  isAuthenticated: () => true,
}));
vi.mock("../../../../src/ts/states/result-filters", () => ({
  filters: {},
  setFilters: vi.fn(),
}));
vi.mock("../../../../src/ts/components/common/Advertisement", () => ({
  Advertisement: () => null,
}));
vi.mock("../../../../src/ts/components/common/Button", () => ({
  Button: () => <button />,
}));
vi.mock("../../../../src/ts/components/pages/account/VerifyNotice", () => ({
  VerifyNotice: () => null,
}));
vi.mock("../../../../src/ts/components/pages/account/MyProfile", () => ({
  MyProfile: () => null,
}));
vi.mock("../../../../src/ts/components/pages/account/Filters", () => ({
  Filters: () => <div data-testid="filters" />,
}));
vi.mock("../../../../src/ts/components/pages/account/Charts", () => ({
  Charts: () => <div data-testid="charts" />,
}));
vi.mock("../../../../src/ts/components/pages/account/TestStats", () => ({
  TestStats: () => <div data-testid="stats" />,
}));
vi.mock("../../../../src/ts/components/pages/account/Table", () => ({
  Table: () => <div data-testid="table" />,
}));
vi.mock("../../../../src/ts/components/common/AsyncContent", () => ({
  default: () => null,
}));

import { AccountPage } from "../../../../src/ts/components/pages/account/AccountPage";

describe("AccountPage", () => {
  it("shows one shared empty state and hides charts, stats, and table", () => {
    mocks.results = [];
    const { getByText, queryByTestId } = render(() => <AccountPage />);

    expect(getByText("No data found. Check your filters.")).toBeInTheDocument();
    expect(queryByTestId("charts")).toBeNull();
    expect(queryByTestId("stats")).toBeNull();
    expect(queryByTestId("table")).toBeNull();
    expect(queryByTestId("filters")).toBeInTheDocument();
  });
});
