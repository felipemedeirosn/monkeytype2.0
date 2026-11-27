import type { JSXElement } from "solid-js";

import { render } from "@solidjs/testing-library";
import { fireEvent } from "@testing-library/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navState = vi.hoisted(() => ({
  currentPage: "test",
  signedIn: false,
}));
const originalMatchMedia = Object.getOwnPropertyDescriptor(
  window,
  "matchMedia",
);

vi.mock("../../../../src/ts/collections/connections", () => ({
  usePendingConnectionsQuery: () => () => [],
}));
vi.mock("../../../../src/ts/hooks/effects", () => ({
  createEffectOn: () => undefined,
}));
vi.mock("../../../../src/ts/hooks/useRefWithUtils", () => ({
  useRefWithUtils: () => [() => undefined, () => undefined],
}));
vi.mock("../../../../src/ts/queries/server-configuration", () => ({
  getServerConfigurationQueryOptions: () => ({ queryKey: ["server-config"] }),
}));
vi.mock("@tanstack/solid-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/solid-query")>()),
  useQuery: () => ({ data: { users: { signUp: true } } }),
}));
vi.mock("../../../../src/ts/states/header", () => ({
  getAccountButtonSpinner: () => false,
  getAnimatedLevel: () => 1,
  setAnimatedLevel: vi.fn(),
}));
vi.mock("../../../../src/ts/states/modals", () => ({ showModal: vi.fn() }));
vi.mock("../../../../src/ts/states/router", () => ({
  getRoutePage: () => navState.currentPage,
}));
vi.mock("../../../../src/ts/states/snapshot", () => ({
  getSnapshot: () =>
    navState.signedIn
      ? {
          uid: "user-id",
          name: "test-user",
          xp: 10,
          inboxUnreadSize: 0,
        }
      : undefined,
}));
vi.mock("../../../../src/ts/states/test", () => ({ isFocusMode: () => false }));
vi.mock("../../../../src/ts/test/test-logic", () => ({
  restartTest: vi.fn(),
}));
vi.mock("../../../../src/ts/utils/levels", () => ({
  getLevelFromTotalXp: () => 1,
}));
vi.mock("../../../../src/ts/components/common/anime", () => ({
  Anime: (props: { children?: JSXElement }): JSXElement => (
    <>{props.children}</>
  ),
}));
vi.mock("../../../../src/ts/components/common/anime/AnimePresence", () => ({
  AnimePresence: (props: { children?: JSXElement }): JSXElement => (
    <>{props.children}</>
  ),
}));
vi.mock("../../../../src/ts/components/common/Button", () => ({
  Button: (props: {
    balloon?: { text?: string };
    children?: JSXElement;
    class?: string;
    dataset?: Record<string, string>;
    onClick?: () => void;
    to?: string;
  }): JSXElement => {
    return props.to !== undefined ? (
      <a
        href={props.to}
        aria-label={props.balloon?.text}
        class={props.class}
        {...props.dataset}
        onClick={props.onClick}
      >
        {props.children}
      </a>
    ) : (
      <button
        aria-label={props.balloon?.text}
        class={props.class}
        {...props.dataset}
        onClick={props.onClick}
      >
        {props.children}
      </button>
    );
  },
}));
vi.mock("../../../../src/ts/components/common/NotificationBubble", () => ({
  NotificationBubble: (): JSXElement => <span />,
}));
vi.mock("../../../../src/ts/components/common/User", () => ({
  User: (): JSXElement => <span>user avatar</span>,
}));
vi.mock("../../../../src/ts/components/layout/header/AccountMenu", () => ({
  AccountMenu: (): JSXElement => <></>,
}));
vi.mock("../../../../src/ts/components/layout/header/AccountXpBar", () => ({
  AccountXpBar: (): JSXElement => <></>,
}));

import { Nav } from "../../../../src/ts/components/layout/header/Nav";

describe("Nav", () => {
  afterEach(() => {
    if (originalMatchMedia === undefined) {
      Reflect.deleteProperty(window, "matchMedia");
    } else {
      Object.defineProperty(window, "matchMedia", originalMatchMedia);
    }
  });

  beforeEach(() => {
    navState.currentPage = "test";
    navState.signedIn = false;
  });

  it("labels the main navigation actions and marks the current route", () => {
    navState.currentPage = "settings";
    const { getByRole } = render(() => <Nav />);

    expect(
      getByRole("navigation", { name: "Main navigation" }),
    ).toBeInTheDocument();
    expect(getByRole("link", { name: "Typing test" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(getByRole("link", { name: "Settings" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(getByRole("link", { name: "Typing Survival" })).toHaveAttribute(
      "href",
      "/survival",
    );
    expect(getByRole("button", { name: "Alerts" })).toBeInTheDocument();
    expect(getByRole("link", { name: "Log in" })).toBeInTheDocument();
  });

  it("shows the account destination and marks account subpages as current", () => {
    navState.currentPage = "accountSettings";
    navState.signedIn = true;
    const { getByRole, queryByRole } = render(() => <Nav />);

    expect(getByRole("link", { name: "Account" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(queryByRole("link", { name: "Log in" })).toBeNull();
  });

  it("exposes the account menu state while opening it by touch", () => {
    navState.signedIn = true;
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: () => ({ matches: true }),
    });
    const { getByRole } = render(() => <Nav />);
    const accountLink = getByRole("link", { name: "Account" });

    expect(window.matchMedia("(pointer: coarse)").matches).toBe(true);
    expect(accountLink.dataset["navItem"]).toBe("account");
    expect(accountLink).toHaveAttribute("aria-controls", "accountMenu");
    expect(accountLink).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(accountLink);

    expect(accountLink).toHaveAttribute("aria-expanded", "true");
  });

  it("opens the account menu when keyboard focus enters it", () => {
    navState.signedIn = true;
    const { getByRole } = render(() => <Nav />);
    const accountLink = getByRole("link", { name: "Account" });

    fireEvent.focusIn(accountLink);

    expect(accountLink).toHaveAttribute("aria-expanded", "true");
  });
});
