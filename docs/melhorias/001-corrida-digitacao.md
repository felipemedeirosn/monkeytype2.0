# 001 — Corrida de animais

- **Situação:** em andamento — falta verificar a corrida completa no navegador
- **Autores:** solicitante (requisitos e faixas de velocidade); Codex (implementação e testes)
- **Data:** 2026-11-11
- **Versão:** não lançada
- **Referência:** solicitação do grupo; não corresponde a uma etapa do roadmap SolidJS

## Problema original

A página de treino oferecia modos de teste e funboxes, mas nenhum seletor de minigames. Não havia acompanhamento visual da digitação em uma corrida. O ponto de partida e o estado anterior podem ser conferidos no [baseline](../BASELINE.md) e em `frontend/src/ts/components/pages/test/TestPage.tsx` no commit base desta melhoria. Não houve medição de uso anterior.

## Objetivo

Oferecer um minigame de corrida selecionável na página de treino. O teste deve terminar após 200 palavras; o animal começa como caracol, avança conforme as palavras concluídas e muda com o WPM líquido ao vivo:

| Animal | WPM mínimo |
| --- | ---: |
| Caracol | 0 |
| Tartaruga | 15 |
| Humano | 30 |
| Lebre | 45 |
| Guepardo | 60 |

## Alterações realizadas

- Seletor de minigames nas versões desktop e móvel da página de treino; por enquanto, a corrida é a única opção.
- A corrida usa o modo de teste `words` com 200 palavras. A pista acompanha o índice de palavras concluídas; o animal usa o WPM líquido calculado pelo próprio Monkeytype (cinco caracteres corretos por palavra padrão).
- Ao sair pelo controle **normal test** ou deixar a página, o modo e a contagem de palavras anteriores são restaurados. Alterar o modo ou a contagem pelos controles normais também encerra o minigame.
- O resultado mostra o animal final e distingue chegada de encerramento antecipado. O resultado continua sendo um teste `words 200`, sem novo formato de dados ou placar multijogador.
- Componentes e estado: `frontend/src/ts/components/pages/test/minigames/`; integração: `TestPage.tsx`, `TestConfig.tsx`, `MobileTestConfigModal.tsx` e `TestResult.tsx`.

## Como experimentar

1. Na página de treino, clique em **minigames → play**.
2. Confira o caracol e o marcador **0/200 words**. Clique nas palavras e digite normalmente.
3. Observe o avanço da pista e a troca de animal nos limiares acima. Complete 200 palavras para ver o resultado.
4. Clique em **normal test** para voltar às configurações anteriores.

Para iniciar o frontend localmente, copie `frontend/src/ts/constants/firebase-config-example.ts` para `firebase-config.ts` no mesmo diretório; os campos podem ficar vazios para uso sem conta. Dentro de `frontend`, execute `.\node_modules\.bin\vite.cmd dev` no PowerShell e abra `http://localhost:3000`. O backend é opcional para este minigame.

## Resultado

Antes: nenhum minigame selecionável. Depois: seletor e corrida de 200 palavras com cinco animais e resultado final. A captura enviada pelo usuário confirma que o seletor aparece no navegador. A corrida em andamento e a chegada ainda não foram observadas no navegador desta sessão, pois não há navegador conectado ao agente.

## Verificação

| Verificação | Comando ou procedimento | Resultado e evidência |
| --- | --- | --- |
| Testes | `corepack.cmd pnpm vitest run frontend/__tests__/minigames/race.spec.ts frontend/__tests__/components/pages/test/AnimalRace.page-spec.tsx` | 12 testes passaram: limiares, progresso, seleção, evolução e restauração |
| Regressão da página de treino | `corepack.cmd pnpm vitest run frontend/__tests__/components/pages/test/TestPage.page-spec.tsx frontend/__tests__/components/pages/test/AnimalRace.page-spec.tsx` | 21 testes passaram |
| Lint e tipos | `corepack.cmd pnpm oxlint --type-aware --type-check --format agent <arquivos alterados>` | Sem erros |
| Navegador | Captura enviada pelo usuário; execução da corrida ainda pendente | Seletor visível; comportamento completo sem verificação visual |

## Rastreabilidade

- **Commits:** [a9a57ad](https://github.com/felipemedeirosn/monkeytype2.0/commit/a9a57ad590b16edf2a6f031cb63a19bd3f425f06) — implementação, testes e documentação
- **Pull request:** [#6](https://github.com/felipemedeirosn/monkeytype2.0/pull/6) — em rascunho até a checagem visual completa
- **Arquivos/documentos relacionados:** [índice de melhorias](README.md), [glossário](../../GLOSSARY.md), [fluxo de trabalho](../VERSIONAMENTO.md)
