# Fluxo de trabalho e versões

## Branches

- `main`: entregas concluídas e identificadas por tag. Recebe `develop` ao fechar uma versão.
- `develop`: integração do trabalho em andamento. Melhorias pequenas e independentes podem ser commits separados aqui.
- `melhoria/ID-descricao`: branch temporária quando houver trabalho paralelo, mudança arriscada ou necessidade de revisão isolada. Entra em `develop` por pull request e é removida após a integração.

Um registro em `docs/melhorias/` acompanha cada melhoria, mesmo quando ela é feita diretamente em `develop`. Commits de sincronização com o Monkeytype original são identificados como tal e não contam como melhorias do grupo.

## Registro de uma melhoria

1. Escolher o próximo ID (`001`, `002`...) e copiar o [modelo](melhorias/MODELO.md) para `docs/melhorias/ID-descricao.md`.
2. Registrar o problema e uma evidência do comportamento original antes de alterar o código.
3. Implementar a mudança junto com testes pertinentes. Anotar arquivos, decisões, resultados e limitações. Não inventar métricas: usar "não medido" quando necessário.
4. Verificar testes, lint e navegador conforme `AGENTS.md` e o roadmap aplicável. Registrar comandos e resultados na ficha.
5. Referenciar commits e eventual pull request na ficha. Atualizar o índice de melhorias. Se for uma etapa do roadmap herdado, atualizá-la conforme `AGENTS.md`.

## Versões

As tags deste projeto usam `mt2-vMAJOR.MINOR.PATCH`, para não se confundirem com as tags históricas do Monkeytype. `mt2-v0.0.0` é o ponto de partida; a primeira entrega com melhorias será `mt2-v0.1.0`.

- **MINOR**: conjunto de melhorias ou funcionalidade nova entregue pelo grupo.
- **PATCH**: correção de uma versão já entregue.
- **MAJOR**: mudança incompatível que exige adaptação de usuários ou integrações.

Para fechar uma versão: concluir as fichas das melhorias, atualizar `CHANGELOG.md`, integrar `develop` em `main` preservando os commits, verificar o resultado, criar uma tag anotada no commit de `main` e enviar branch e tag ao GitHub. Depois, atualizar `develop` com `main`.

O número nas tags identifica as entregas do grupo. Versões internas do aplicativo herdado só serão alteradas quando uma mudança no próprio aplicativo exigir isso.
