import "../../../../__harness__/mock-static";
import { render } from "@solidjs/testing-library";
import { JSXElement as ReactNode } from "solid-js";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../../../src/ts/ape", () => ({ default: {} }));
vi.mock("../../../../../src/ts/collections/tags", () => ({
  useTagsLiveQuery: () =>
    Object.assign(() => [], { state: { get: () => undefined } }),
}));
vi.mock("../../../../../src/ts/controllers/quotes-controller", () => ({
  default: {},
}));
vi.mock("../../../../../src/ts/db", () => ({ getSnapshot: () => undefined }));
vi.mock("../../../../../src/ts/states/core", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../../../../src/ts/states/core")
  >()),
  getFormatting: () => ({
    typingSpeed: (value: number) => `${value}`,
    percentage: (value: number) => `${value}%`,
    rank: (value: number) => `${value}`,
  }),
}));
vi.mock("../../../../../src/ts/states/edit-result-tags", () => ({
  showEditResultTagsModal: vi.fn(),
}));
vi.mock("../../../../../src/ts/states/loader-bar", () => ({
  hideLoaderBar: vi.fn(),
  showLoaderBar: vi.fn(),
}));
vi.mock("../../../../../src/ts/states/notifications", () => ({
  addNotificationWithLevel: vi.fn(),
}));
vi.mock("../../../../../src/ts/states/quote-rate", () => ({
  getQuoteStats: vi.fn(),
  quoteStats: () => undefined,
  showQuoteRateModal: vi.fn(),
}));
vi.mock("../../../../../src/ts/states/quote-report", () => ({
  showQuoteReportModal: vi.fn(),
}));
vi.mock("../../../../../src/ts/states/snapshot", () => ({
  getSnapshot: () => undefined,
}));
vi.mock("../../../../../src/ts/components/common/anime", () => ({
  AnimeShow: () => null,
}));
vi.mock("../../../../../src/ts/components/common/Balloon", () => ({
  Balloon: (props: {
    children: ReactNode;
    text?: string;
    class?: string;
    "data-ui-element"?: string;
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
vi.mock("../../../../../src/ts/components/common/Button", () => ({
  Button: (props: { children?: ReactNode; text?: string }) => (
    <button>{props.text ?? props.children}</button>
  ),
}));
vi.mock("../../../../../src/ts/components/common/Fa", () => ({
  Fa: () => null,
}));
vi.mock("@tanstack/solid-router", () => ({
  Link: (props: { children?: ReactNode }) => <a>{props.children}</a>,
}));

import { ResultSecondaryStats } from "../../../../../src/ts/components/pages/test/result/ResultSecondaryStats";
import { CompletedResult } from "../../../../../src/ts/states/test";

const result = (keyConsistency: unknown): CompletedResult =>
  ({
    mode: "time",
    mode2: "15",
    funbox: [],
    language: "english",
    punctuation: false,
    numbers: false,
    blindMode: false,
    lazyMode: false,
    difficulty: "normal",
    rawWpm: 48,
    keyConsistency,
    afkDuration: 0,
    testDuration: 15,
    charStats: [10, 1, 0, 0],
    acc: 90,
    wpm: 40,
    bailedOut: false,
  }) as unknown as CompletedResult;

describe("ResultSecondaryStats", () => {
  it.each([undefined, null, Number.NaN, Number.NEGATIVE_INFINITY])(
    "keeps key consistency labeled and unavailable for %s",
    (keyConsistency) => {
      const { container, getByLabelText, getByText } = render(() => (
        <ResultSecondaryStats result={result(keyConsistency)} />
      ));

      const label = getByText("key consistency");
      expect(label.parentElement?.parentElement).toHaveTextContent(
        "unavailable",
      );
      expect(getByText("unavailable")).toBeInTheDocument();
      expect(getByLabelText("Key consistency unavailable")).toBeInTheDocument();
      expect(container).not.toHaveTextContent("NaN%");
    },
  );

  it("renders secondary metrics in reading order", () => {
    const { container } = render(() => (
      <ResultSecondaryStats result={result(82)} />
    ));

    const labels = Array.from(
      container.querySelectorAll('[data-ui-element="resultStat"]'),
    ).map((stat) => stat.firstElementChild?.textContent?.trim());
    expect(labels).toEqual([
      "test type",
      "raw",
      "characters",
      "key consistency",
      "time",
    ]);
  });
});
