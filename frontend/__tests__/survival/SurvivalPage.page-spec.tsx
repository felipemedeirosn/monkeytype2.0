/** @jsxImportSource solid-js */
import "../__harness__/mock-static";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  type RegisteredRouter,
} from "@tanstack/solid-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SurvivalPage } from "../../src/ts/components/pages/survival/SurvivalPage";
import { setRouter } from "../../src/ts/router/instance";
import { drawArena } from "../../src/ts/survival/renderer";
import { cleanupTestPage, renderTestPage } from "../__harness__/test-page";

vi.mock("../../src/ts/survival/renderer", () => ({
  drawArena: vi.fn(),
  readPalette: vi.fn(() => ({})),
}));

afterEach(async () => {
  await cleanupTestPage();
});

describe("Typing Survival page integration", () => {
  it("appears in the existing Monkeytype minigames menu", async () => {
    await renderTestPage({ words: ["the", "fox"] });
    fireEvent.click(screen.getByRole("button", { name: "minigames" }));
    expect(screen.getByText("Typing Survival")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "play" }).getAttribute("href"),
    ).toBe("/survival");
  });
  it("starts, pauses, resumes, ends, restarts and returns to a functioning typing test", async () => {
    const root = createRootRoute();
    const router = createRouter({
      routeTree: root.addChildren([
        createRoute({
          getParentRoute: () => root,
          path: "/survival",
          staticData: { page: "survival" },
          component: SurvivalPage,
        }),
      ]),
      history: createMemoryHistory({ initialEntries: ["/survival"] }),
    });
    setRouter(router as unknown as RegisteredRouter);
    await router.load();
    render(() => <RouterProvider router={router} />);
    expect(screen.getByText("Cada palavra é uma decisão.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Iniciar partida" }));
    await vi.advanceTimersByTimeAsync(1000);
    const input = screen.getByRole("textbox", {
      name: "Digitar palavra do alvo",
    });
    expect(input.hasAttribute("disabled")).toBe(false);
    expect(document.activeElement).toBe(input);
    const arenaPage = input.closest<HTMLElement>(
      '[data-ui-element="typing-survival"]',
    );
    expect(arenaPage?.classList.contains("fixed")).toBe(true);
    expect(arenaPage?.style.height).toBe(
      `${window.visualViewport?.height ?? window.innerHeight}px`,
    );
    expect(screen.getByLabelText("Vida do núcleo").getAttribute("value")).toBe(
      "300",
    );
    fireEvent.keyDown(input, { key: "Escape" });
    expect(
      screen.getByRole("region", { name: "Partida pausada" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retomar" }));
    await vi.advanceTimersByTimeAsync(20);
    expect(input.hasAttribute("disabled")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Pausar" }));
    fireEvent.click(screen.getByRole("button", { name: "Encerrar partida" }));
    expect(
      screen.getByRole("region", { name: "Resultados Typing Survival" }),
    ).toBeTruthy();
    expect(arenaPage?.classList.contains("fixed")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Jogar novamente" }));
    await vi.advanceTimersByTimeAsync(50);
    expect(
      screen.queryByRole("region", { name: "Resultados Typing Survival" }),
    ).toBeNull();
    await cleanupTestPage();
    const drawCount = vi.mocked(drawArena).mock.calls.length;
    await vi.advanceTimersByTimeAsync(1000);
    expect(vi.mocked(drawArena).mock.calls.length).toBe(drawCount);
    const test = await renderTestPage({ words: ["the", "fox", "ran"] });
    await test.type("the ");
    expect(test.phase()).toBe("active");
    expect(test.word(0).state).toBe("typed");
    expect(test.word(1).state).toBe("active");
  });
});
