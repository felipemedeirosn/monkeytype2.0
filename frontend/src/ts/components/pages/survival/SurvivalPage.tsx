import {
  createEffect,
  createMemo,
  createSignal,
  For,
  onCleanup,
  onMount,
  Show,
} from "solid-js";

import type {
  AuxiliaryId,
  Game,
  Settings,
  WeaponId,
} from "../../../survival/types";

import { createSurvivalAudio } from "../../../survival/audio";
import {
  AUXILIARIES,
  BALANCE,
  DEFAULT_SETTINGS,
  WEAPONS,
} from "../../../survival/config";
import {
  createGame,
  finishGame,
  pauseGame,
  resumeGame,
  scoreGame,
  stepGame,
} from "../../../survival/engine";
import { bindSurvivalInput } from "../../../survival/input";
import {
  buyModifier,
  buyPermanent,
  buyUnlock,
  loadProfile,
  newProfile,
  saveProfile,
  settleGame,
} from "../../../survival/persistence";
import { chooseUpgrade, rerollUpgrades } from "../../../survival/progression";
import { drawArena, readPalette } from "../../../survival/renderer";
import {
  perfectBonus,
  typingMetrics,
  visibleWord,
} from "../../../survival/typing";
import { cn } from "../../../utils/cn";
import { getLanguage } from "../../../utils/json-data";
import { Button } from "../../common/Button";
import { Fa } from "../../common/Fa";

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;
}

export function SurvivalPage() {
  const [profile, setProfile] = createSignal(newProfile());
  const [settings, setSettings] = createSignal<Settings>(
    structuredClone(DEFAULT_SETTINGS),
  );
  const [view, setView] = createSignal<Game | undefined>(undefined, {
    equals: false,
  });
  const [loading, setLoading] = createSignal(false);
  const [message, setMessage] = createSignal("");
  const [arsenal, setArsenal] = createSignal(false);
  const [reward, setReward] = createSignal(0);
  let game: Game | undefined;
  let canvas: HTMLCanvasElement | undefined;
  let input: HTMLInputElement | undefined;
  let root: HTMLDivElement | undefined;
  let frame = 0;
  let disposed = false;
  const audio = createSurvivalAudio();
  const [viewportHeight, setViewportHeight] = createSignal(window.innerHeight);
  const [viewportTop, setViewportTop] = createSignal(0);
  const persist = (): void => {
    try {
      if (!saveProfile(localStorage, profile())) {
        setMessage(
          "Armazenamento indisponível. Progresso mantido somente nesta sessão.",
        );
      }
    } catch {
      setMessage(
        "Armazenamento indisponível. Progresso mantido somente nesta sessão.",
      );
    }
    setProfile((current) => ({ ...current }));
  };
  const refresh = (): void => {
    audio.setMusic(game?.phase === "playing" && game.settings.music);
    setView(game);
  };
  const focus = (): void => {
    queueMicrotask(() => {
      if (!disposed && game?.phase === "playing") {
        input?.focus({ preventScroll: true });
      }
    });
  };
  const finish = (): void => {
    if (game !== undefined) {
      finishGame(game);
      setReward(settleGame(profile(), game));
      persist();
      refresh();
    }
  };
  const start = async (): Promise<void> => {
    setLoading(true);
    setMessage("");
    try {
      const config = structuredClone(settings());
      if (
        config.minLength > config.maxLength ||
        !config.lengths.some((weight) => weight > 0)
      ) {
        throw new Error("Revise os comprimentos e os pesos das palavras.");
      }
      if (config.sound || config.music) audio.unlock();
      const language = await getLanguage(
        config.vocabulary === "expanded"
          ? `${config.language}_1k`
          : config.language,
      );
      if (disposed) return;
      game = createGame(language.words, config, Date.now(), profile());
      profile().settings = config;
      persist();
      setReward(0);
      refresh();
      focus();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar o dicionário.",
      );
    } finally {
      if (!disposed) setLoading(false);
    }
  };
  const resume = (): void => {
    if (game !== undefined) {
      resumeGame(game);
      if (game.settings.sound || game.settings.music) audio.unlock();
    }
    refresh();
    focus();
  };
  const choose = (id: string): void => {
    if (game !== undefined) chooseUpgrade(game, id);
    refresh();
    focus();
  };
  const menu = (): void => {
    game = undefined;
    refresh();
  };
  const change = <K extends keyof Settings>(
    key: K,
    value: Settings[K],
  ): void => {
    setSettings((current) => ({ ...current, [key]: value }));
  };
  const metrics = () => {
    const current = view();
    return current === undefined
      ? { raw: 0, net: 0, accuracy: 100, wordAccuracy: 100 }
      : typingMetrics(current.stats, current.time);
  };
  const target = () => {
    const current = view();
    return current === undefined
      ? undefined
      : [...current.enemies, ...current.loot].find(
          (entity) => entity.id === current.target,
        );
  };
  const boss = () => view()?.enemies.find((enemy) => enemy.kind === "boss");
  const targetLabel = () => {
    const entity = target();
    return entity === undefined
      ? ""
      : visibleWord(entity, view()?.time ?? 0, view()?.input.length ?? 0);
  };
  const phase = () => view()?.phase;
  const ended = () => phase() === "won" || phase() === "lost";
  const inArena = createMemo(() => phase() !== undefined && !ended());
  const compact = () => inArena() && viewportHeight() < 540;
  const critBonus = () => {
    const current = view();
    return current === undefined
      ? 0
      : Math.round(perfectBonus(current.combo) * 100);
  };
  const score = () => {
    const current = view();
    return current === undefined ? 0 : scoreGame(current);
  };
  const graph = () => {
    const history = view()?.stats.history ?? [];
    const maximum = Math.max(60, ...history.map((sample) => sample.wpm));
    const duration = Math.max(1, view()?.time ?? 0);
    return history
      .map(
        (sample) =>
          `${10 + (sample.time / duration) * 580},${110 - (sample.wpm / maximum) * 95}`,
      )
      .join(" ");
  };
  onMount(() => {
    // The top layer keeps the arena above site banners and transformed page containers.
    createEffect(() => {
      const active = inArena();
      if (root === undefined || typeof root.showPopover !== "function") return;
      if (active) {
        root.popover = "manual";
        root.showPopover();
      } else if (root.popover === "manual") {
        root.hidePopover();
        root.removeAttribute("popover");
      }
    });
    const viewport = window.visualViewport;
    const fitViewport = (): void => {
      setViewportHeight(viewport?.height ?? window.innerHeight);
      setViewportTop(viewport?.offsetTop ?? 0);
    };
    fitViewport();
    viewport?.addEventListener("resize", fitViewport);
    viewport?.addEventListener("scroll", fitViewport);
    window.addEventListener("resize", fitViewport);
    try {
      const loaded = loadProfile(localStorage);
      setProfile(loaded);
      setSettings(structuredClone(loaded.settings));
    } catch {
      setMessage("Armazenamento indisponível.");
    }
    const unbind =
      input === undefined
        ? undefined
        : bindSurvivalInput(input, () => game, refresh);
    const pause = (): void => {
      if (game !== undefined) pauseGame(game);
      refresh();
    };
    const visibility = (): void => {
      if (document.hidden) pause();
    };
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", visibility);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let previous = performance.now();
    let lastUi = 0;
    let palette = root === undefined ? undefined : readPalette(root);
    const loop = (now: number): void => {
      if (disposed) return;
      if (game !== undefined) {
        stepGame(game, (now - previous) / 1000);
        if ((game.phase === "won" || game.phase === "lost") && !game.settled) {
          setReward(settleGame(profile(), game));
          persist();
        }
        if (game.settings.sound) audio.play(game.feedback);
      }
      previous = now;
      if (now - lastUi > 100) {
        refresh();
        lastUi = now;
        if (root !== undefined) palette = readPalette(root);
      }
      if (canvas !== undefined && palette !== undefined) {
        drawArena(canvas, game, palette, reduced.matches);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    onCleanup(() => {
      viewport?.removeEventListener("resize", fitViewport);
      viewport?.removeEventListener("scroll", fitViewport);
      window.removeEventListener("resize", fitViewport);
      unbind?.();
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", visibility);
    });
  });
  onCleanup(() => {
    disposed = true;
    cancelAnimationFrame(frame);
    if (game !== undefined && !game.settled) {
      finishGame(game);
      settleGame(profile(), game);
      persist();
    }
    audio.close();
  });
  return (
    <div
      ref={(element) => (root = element)}
      class={cn("flex w-full flex-col gap-4 py-6", {
        "fixed inset-x-0 bottom-auto z-50 m-0 gap-1 overflow-hidden overscroll-none border-0 bg-bg p-2 text-text sm:gap-2":
          inArena(),
      })}
      style={
        inArena()
          ? { height: `${viewportHeight()}px`, top: `${viewportTop()}px` }
          : undefined
      }
      data-ui-element="typing-survival"
    >
      <div
        class={cn("flex flex-wrap items-center justify-between gap-3", {
          hidden: inArena(),
        })}
      >
        <div>
          <div class="text-xs tracking-widest text-sub">
            MONKEYTYPE / ARCADE
          </div>
          <h1 class="text-2xl text-main">
            typing survival<span class="text-sub">_</span>
          </h1>
        </div>
        <div class="flex items-center gap-3 text-sm">
          <span class="text-sub">{profile().coins} créditos</span>
          <Button
            to="/"
            text="Teste de digitação"
            fa={{ icon: "fa-keyboard" }}
          />
        </div>
      </div>
      <Show when={message() !== ""}>
        <p role="status" class="rounded bg-sub-alt p-3 text-error">
          {message()}
        </p>
      </Show>
      <Show when={view() === undefined}>
        <div class="grid gap-5 rounded-xl bg-sub-alt p-5 md:grid-cols-[1.3fr_1fr]">
          <div class="flex flex-col gap-4">
            <h2 class="text-xl">Cada palavra é uma decisão.</h2>
            <p class="text-sm text-sub">
              Proteja o núcleo. Complete a palavra de um inimigo para disparar.
              Tanques exigem mais ataques; atiradores e guardiões pedem
              prioridade.
            </p>
            <div class="grid grid-cols-2 gap-3 text-sm">
              <label class="flex flex-col gap-1">
                Modo
                <select
                  aria-label="Modo"
                  value={settings().mode}
                  onChange={(event) =>
                    change(
                      "mode",
                      event.currentTarget.value as Settings["mode"],
                    )
                  }
                >
                  <option value="survival">
                    Sobrevivência · 10 min + chefe
                  </option>
                  <option value="endless">Infinito</option>
                  <option value="training">Treinamento · sem morte</option>
                </select>
              </label>
              <label class="flex flex-col gap-1">
                Dificuldade
                <select
                  aria-label="Dificuldade"
                  value={settings().difficulty}
                  onChange={(event) =>
                    change(
                      "difficulty",
                      event.currentTarget.value as Settings["difficulty"],
                    )
                  }
                >
                  <option value="easy">Fácil</option>
                  <option value="normal">Normal</option>
                  <option value="hard">Difícil</option>
                </select>
              </label>
              <label class="flex flex-col gap-1">
                Idioma
                <select
                  aria-label="Idioma"
                  value={settings().language}
                  onChange={(event) =>
                    change(
                      "language",
                      event.currentTarget.value as Settings["language"],
                    )
                  }
                >
                  <option value="portuguese">Português brasileiro</option>
                  <option value="english">English</option>
                </select>
              </label>
              <label class="flex flex-col gap-1">
                Vocabulário
                <select
                  aria-label="Vocabulário"
                  value={settings().vocabulary}
                  onChange={(event) =>
                    change(
                      "vocabulary",
                      event.currentTarget.value as Settings["vocabulary"],
                    )
                  }
                >
                  <option value="common">Comum</option>
                  <option value="expanded">Expandido · 1.000 palavras</option>
                </select>
              </label>
              <label class="flex flex-col gap-1">
                Comprimento mínimo
                <input
                  aria-label="Comprimento mínimo"
                  type="number"
                  min="2"
                  max="16"
                  value={settings().minLength}
                  onChange={(event) =>
                    change(
                      "minLength",
                      Math.max(
                        2,
                        Math.min(16, Number(event.currentTarget.value) || 3),
                      ),
                    )
                  }
                />
              </label>
              <label class="flex flex-col gap-1">
                Comprimento máximo
                <input
                  aria-label="Comprimento máximo"
                  type="number"
                  min="2"
                  max="16"
                  value={settings().maxLength}
                  onChange={(event) =>
                    change(
                      "maxLength",
                      Math.max(
                        2,
                        Math.min(16, Number(event.currentTarget.value) || 10),
                      ),
                    )
                  }
                />
              </label>
            </div>
            <div class="grid grid-cols-3 gap-3 text-xs">
              <For each={["Curtas (2–4)", "Médias (5–7)", "Longas (8+)"]}>
                {(label, index) => (
                  <label class="flex flex-col gap-1">
                    {label}
                    <input
                      aria-label={`Peso ${label}`}
                      type="number"
                      min="0"
                      max="10"
                      value={settings().lengths[index()]}
                      onChange={(event) => {
                        const lengths: Settings["lengths"] = [
                          ...settings().lengths,
                        ];
                        lengths[index()] = Math.max(
                          0,
                          Math.min(10, Number(event.currentTarget.value) || 0),
                        );
                        change("lengths", lengths);
                      }}
                    />
                  </label>
                )}
              </For>
            </div>
            <label class="flex flex-col gap-1 text-sm">
              Arma inicial
              <select
                aria-label="Arma inicial"
                value={settings().weapon}
                onChange={(event) =>
                  change("weapon", event.currentTarget.value as WeaponId)
                }
              >
                <For each={profile().unlocked}>
                  {(id) => (
                    <option value={id}>
                      {WEAPONS[id].name} — {WEAPONS[id].description}
                    </option>
                  )}
                </For>
              </select>
            </label>
            <Show when={profile().overclock}>
              <label class="flex flex-col gap-1 text-sm">
                Modificador
                <select
                  aria-label="Modificador"
                  value={settings().modifier}
                  onChange={(event) =>
                    change(
                      "modifier",
                      event.currentTarget.value as Settings["modifier"],
                    )
                  }
                >
                  <option value="standard">Padrão</option>
                  <option value="overclock">
                    Sobrecarga · +20% cadência, −25% vida máxima
                  </option>
                </select>
              </label>
            </Show>
            <div class="flex flex-wrap gap-4 text-sm">
              <label class="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings().effects}
                  onChange={(event) =>
                    change("effects", event.currentTarget.checked)
                  }
                />
                Efeitos visuais
              </label>
              <label class="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings().sound}
                  onChange={(event) =>
                    change("sound", event.currentTarget.checked)
                  }
                />
                Efeitos sonoros
              </label>
              <label class="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings().music}
                  onChange={(event) =>
                    change("music", event.currentTarget.checked)
                  }
                />
                Música de fundo
              </label>
            </div>
            <div class="flex gap-3">
              <Button
                text={loading() ? "Carregando palavras…" : "Iniciar partida"}
                disabled={loading()}
                onClick={() => {
                  void start();
                }}
                active
                fa={{ icon: "fa-play" }}
              />
              <Button
                text="Arsenal e melhorias"
                onClick={() => setArsenal(!arsenal())}
              />
            </div>
          </div>
          <div class="flex flex-col justify-between gap-5 rounded-lg bg-bg p-5 text-sm">
            <div>
              <Fa icon="fa-crosshairs" class="mb-3 text-2xl text-main" />
              <h3 class="mb-2 text-main">Mira inteligente</h3>
              <p class="text-sub">
                Prefixos iguais? O mais próximo do núcleo ganha. A mira
                permanece no alvo até concluir, cancelar ou perdê-lo.
              </p>
            </div>
            <div>
              <h3 class="mb-2 text-main">Palavra → rajada → impacto</h3>
              <p class="text-sub">
                O dano chega com o ataque. Você pode começar a próxima palavra
                enquanto os projéteis viajam.
              </p>
            </div>
            <div>
              <h3 class="mb-2 text-main">Construa seu arsenal</h3>
              <p class="text-sub">
                Novas armas aparecem ao subir de nível. {BALANCE.evolutionKills}{" "}
                eliminações com uma arma liberam sua evolução. Créditos
                desbloqueiam armas iniciais entre partidas.
              </p>
            </div>
            <p class="text-xs text-sub">
              Backspace corrige · Esc cancela a palavra; sem seleção, pausa ·
              Colar texto não dispara · Treinamento não concede créditos.
            </p>
          </div>
        </div>
        <Show when={arsenal()}>
          <section
            aria-label="Arsenal"
            class="rounded-xl border border-sub p-5"
          >
            <h2 class="mb-4 text-lg text-main">
              Arsenal · {profile().coins} créditos
            </h2>
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <For each={Object.entries(WEAPONS)}>
                {([id, weapon]) => (
                  <div class="flex flex-col gap-2 rounded bg-sub-alt p-4">
                    <h3>{weapon.name}</h3>
                    <p class="text-xs text-sub">{weapon.description}</p>
                    <p class="text-xs text-main">
                      Evolução: {weapon.evolution}
                    </p>
                    <Button
                      text={
                        profile().unlocked.includes(id as WeaponId)
                          ? "Desbloqueada"
                          : `Desbloquear · ${weapon.cost}`
                      }
                      disabled={
                        profile().unlocked.includes(id as WeaponId) ||
                        profile().coins < weapon.cost
                      }
                      onClick={() => {
                        buyUnlock(profile(), id as WeaponId);
                        persist();
                      }}
                    />
                  </div>
                )}
              </For>
            </div>
            <div class="mt-4 flex flex-wrap gap-3">
              <Button
                text={
                  profile().overclock
                    ? "Sobrecarga desbloqueada"
                    : "Sobrecarga · +20% cadência / −25% vida · 120 créditos"
                }
                disabled={profile().overclock || profile().coins < 120}
                onClick={() => {
                  buyModifier(profile());
                  persist();
                }}
              />
              <For each={["armor", "power", "reroll"] as const}>
                {(stat) => (
                  <Button
                    text={`${stat === "armor" ? "+30 vida" : stat === "power" ? "+5% dano" : "+1 reroll"} · ${profile()[stat]}/${stat === "reroll" ? 3 : 5} · ${(profile()[stat] + 1) * 60} créditos`}
                    disabled={
                      profile().coins < (profile()[stat] + 1) * 60 ||
                      profile()[stat] >= (stat === "reroll" ? 3 : 5)
                    }
                    onClick={() => {
                      buyPermanent(profile(), stat);
                      persist();
                    }}
                  />
                )}
              </For>
            </div>
            <p class="mt-4 text-xs text-sub">
              {profile().runs} partidas · {profile().kills} eliminações ·{" "}
              {profile().words} palavras · {clock(profile().seconds)} jogados
            </p>
            <For each={Object.entries(profile().records)}>
              {([key, record]) => (
                <p class="text-xs text-sub">
                  {key}: {record} pontos
                </p>
              )}
            </For>
          </section>
        </Show>
      </Show>
      <Show when={view() !== undefined}>
        <div
          class={cn(
            "grid grid-cols-3 gap-1 rounded-lg bg-sub-alt p-2 text-xs sm:grid-cols-6",
            {
              "grid-cols-2 sm:grid-cols-2 [&>div:nth-child(n+3)]:hidden":
                compact(),
            },
          )}
          aria-label="Estatísticas da partida"
        >
          <div>
            <span class="text-sub">núcleo</span>
            <div class="text-main">
              {Math.ceil(view()?.hp ?? 0)} / {view()?.maxHp}{" "}
              <Show when={(view()?.shield ?? 0) > 0}>
                +{Math.ceil(view()?.shield ?? 0)}
              </Show>
            </div>
            <progress
              aria-label="Vida do núcleo"
              class="h-1 w-full accent-main"
              value={view()?.hp}
              max={view()?.maxHp}
            ></progress>
          </div>
          <div>
            <span class="text-sub">nível {view()?.level}</span>
            <div>
              {view()?.xp} / {view()?.nextXp} xp
            </div>
            <progress
              aria-label="Experiência"
              class="h-1 w-full accent-main"
              value={view()?.xp}
              max={view()?.nextXp}
            ></progress>
          </div>
          <div>
            <span class="text-sub">tempo</span>
            <div>
              {clock(view()?.time ?? 0)}
              <Show when={view()?.settings.mode === "survival"}> / 10:00</Show>
            </div>
          </div>
          <div>
            <span class="text-sub">eliminações</span>
            <div>{view()?.stats.kills}</div>
          </div>
          <div>
            <span class="text-sub">wpm</span>
            <div>{metrics().net.toFixed(0)}</div>
          </div>
          <div>
            <span class="text-sub">precisão</span>
            <div>{metrics().accuracy.toFixed(1)}%</div>
          </div>
        </div>
        <div
          class={cn(
            "flex flex-wrap items-center justify-between gap-2 text-xs",
            {
              "justify-end [&>span]:hidden": compact(),
            },
          )}
        >
          <span class="text-main">
            Word Rush {view()?.combo.rush}/5 · +{(view()?.combo.rush ?? 0) * 10}
            % cadência
          </span>
          <span>
            Perfect Input {view()?.combo.perfect} · +{critBonus()} pp crítico
          </span>
          <span>
            {WEAPONS[view()?.weapon ?? "burst"].name}
            {view()?.evolved.includes(view()?.weapon ?? "burst")
              ? " II"
              : ""} ·{" "}
            {view()?.stats.weaponKills[view()?.weapon ?? "burst"] ?? 0}/
            {BALANCE.evolutionKills} eliminações
          </span>
          <Button
            text="Pausar"
            disabled={phase() !== "playing"}
            onClick={() => {
              if (game !== undefined) pauseGame(game);
              refresh();
            }}
          />
        </div>
        <Show
          when={!compact() && Object.keys(view()?.auxiliaries ?? {}).length > 0}
        >
          <p class="text-xs text-sub">
            <For each={Object.entries(view()?.auxiliaries ?? {})}>
              {([id, count]) => (
                <span class="mr-4">
                  {AUXILIARIES[id as AuxiliaryId].name} ×{count}
                </span>
              )}
            </For>
          </p>
        </Show>
        <Show when={boss() !== undefined}>
          <div class="rounded bg-sub-alt p-3 text-sm text-error">
            O Arquivista · fase {boss()?.phase} ·{" "}
            {boss()?.state === "charge"
              ? "INVESTIDA"
              : "intercepte os projéteis"}
            <progress
              aria-label="Vida do chefe"
              class="mt-2 block h-2 w-full accent-error"
              value={boss()?.hp}
              max={boss()?.maxHp}
            ></progress>
          </div>
        </Show>
      </Show>
      <div
        class={cn("relative overflow-hidden rounded-xl border border-sub", {
          hidden: view() === undefined,
          "min-h-0 flex-1": inArena(),
        })}
      >
        <canvas
          ref={(element) => (canvas = element)}
          class={cn(
            "block w-full",
            inArena() ? "absolute inset-0 h-full" : "aspect-[5/3]",
          )}
          aria-label="Arena Typing Survival. Digite as palavras dos inimigos para atacar."
        ></canvas>
        <Show when={phase() === "paused" || phase() === "upgrade" || ended()}>
          <div class="absolute inset-0 flex flex-col items-center overflow-y-auto bg-bg/95 p-4 [&>section]:my-auto">
            <Show when={phase() === "paused"}>
              <section
                aria-label="Partida pausada"
                class="flex max-w-lg flex-col gap-4 text-center"
              >
                <h2 class="text-2xl text-main">Pausa</h2>
                <p class="text-sm text-sub">
                  A simulação para ao sair do campo de digitação ou trocar de
                  aba.
                </p>
                <Button text="Retomar" onClick={resume} />
                <Button text="Encerrar partida" onClick={finish} />
              </section>
            </Show>
            <Show when={phase() === "upgrade"}>
              <section aria-label="Escolher melhoria" class="w-full max-w-3xl">
                <h2 class="mb-2 text-xl text-main">
                  {view()?.choiceReason === "chest"
                    ? "Baú de recompensas"
                    : `Nível ${view()?.level} · escolha uma melhoria`}
                </h2>
                <p class="mb-4 text-xs text-sub">
                  Simulação pausada. A melhoria entra em vigor imediatamente.
                </p>
                <div class="grid gap-3 md:grid-cols-3">
                  <For each={view()?.choices ?? []}>
                    {(choice) => (
                      <button
                        type="button"
                        class="flex h-full flex-col gap-3 rounded-lg border border-sub bg-sub-alt p-4 text-left transition-colors hover:border-main focus-visible:outline-main"
                        onClick={() => choose(choice.id)}
                      >
                        <span class="text-xs text-sub">
                          {choice.rarity === "common"
                            ? "COMUM"
                            : choice.rarity === "uncommon"
                              ? "INCOMUM"
                              : "RARA"}
                        </span>
                        <strong class="text-main">{choice.name}</strong>
                        <span class="text-sm">{choice.description}</span>
                      </button>
                    )}
                  </For>
                </div>
                <div class="mt-4 flex gap-3">
                  <Button
                    text={`Reroll · ${view()?.rerolls}`}
                    disabled={(view()?.rerolls ?? 0) <= 0}
                    onClick={() => {
                      if (game !== undefined) rerollUpgrades(game);
                      refresh();
                    }}
                  />
                  <Button text="Encerrar" onClick={finish} />
                </div>
              </section>
            </Show>
            <Show when={ended()}>
              <section
                aria-label="Fim da partida"
                class="flex flex-col gap-3 text-center"
              >
                <h2 class="text-3xl text-main">
                  {phase() === "won" ? "Núcleo preservado." : "Fim da partida."}
                </h2>
                <p>
                  {view()?.stats.kills} eliminações · {clock(view()?.time ?? 0)}{" "}
                  · +{reward()} créditos
                </p>
                <div class="flex justify-center gap-3">
                  <Button
                    text="Jogar novamente"
                    disabled={loading()}
                    onClick={() => {
                      void start();
                    }}
                  />
                  <Button text="Configurar / arsenal" onClick={menu} />
                </div>
                <p class="text-xs text-sub">Resultados detalhados abaixo.</p>
              </section>
            </Show>
          </div>
        </Show>
      </div>
      <div
        class={cn("shrink-0 rounded-lg bg-sub-alt p-2", {
          hidden: phase() !== "playing",
        })}
      >
        <div
          class={cn("mb-2 flex flex-wrap justify-between gap-2 text-sm", {
            hidden: compact(),
          })}
        >
          <span class="text-sub">
            {target() === undefined
              ? "Digite para selecionar um alvo"
              : `Alvo: ${targetLabel()}`}
          </span>
          <span class="text-main">
            {(view()?.freezeUntil ?? 0) > (view()?.time ?? 0)
              ? "CONGELAMENTO"
              : ""}{" "}
            {(view()?.doubleUntil ?? 0) > (view()?.time ?? 0)
              ? "DANO 2× · INIMIGOS +20%"
              : ""}
          </span>
        </div>
        <div class="truncate text-lg" aria-live="polite">
          <For each={(view()?.input ?? "").split("")}>
            {(char, index) => (
              <span
                class={
                  index() < (view()?.matchedLength ?? 0)
                    ? "text-main"
                    : "text-error"
                }
              >
                {char}
              </span>
            )}
          </For>
          <span class="text-sub">
            {target()?.word === view()?.input && target() !== undefined
              ? " · Enter para confirmar"
              : targetLabel().slice(view()?.input.length ?? 0) || "_"}
          </span>
        </div>
        <input
          ref={(element) => (input = element)}
          aria-label="Digitar palavra do alvo"
          placeholder="Digite aqui · Esc cancela / pausa"
          class="w-full rounded bg-bg p-2 text-[max(16px,1rem)] text-text outline-main"
          autocomplete="off"
          // oxlint-disable-next-line react/no-unknown-property -- Solid uses native attribute names
          autocapitalize="off"
          // oxlint-disable-next-line react/no-unknown-property -- Solid uses native attribute names
          spellcheck={false}
          disabled={phase() !== "playing"}
        />
        <p class={cn("mt-1 text-xs text-sub", { hidden: compact() })}>
          Backspace corrige · Esc cancela; com o campo vazio, pausa.
        </p>
      </div>
      <Show when={ended()}>
        <section
          aria-label="Resultados Typing Survival"
          class="rounded-xl bg-sub-alt p-5"
        >
          <h2 class="mb-4 text-xl text-main">
            Relatório da defesa · {score()} pontos
          </h2>
          <div class="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
            <div>
              WPM líquido <strong>{metrics().net.toFixed(1)}</strong>
            </div>
            <div>
              WPM bruto <strong>{metrics().raw.toFixed(1)}</strong>
            </div>
            <div>
              Precisão por tecla{" "}
              <strong>{metrics().accuracy.toFixed(1)}%</strong>
            </div>
            <div>
              Palavras perfeitas{" "}
              <strong>{metrics().wordAccuracy.toFixed(1)}%</strong>
            </div>
            <div>Caracteres corretos {view()?.stats.correct}</div>
            <div>Erros {view()?.stats.incorrect}</div>
            <div>Teclas + correções {view()?.stats.keys}</div>
            <div>
              Palavras {view()?.stats.words} / perfeitas{" "}
              {view()?.stats.perfectWords}
            </div>
            <div>Melhor sequência {view()?.combo.bestPerfect}</div>
            <div>Maior Word Rush {view()?.combo.bestRush}</div>
            <div>Nível {view()?.level}</div>
            <div>Tempo efetivo {clock(view()?.time ?? 0)}</div>
          </div>
          <svg
            viewBox="0 0 600 130"
            role="img"
            aria-label="WPM líquido acumulado ao longo da partida"
            class="my-4 w-full text-main"
          >
            <path
              d="M10 10 V110 H590"
              fill="none"
              stroke="currentColor"
              opacity="0.3"
            ></path>
            <polyline
              points={graph()}
              fill="none"
              stroke="currentColor"
              // oxlint-disable-next-line react/no-unknown-property -- native SVG attribute
              stroke-width="2"
            ></polyline>
            <text
              x="15"
              y="125"
              fill="currentColor"
              // oxlint-disable-next-line react/no-unknown-property -- native SVG attribute
              font-size="10"
            >
              WPM acumulado · amostras a cada 5 s
            </text>
          </svg>
          <div class="flex flex-wrap gap-4 text-xs">
            <For each={Object.entries(view()?.stats.damage ?? {})}>
              {([id, damage]) => (
                <span>
                  {WEAPONS[id as WeaponId]?.name ??
                    AUXILIARIES[id as AuxiliaryId]?.name ??
                    id}
                  : {Math.round(damage)} dano
                </span>
              )}
            </For>
          </div>
          <p class="mt-4 text-xs text-sub">
            WPM = caracteres ÷ 5 ÷ minutos ativos. Bruto inclui erros; líquido
            inclui apenas entradas corretas, inclusive correções redigitadas.
            Pausas e ataques automáticos não acrescentam digitação.
          </p>
        </section>
      </Show>
    </div>
  );
}
