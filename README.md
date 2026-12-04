# monkeytype2.0

Adaptação do [Monkeytype](https://github.com/monkeytypegame/monkeytype) feita pelo grupo com auxílio de agentes de IA. O [ponto de partida](docs/BASELINE.md) identifica o código original importado.

## O que mudou

- [Corrida de animais](docs/melhorias/001-corrida-digitacao.md): complete 200 palavras e evolua o animal conforme a velocidade de digitação.
- [Typing Survival](docs/typing-survival.md): digite para atacar, evolua armas e sobreviva à arena. O modo tem música, efeitos sonoros e [mira por prefixo](docs/melhorias/002-typing-survival.md).
- Navegação e treino: menu com **Typing Survival** e **Configurações**, seleção de duração no topo e remoção da seta central de reinício.
- Resultados e histórico: indicadores de ritmo e erros, série de consistência e tratamento para contas com zero ou um teste.

Veja os [registros das melhorias](docs/melhorias/README.md) e o [histórico de versões](CHANGELOG.md).

## Instalar e rodar localmente

1. Use Node.js `24.22.1` ([.nvmrc](.nvmrc)) e pnpm `11.21.0`. Na raiz do repositório, rode `pnpm install`.
2. Em `frontend/src/ts/constants/`, copie `firebase-config-example.ts` para `firebase-config.ts` se o arquivo ainda não existir. Para jogar sem conta, deixe os campos do exemplo vazios.
3. Na raiz, rode `pnpm --filter @monkeytype/frontend dev` e abra [localhost:3000](http://localhost:3000). Use a porta mostrada no terminal se a 3000 estiver ocupada. Para parar, pressione **Ctrl+C** no terminal.

No PowerShell, se você usa Corepack, substitua `pnpm` por `corepack.cmd pnpm` nos comandos. O teste de digitação e os minigames rodam sem backend. Para testar login e histórico, siga o [setup de Firebase, backend e bancos](docs/CONTRIBUTING_ADVANCED.md#firebase-optional).

Se as dependências já estiverem instaladas e o pnpm tentar reinstalá-las a cada comando no PowerShell, use `$env:pnpm_config_verify_deps_before_run = "false"` nessa sessão.

## Build

Na raiz, gere o build do frontend em modo de desenvolvimento, sem chave reCAPTCHA:

```sh
pnpm --filter @monkeytype/frontend exec vite build --mode development
```

O resultado fica em `frontend/dist/`. Para o build de produção do frontend, configure `RECAPTCHA_SITE_KEY` no ambiente ou em `frontend/.env` e rode `pnpm build-fe` na raiz. Veja o [guia de hospedagem](docs/SELF_HOSTING.md) para configurar a aplicação completa.

## Testar

Com o frontend rodando:

- Na tela inicial, escolha uma duração e faça um teste. Confira o tempo selecionado e a tela de resultados.
- Na tela inicial, abra a paleta com **Ctrl+Shift+P** (**⌘+Shift+P** no macOS) e escolha **Start Animal race**. Digite para avançar na pista e confira o resultado ao completar 200 palavras.
- Abra [Typing Survival](http://localhost:3000/survival), inicie uma partida e digite uma palavra da arena. Confira os disparos, a pausa e os controles de áudio.
- Com uma conta configurada, confira o gráfico de consistência no histórico e os estados com zero e um teste.

Para rodar os testes automatizados do frontend, use `pnpm test-fe` na raiz. Para rodar apenas os testes de uma área:

```sh
pnpm vitest run frontend/__tests__/survival --maxWorkers=1
pnpm vitest run frontend/__tests__/minigames frontend/__tests__/components/pages/test/AnimalRace.page-spec.tsx --maxWorkers=1
```
