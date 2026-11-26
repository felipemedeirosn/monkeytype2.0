# 002 — Efeitos sonoros e mira do Typing Survival

- **Situação** · em andamento, com reprodução de áudio no navegador pendente
- **Autores** · solicitante (requisitos e relato do bug) e Codex (implementação e testes)
- **Data** · 2026-11-26
- **Versão** · não lançada

## Problema original

Com `abajur` e `abacaxi` na arena, a mira podia travar em `abacaxi` no primeiro `a` e contar o `j` de `abajur` como erro. O áudio tinha tons simples para tiro e eliminação e podia perder eventos ocorridos no mesmo instante da partida.

## Alterações

- A mira acompanha o prefixo digitado e destaca os alvos compatíveis. Se uma palavra inteira for o início de outra, Enter confirma a curta. Continue digitando para atacar a longa.
- Tiros, impactos, explosões, eliminações, dano ao núcleo e coleta têm sons sintetizados. Novos perfis começam com o áudio ligado. Perfis existentes mantêm a preferência salva.

## Verificação

| Verificação | Resultado |
| --- | --- |
| Testes de Survival e da página de digitação | 76 passaram, incluindo as duas ordens de distância para `abajur` e `abacaxi` e a confirmação de `casa` diante de `casal` |
| Oxlint com checagem de tipos | Sem erros nos arquivos do Survival |
| Build Vite em modo desenvolvimento | Concluído |
| Navegador | Reprodução de áudio pendente |

## Rastreabilidade

- [Implementação inicial do Typing Survival](https://github.com/felipemedeirosn/monkeytype2.0/commit/1e5834ad5)
- [Guia do Typing Survival](../typing-survival.md)
- [Histórico de versões](../../CHANGELOG.md)
