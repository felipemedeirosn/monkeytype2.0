import { For, JSXElement } from "solid-js";

import { getRoutePage } from "../../../states/router";
import { isFocusMode } from "../../../states/test";
import { cn } from "../../../utils/cn";
import { Button } from "../../common/Button";

const destinations = [
  {
    page: "survival",
    to: "/survival",
    label: "Typing Survival",
    icon: "fa-crosshairs",
  },
  { page: "settings", to: "/settings", label: "Configurações", icon: "fa-cog" },
] as const;

export function Nav(): JSXElement {
  return (
    <nav
      aria-label="Navegação principal"
      class="z-5 flex min-w-0 flex-1 flex-wrap items-center gap-1"
    >
      <For each={destinations}>
        {(item) => (
          <Button
            variant="text"
            to={item.to}
            text={item.label}
            fa={{ icon: item.icon, fixedWidth: true }}
            dataset={{
              "data-nav-item": item.page,
              ...(getRoutePage() === item.page
                ? { "aria-current": "page" }
                : {}),
            }}
            class={cn(
              "min-h-10 px-2 aria-[current=page]:text-main aria-[current=page]:underline aria-[current=page]:underline-offset-4",
              {
                "opacity-(--nav-focus-opacity)": isFocusMode(),
              },
            )}
          />
        )}
      </For>
    </nav>
  );
}
