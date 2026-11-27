import { useQuery } from "@tanstack/solid-query";
import {
  createMemo,
  createSignal,
  JSXElement,
  onCleanup,
  Show,
} from "solid-js";

import { usePendingConnectionsQuery } from "../../../collections/connections";
import { createEffectOn } from "../../../hooks/effects";
import { useRefWithUtils } from "../../../hooks/useRefWithUtils";
import { getServerConfigurationQueryOptions } from "../../../queries/server-configuration";
import {
  getAccountButtonSpinner,
  getAnimatedLevel,
  setAnimatedLevel,
} from "../../../states/header";
import { showModal } from "../../../states/modals";
import { getRoutePage } from "../../../states/router";
import { getSnapshot } from "../../../states/snapshot";
import { isFocusMode } from "../../../states/test";
import { restartTest } from "../../../test/test-logic";
import { cn } from "../../../utils/cn";
import { getLevelFromTotalXp } from "../../../utils/levels";
import { Anime } from "../../common/anime";
import { AnimePresence } from "../../common/anime/AnimePresence";
import { Button } from "../../common/Button";
import { NotificationBubble } from "../../common/NotificationBubble";
import { User } from "../../common/User";
import { AccountMenu } from "./AccountMenu";
import { AccountXpBar } from "./AccountXpBar";

type NavItem =
  | "test"
  | "leaderboards"
  | "survival"
  | "about"
  | "settings"
  | "login"
  | "account";

export function Nav(): JSXElement {
  const [getAccountMenuOpen, setAccountMenuOpen] = createSignal(false);
  const isCoarse = (): boolean =>
    window.matchMedia("(pointer: coarse)").matches;
  const [accountMenuRef, accountMenuEl] = useRefWithUtils<HTMLDivElement>();

  const pendingConnections = usePendingConnectionsQuery();

  const handleClickOutside = (e: MouseEvent): void => {
    const el = accountMenuEl();
    if (getAccountMenuOpen() && el && !el.native.contains(e.target as Node)) {
      setAccountMenuOpen(false);
    }
  };
  document.addEventListener("click", handleClickOutside);
  onCleanup(() => document.removeEventListener("click", handleClickOutside));

  const isNavItemActive = (item: NavItem): boolean => {
    const page = getRoutePage();
    if (item === "account") {
      return [
        "account",
        "accountSettings",
        "friends",
        "profile",
        "profileSearch",
      ].includes(page);
    }
    return page === item;
  };

  const buttonClass = (item?: NavItem): string =>
    cn("relative min-h-10 min-w-10 shrink-0 px-2 md:min-h-9 md:min-w-9", {
      "text-main after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded after:bg-main":
        item !== undefined && isNavItemActive(item),
      "opacity-(--nav-focus-opacity)": isFocusMode(),
    });

  const itemDataset = (item: NavItem): Record<string, string> => ({
    "data-nav-item": item,
    ...(isNavItemActive(item)
      ? { "aria-current": "page", "data-nav-current": "true" }
      : {}),
  });

  createEffectOn(getSnapshot, (snapshot) => {
    if (snapshot === undefined) {
      setAnimatedLevel(0);
      return;
    }
    setAnimatedLevel(getLevelFromTotalXp(snapshot.xp ?? 0));
  });

  const showFriendsNotificationBubble = createMemo((): boolean => {
    return pendingConnections().length > 0;
  });

  const showAlertsNotificationBubble = createMemo((): boolean => {
    const snapshot = getSnapshot();
    if (snapshot === undefined) return false;

    return snapshot.inboxUnreadSize > 0;
  });

  const serverConfig = useQuery(() => getServerConfigurationQueryOptions());
  const showLoginButton = (): boolean =>
    serverConfig.data?.users.signUp ?? true;

  return (
    <nav
      aria-label="Main navigation"
      class="z-5 flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1"
    >
      <div class="flex shrink-0 items-center gap-0.5 md:gap-1">
        <Button
          variant="text"
          fa={{ icon: "fa-keyboard", fixedWidth: true }}
          balloon={{ text: "Typing test", position: "down" }}
          to="/"
          class={buttonClass("test")}
          dataset={itemDataset("test")}
          onClick={() => {
            if (getRoutePage() === "test") void restartTest();
          }}
        >
          <span class="hidden sm:inline">test</span>
        </Button>
        <Button
          variant="text"
          fa={{ icon: "fa-crown", fixedWidth: true }}
          balloon={{ text: "Leaderboards", position: "down" }}
          dataset={itemDataset("leaderboards")}
          class={buttonClass("leaderboards")}
          to="/leaderboards"
        >
          <span class="hidden sm:inline">leaderboards</span>
        </Button>
        <Button
          variant="text"
          fa={{ icon: "fa-crosshairs", fixedWidth: true }}
          balloon={{ text: "Typing Survival", position: "down" }}
          class={buttonClass("survival")}
          dataset={itemDataset("survival")}
          to="/survival"
        >
          <span class="hidden sm:inline">survival</span>
        </Button>
        <Button
          variant="text"
          fa={{ icon: "fa-info", fixedWidth: true }}
          balloon={{ text: "About", position: "down" }}
          class={buttonClass("about")}
          dataset={itemDataset("about")}
          to="/about"
        >
          <span class="hidden sm:inline">about</span>
        </Button>
        <Button
          variant="text"
          fa={{ icon: "fa-cog", fixedWidth: true }}
          balloon={{ text: "Settings", position: "down" }}
          to="/settings"
          class={buttonClass("settings")}
          dataset={itemDataset("settings")}
        >
          <span class="hidden sm:inline">settings</span>
        </Button>
      </div>
      <div class="ml-auto flex shrink-0 items-center gap-0.5 md:gap-1">
        <Button
          variant="text"
          fa={{ icon: "fa-bell", fixedWidth: true }}
          balloon={{ text: "Alerts", position: "down" }}
          dataset={{ "data-nav-item": "alerts" }}
          onClick={() => {
            showModal("Alerts");
          }}
          class={cn(buttonClass(), "relative")}
        >
          <span class="hidden sm:inline">alerts</span>
          <NotificationBubble
            variant="fromCorner"
            show={showAlertsNotificationBubble()}
          />
        </Button>
        <AnimePresence exitBeforeEnter>
          <Show
            when={getSnapshot()}
            fallback={
              <Anime
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, duration: 125 }}
                exit={{ opacity: 0, duration: 125 }}
              >
                <Show when={showLoginButton()}>
                  <Button
                    variant="text"
                    to="/login"
                    balloon={{ text: "Log in", position: "down" }}
                    dataset={itemDataset("login")}
                    fa={{
                      icon: "fa-user",
                      variant: "regular",
                      fixedWidth: true,
                    }}
                    class={buttonClass("login")}
                  >
                    <span class="hidden sm:inline">log in</span>
                  </Button>
                </Show>
              </Anime>
            }
          >
            {(snap) => (
              <Anime
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, duration: 125 }}
                exit={{ opacity: 0, duration: 125 }}
              >
                <div
                  ref={accountMenuRef}
                  class={cn(
                    "relative",
                    !isFocusMode() &&
                      "hover:**:data-[ui-element='accountMenu']:pointer-events-auto hover:**:data-[ui-element='accountMenu']:opacity-100",
                    "has-focus-visible:**:data-[ui-element='accountMenu']:pointer-events-auto has-focus-visible:**:data-[ui-element='accountMenu']:opacity-100",
                    getAccountMenuOpen() &&
                      "**:data-[ui-element='accountMenu']:pointer-events-auto **:data-[ui-element='accountMenu']:opacity-100",
                  )}
                  onMouseEnter={() => {
                    if (!isCoarse()) setAccountMenuOpen(true);
                  }}
                  onMouseLeave={() => {
                    if (!isCoarse()) setAccountMenuOpen(false);
                  }}
                  // oxlint-disable-next-line react/no-unknown-property
                  on:focusin={() => setAccountMenuOpen(true)}
                  // oxlint-disable-next-line react/no-unknown-property
                  on:focusout={(e: FocusEvent) => {
                    const el = accountMenuEl();
                    if (
                      !el ||
                      !el.native.contains(e.relatedTarget as Node | null)
                    ) {
                      setAccountMenuOpen(false);
                    }
                  }}
                  // oxlint-disable-next-line react/no-unknown-property
                  on:click={(e: MouseEvent) => {
                    if (isCoarse() && e.target instanceof HTMLAnchorElement) {
                      if (e.target.dataset["navItem"] === "account") {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                      setAccountMenuOpen((prev) => !prev);
                    }
                  }}
                >
                  <Button
                    variant="text"
                    balloon={{ text: "Account", position: "down" }}
                    class={cn(
                      "min-h-10 min-w-10 shrink-0 px-2 md:min-h-9 md:min-w-9",
                      "hover:**:data-[ui-element='userLevel']:bg-(--themable-button-hover-text)",
                      {
                        "text-main after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded after:bg-main":
                          isNavItemActive("account"),
                        "opacity-(--nav-focus-opacity)": isFocusMode(),
                      },
                    )}
                    to="/account"
                    dataset={{
                      ...itemDataset("account"),
                      "aria-expanded": String(getAccountMenuOpen()),
                      "aria-controls": "accountMenu",
                    }}
                  >
                    <User
                      user={snap()}
                      showAvatar={true}
                      iconsOnly={true}
                      hideNameOnSmallScreens={true}
                      level={getAnimatedLevel()}
                      showSpinner={getAccountButtonSpinner()}
                      showNotificationBubble={showFriendsNotificationBubble()}
                      fontClass="text-em-xs"
                    />
                    <span class="hidden sm:inline">account</span>
                  </Button>
                  <AccountMenu
                    showFriendsNotificationBubble={showFriendsNotificationBubble()}
                  />
                </div>
                <div class="relative">
                  <AccountXpBar />
                </div>
              </Anime>
            )}
          </Show>
        </AnimePresence>
      </div>
    </nav>
  );
}
