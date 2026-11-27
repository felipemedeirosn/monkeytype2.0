import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";

import { Nav } from "../../../../src/ts/components/layout/header/Nav";

const navState = vi.hoisted(() => ({ currentPage: "test" }));
vi.mock("../../../../src/ts/states/router", () => ({
  getRoutePage: () => navState.currentPage,
}));
vi.mock("../../../../src/ts/states/test", () => ({ isFocusMode: () => false }));
vi.mock("../../../../src/ts/components/common/Button", () => ({
  Button: (props: {
    to: string;
    text: string;
    dataset: Record<string, string>;
  }) => (
    <a href={props.to} {...props.dataset}>
      {props.text}
    </a>
  ),
}));

describe("Nav", () => {
  it.each(["settings", "survival", "test"])(
    "shows the two destinations on %s and marks the active one",
    (page) => {
      navState.currentPage = page;
      const { getByRole } = render(() => <Nav />);
      const nav = getByRole("navigation", { name: "Navegação principal" });
      expect(nav.querySelectorAll("a, button")).toHaveLength(2);
      const settings = getByRole("link", { name: "Configurações" });
      const survival = getByRole("link", { name: "Typing Survival" });
      expect(settings).toHaveAttribute("href", "/settings");
      expect(survival).toHaveAttribute("href", "/survival");
      expect(settings.getAttribute("aria-current")).toBe(
        page === "settings" ? "page" : null,
      );
      expect(survival.getAttribute("aria-current")).toBe(
        page === "survival" ? "page" : null,
      );
    },
  );
});
