# Inspiração itch.io — redesign da mesa do Acervo

Pesquisa feita em 15/12/2026 a partir de
https://itch.io/games/platform-web/tag-card-game (15.033 card games web),
abrindo as páginas de 6 jogos: FloppyScryption, Dark Cards of Candlewood,
Dungeons & Degenerate Gamblers, Solitomb, Kenney Solitaire e
Die in the Dungeon CLASSIC. Complemento: descrição de screenshots do
Solitomb e do sistema de mão do Inscryption.

## O que cada jogo ensina

### FloppyScryption (Inscryption Act II, pixel art)
https://femboyashy.itch.io/floppyscryption
- Mesa é uma **superfície física única** (madeira escura), não painéis de
  dashboard. Cartas são objetos sobre ela, com sombra e leve rotação.
- **Slots fixos em grade** para o campo: cada posição é um encaixe visível
  na mesa; carta entra no encaixe, não flutua num flex genérico.
- Mão em **arco/leque** na parte inferior, cartas sobrepostas com rotação
  crescente nas pontas (no Inscryption, até ±11°; centro quase reto),
  hover levanta a carta e traz pra frente de todas.
- HUD mínimo nos cantos: contadores como objetos (balança, moedas),
  nunca barra de ferramentas no topo.
- Roda no navegador e no Android: canvas escala inteiro, layout não
  quebra, só encolhe proporcionalmente.

### Dark Cards of Candlewood
https://joystickventures.itch.io/candlewood
- Card battler com alma de JRPG: **personagens em fila** de um lado,
  inimigos do outro, cartas de ação embaixo. Leitura instantânea de
  "quem está em campo" pelo retrato, não por texto.
- Cada personagem tem **habilidade-assinatura** destacada no retrato
  (equivalente direto à nossa historiadora + Tese).
- Arte pintada quente, fundo de cena (vila/masmorra) atrás da mesa,
  UI discreta por cima. Nada de vidro/neon.

### Dungeons & Degenerate Gamblers
https://purplemosscollectors.itch.io/dndg
- **Feltro de cassino** como fundo, fichas como contadores físicos.
  Placar/recurso = pilha de fichas, não número solto em texto.
- Cartas grandes, centro da tela vazio de propósito: o foco é a mão e
  a decisão (hit/stand = dois botões enormes).
- Um botão só de entrada (mouse), acessibilidade declarada: toda ação
  importante é um alvo grande e óbvio.

### Solitomb
https://krajzeg.itch.io/solitomb
- Colunas de cartas empilhadas (paciência) + **círculo central** onde a
  jogada acontece: arrastar pra zona de resolução. Zona de ação desenhada
  na mesa, não botão perdido.
- HUD nos cantos inferiores: HP à esquerda, ataque no centro inferior.
  Números grandes, poucos, sempre no mesmo lugar.
- Tooltips dentro do jogo em vez de painel lateral permanente.

### Kenney Solitaire
https://kenney.itch.io/kenney-solitaire
- Limpeza radical: fundo chapado, cartas grandes, **zero elemento
  competindo com a carta**. Temas de carta/fundo trocáveis.
- Toque e mouse equivalentes, fullscreen, sessões curtas: responsivo
  por escala, não por rearranjo de painéis.

### Die in the Dungeon CLASSIC
https://alarts.itch.io/die-in-the-dungeon
- Pixel art fofa, grade de dados/cartas no centro, inimigo grande no
  topo, HUD de vida/turno nas bordas. Tipografia display própria
  (Heartbit) só nos títulos; números enormes e legíveis.

## Padrões que se repetem nos 6 (e faltam na nossa mesa)

1. **Uma tela, sem rolagem de página.** Todos são canvas/jogo em tela
   cheia que escala proporcionalmente. Nossa página rola e a mão fixa
   briga com o conteúdo — é a raiz do "responsividade foi pro krlh".
2. **Mesa física, não dashboard.** Madeira/feltro/cena atrás, cartas
   como objetos com sombra, leve rotação e encaixes desenhados.
3. **Mão em leque ancorada embaixo**, sobreposta, hover levanta e amplia
   por cima de tudo. Nenhum contêiner corta a carta ampliada.
4. **HUD nos cantos, mínimo e físico:** retrato, fichas/contadores,
   pilhas de deck/descarte desenhadas. Nada de barra superior de site.
5. **Decisão = botões enormes** (hit/stand, end turn) sempre no mesmo
   lugar, geralmente canto inferior direito.
6. **Inspetor é overlay/tooltip**, aparece no hover/toque e some;
   nunca coluna fixa roubando 300px da mesa.
7. **Tipografia com personalidade nos títulos, números gigantes** nos
   contadores; texto corrido quase não existe durante a partida.
8. **Responsivo por escala:** o tabuleiro inteiro encolhe como uma
   imagem (unidade relativa à largura da tela), em vez de breakpoints
   rearranjando painéis e quebrando o layout.

## Adaptação concreta pro Acervo

Estrutura de tela única (100dvh, sem scroll), grade fixa:

```
┌──────────────────────────────────────────────────────┐
│ [retrato IA] Nome · epíteto     ○○○|○○○  3/6  🂠35 │  ← barra do oponente
│        [banco IA]   [ATIVO IA]        versos da mão  │
│  Fontes IA (fichas)                                  │
├─ ─ ─ ─ ─ ─ ─ ─ ─ centro da mesa ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┤
│  Fontes você        [ATIVO]   [banco]                │
│ [retrato] Nome · Tese pronta   ●●○|○○○  2/6  🂠35   │
│              ╭─ mão em leque ─╮      [ATACAR]        │
│              ╰────────────────╯      [Encerrar]      │
└──────────────────────────────────────────────────────┘
   inspetor: overlay à esquerda no hover/toque (some ao sair)
   log: gaveta que abre por botão, não coluna fixa
```

- **Escala por unidade de mesa:** definir `--u: min(1vw, 1.78vh)` e
  dimensionar carta, retrato, pips e fontes em múltiplos de `--u`.
  A mesa inteira escala como canvas dos jogos do itch, em qualquer
  tela, sem breakpoint quebrando. Breakpoints só pra: esconder texto
  secundário (<760px) e inspetor virar folha inferior.
- **Ativo+banco:** ativo grande (16u) no centro do seu campo, banco
  (12u) em fila ao lado, encaixes desenhados no feltro (retângulo
  tracejado do tamanho exato da carta). IA espelhada e ~15% menor.
- **Linha do Tempo:** 6 fichas redondas ligadas por fio, 3+3 com
  separador, preenchendo na cor do Tempo com §, contador `n/6` ao
  lado — placar físico estilo Degenerate Gamblers.
- **Fontes:** fichas/cartinhas pequenas em fileira junto ao retrato;
  virada = girada 90° e escurecida. Contagem de Energia disponível
  como número grande ao lado.
- **Historiadora:** retrato oval com moldura, nome+epíteto, estado
  (de pé/virada, Tese pronta/usada) em texto curto; clicar abre o
  inspetor com a carta PNG dela.
- **Mão:** leque com rotação por posição (-6°..+6°), sobreposição
  calculada pela quantidade de cartas pra nunca estourar a largura;
  hover/toque levanta, endireita e amplia 1.5× com z-index máximo,
  **sem nenhum ancestral com overflow hidden/auto**.
- **Ações:** coluna de botões grandes no canto inferior direito
  (Atacar primário, Habilidade, Tese, Encerrar), recado como faixa
  fina de papel sobre o centro da mesa só quando há escolha.
- **Inspetor:** overlay flutuante (carta PNG 30u) à esquerda no
  hover, folha inferior no toque; log em gaveta com botão próprio.
- **Cor/tipografia:** madeira escura + feltro verde-escuro + papel
  envelhecido + dourado seco + vermelho de selo. Serifada display
  nos nomes, números grandes nos contadores, zero neon/vidro/pill.
- **Anti-padrões a remover:** header de site, coluna lateral fixa,
  caixas de painel em volta de cada zona, texto explicativo longo
  durante a partida, rolagem de página, mão com overflow-x cortando
  o hover, cartas reconstruídas em HTML (usar os PNGs renderizados).

## Checklist de aceite visual

- [ ] 1920×1080, 1366×768, 768×1024 e 390×844: mesa inteira visível
      sem rolagem, nenhuma carta cortada em repouso ou no hover.
- [ ] Mão com 5 e com 10 cartas cabe na largura sem cortar as pontas.
- [ ] Habilidade legível: carta da mão no hover e inspetor ≥ 300px
      no desktop; toque abre leitura grande no celular.
- [ ] Placar de Marcos, Fontes e vida do ativo legíveis a 1 metro.
- [ ] Nenhum elemento de "site" (header, sidebar, card de dashboard).
