# Typing Survival

Modo independente do teste de digitação, dentro do Monkeytype 2.0: na tela inicial, abra **minigames → Typing Survival → play**. Também há um botão **survival** no cabeçalho e a rota `/survival`.

## Executar no Windows

Requer Node.js 24 e as dependências do repositório já instaladas. Primeiro, tente abrir [http://localhost:3000/survival](http://localhost:3000/survival). Se a página carregar, o frontend já está rodando; não inicie outra instância. Se aparecer erro de conexão, abra o PowerShell e execute:

```powershell
cd C:\Desktop\monkeytype_dois\monkeytype\frontend
corepack.cmd pnpm dev
```

Mantenha o terminal aberto. Aguarde a linha `Local: http://localhost:3000/` e abra novamente o link. O servidor também pode abrir o navegador automaticamente. Para parar, pressione `Ctrl+C` nesse terminal. Se iniciar em outra porta porque 3000 já está ocupada, confira se a instância original em 3000 já atende ao jogo antes de usar a nova. Esse comando inicia apenas o frontend de desenvolvimento; não é um deploy.

Se faltar `node_modules`, instale as dependências seguindo o setup do repositório antes de rodar o comando. O build de produção exige `RECAPTCHA_SITE_KEY`; essa chave não é necessária para jogar localmente com `pnpm dev`.

## Jogar

Durante a partida, a arena se ajusta à área visível acima do campo de digitação, inclusive com o teclado virtual aberto. O primeiro nível exige 120 XP e o custo aumenta 25% por nível. A opção **Música de fundo** controla a trilha eletrônica separadamente dos tiros e impactos. A trilha pausa durante as escolhas de melhoria e ao interromper a partida.

Selecione sobrevivência (chefe aos 10 minutos), infinito ou treinamento sem morte. Configure dificuldade, português brasileiro/inglês, vocabulário comum/1k, comprimentos e pesos de palavras curtas/médias/longas. Inicie e digite no campo abaixo da arena. Backspace corrige; Esc cancela a palavra e, sem seleção, pausa. Mudar o foco ou a aba pausa a simulação. Retome pelo botão. Reiniciar não recarrega a página.

As palavras compatíveis ficam destacadas enquanto você digita. Se uma palavra inteira também for o início de outra, como `casa` e `casal`, pressione Enter para confirmar a curta ou continue digitando a longa. Erros precisam de correção. Espaços, números e pontuação contam como erros. IME confirma apenas a composição final, normalizada em NFC. Colar/arrastar texto não dispara. Se o alvo sair da arena, o prefixo é preservado enquanto houver outro alvo compatível.

Palavras não eliminam inimigos diretamente. A rajada inicial causa 40 de dano total, distribuído em três projéteis; o drone básico tem 80 de vida na dificuldade normal. Palavras concluídas liberam uma nova palavra no inimigo enquanto o ataque viaja. Projéteis perseguem outro inimigo quando seu alvo morre. Escudos, resistência cinética dos tanques e proteção dos guardiões importam.

## Conteúdo

- Drone, veloz, tanque, escudo regenerativo, atirador com projéteis interceptáveis, divisor, oculto com revelação progressiva, guardião, colmeia e Wurm segmentado. Fragmentos e mísseis também têm palavras.
- Pulso: rajada cinética; Facho: feixe térmico contínuo; Ruptura: explosão em área; Reagente: poças persistentes; Enxame: drones perseguidores; Prisma: rajada e feixe simultâneos.
- Torreta automática, lâmina acionada por palavra, orbe orbital, mina acionada por vogais, drone auxiliar e projétil de ricochete.
- Lentidão, congelamento, queimadura, veneno e eletrificação com duração. Dano centralizado, crítico, escudos e atribuição por arma.
- Word Rush até +50% de cadência, com decaimento; Perfect Input até +10 pontos percentuais de crítico. Ataques automáticos não geram estatísticas de digitação.
- Níveis com três escolhas elegíveis, pesos por raridade, limites, requisitos e rerolls limitados. A cada 12 eliminações atribuídas à arma, sua evolução fica elegível e ganha prioridade na próxima escolha de nível. Trocar de arma preserva as evoluções já obtidas.
- Vida, escudo, congelamento, dano dobrado com inimigos 20% mais rápidos, reroll e baú. Itens expiram; baús oferecem melhorias passivas. Todas as escolhas pausam a simulação.
- Chefe Arquivista: rajadas de mísseis, reforços na segunda fase e investidas na terceira. A vitória exige derrotá-lo; o cronômetro não encerra a luta.
- Créditos compram armas iniciais, vida, dano, rerolls e o modificador Sobrecarga (+20% de cadência, −25% de vida máxima). Treinamento não concede moeda nem recordes.
- HUD, resultados, curva de WPM e efeitos geométricos originais. Tiros, impactos, explosões, eliminações, dano ao núcleo e coleta têm sons próprios. Desative em **Efeitos sonoros** no menu. Redução de movimento desativa efeitos decorativos.

## Arquitetura e arquivos

| Arquivo em `frontend/src/ts/survival/` | Responsabilidade |
| --- | --- |
| `types.ts` | Estado explícito da partida e entidades |
| `config.ts` | Balanceamento, dificuldades, arquétipos, armas, auxiliares, upgrades e requisitos |
| `typing.ts` | Prefixos, dicionário, PRNG com seed, combos e métricas puras |
| `engine.ts` | Ciclo da partida, entrada lógica, inimigos, itens e simulação |
| `world.ts` | Spawns, palavras únicas, orçamento de ameaça e limites |
| `combat.ts` | Projéteis, colisão por segmento, dano, escudos e efeitos |
| `progression.ts` | Elegibilidade, sorteio ponderado, evolução, escolha e reroll |
| `input.ts` | Eventos nativos, IME, correções, foco e limpeza de listeners |
| `renderer.ts` | Arena Canvas 2D, rótulos, efeitos, cores do tema |
| `audio.ts` | Efeitos sonoros sintetizados a partir dos eventos da partida |
| `persistence.ts` | Validação Zod, armazenamento local, arsenal e fechamento idempotente |

`frontend/src/ts/components/pages/survival/SurvivalPage.tsx` integra menus Solid, HUD, arsenal, resultados e ciclo de vida. A rota é carregada sob demanda; entidades não são componentes DOM. A simulação roda em subpassos de até 1/60 s, com recuperação máxima de 100 ms por frame. O HUD atualiza a 10 Hz; a entrada atualiza imediatamente. Canvas usa mundo de 1000×600, redimensionamento e DPR limitado a 2.

Integração em `components/pages/test/minigames/Minigames.tsx` (entrada no menu do teste tradicional), `router/routes.ts` (página própria com carregamento sob demanda), `components/layout/header/Nav.tsx` (atalho no cabeçalho) e regra de rewrite em `frontend/firebase.json` (abrir `/survival` diretamente). A saída usa o botão **Teste de digitação**, que volta à rota `/`. Não modifica resultados, configuração, contas ou banco de dados do teste tradicional. Os dicionários vêm de `getLanguage`, reaproveitando os JSON existentes.

Persistência: chave `monkeytype.typing-survival.v1`. Saves inválidos retornam ao padrão; falhas de gravação são informadas. Partidas em andamento não são salvas; sair da rota encerra e contabiliza a partida uma vez. Não há sincronização de conta ou ranking online.

## Balanceamento e métricas

Edite `BALANCE`, `DIFFICULTY`, `ENEMIES`, `WEAPON_TUNING`, `WEAPONS`, `AUXILIARIES`, `UPGRADE_VALUES` e `UPGRADES` em `config.ts`. Comportamentos especiais ficam em `combat.ts`/`engine.ts`; orçamento e curva de ameaça em `world.ts`. Atualize também textos descritivos ao mudar valores. `typing.ts` aplica pesos e evita duplicatas/prefixos semelhantes quando há alternativas. Se o dicionário se esgotar, o spawn é omitido em vez de duplicar palavras.

WPM bruto = (caracteres corretos + incorretos) / 5 / minutos ativos. WPM líquido = caracteres corretos / 5 / minutos ativos. Caracteres corretos redigitados após Backspace continuam contando como entradas reais; não é a métrica de resultados tradicionais do Monkeytype. Backspace entra em teclas/correções, mas não em WPM ou precisão por caractere. Precisão por palavra = palavras sem erro / concluídas. Pausas, escolhas e ataques automáticos não acrescentam tempo ativo ou caracteres. O gráfico mostra WPM acumulado em amostras de 5 s; histórico é compactado em partidas muito longas.

## Validação

Execute na pasta `frontend` (no Windows desta instalação, use `corepack.cmd pnpm`):

```text
pnpm vitest run __tests__/survival/survival.spec.ts
pnpm vitest run __tests__/survival/input.jsdom-spec.ts
pnpm vitest run __tests__/survival/SurvivalPage.page-spec.tsx
pnpm vitest run __tests__/components/pages/test/TestPage.page-spec.tsx
pnpm oxlint --type-aware --type-check --format agent src/ts/survival src/ts/components/pages/survival src/ts/components/pages/test/minigames/Minigames.tsx __tests__/survival scripts/survival-balance.ts src/ts/router/routes.ts src/ts/components/layout/header/Nav.tsx
pnpm exec tsx scripts/survival-balance.ts
pnpm run build
pnpm exec vite build --mode development
```

Formatação na raiz: `npx oxfmt frontend/src/ts/survival frontend/src/ts/components/pages/survival frontend/__tests__/survival frontend/scripts/survival-balance.ts`.

A verificação global `pnpm oxlint --type-aware --type-check --format agent .` também inclui Storybook. Neste checkout, ela encontra dependências ausentes nessa área (`storybook-solidjs-vite`, addons de Storybook e `@vitest/browser-playwright`), em arquivos não modificados por esta implementação. A verificação dos arquivos do modo e do código de aplicação é executada separadamente.

O teste de página verifica a entrada pelo menu **minigames**, monta a UI real, inicia, pausa, retoma, encerra, reinicia, desmonta, verifica a parada do loop e monta o teste tradicional para digitar novamente. Canvas é substituído nesse teste: ele não comprova a aparência pintada. O script de balanceamento usa seed 42, dicionário português de 1k palavras e um bot sem erros, com preferência por drones/auxiliares; não representa jogadores humanos nem prova equilíbrio de todas as armas.

Limitações da verificação neste ambiente: navegador sem conexão disponível, portanto inspeção visual pendente. O build de produção requer `RECAPTCHA_SITE_KEY`, ausente no ambiente; o build de desenvolvimento pode ser executado sem essa chave. Avisos existentes de Browserslist/Sass e tamanho dos chunks não são específicos deste modo. Layout em telas estreitas, sons e sensação de impacto precisam de playtest real antes de considerar o acabamento aprovado.

Referências conceituais consultadas: [Glyphica](https://playglyphica.com/) e [wiki de armas](https://alias.black/glyphica/wiki_english.html). Implementação, formas e áudio originais; nenhum asset ou código proprietário incorporado.
