# § ACERVO: Linha do Tempo — v2

Cardgame de historiadores, Tempos Históricos e Fontes, reformulado na
direção de **Magic Commander × Riftbound**: campo aberto com várias
criaturas, bloqueadores, fases e janela de resposta. Saiu o ativo/banco
estilo Pokémon e saiu a vitória por 6 Marcos.

**[▶ Jogar agora](https://profhohnny.github.io/acervo-linha-do-tempo/)**

> Estado atual do protótipo jogável: **Mira Talha × Valentina Maré-Alta**
> (IA). Os 10 historiadores já existem no motor, com habilidade e Tese;
> a tela de escolha de historiador entra numa próxima rodada.

## A ideia em 30 segundos

- Teu **historiador fica fora de campo**, no **Gabinete**. Ele não ataca,
  não bloqueia e não pode ser alvo: ele define os **2 Tempos Históricos**
  (as "cores") do teu deck e te dá uma **habilidade** e uma **Tese**
  ativadas pagando Fontes.
- Cada jogador começa com **20 de Memória** (a vida), sem exceção por
  historiador. O balanceamento fica nas cartas, nos custos de
  habilidade/Tese e no tamanho do deck de Fontes. **Vence por
  nocaute**: zerar a Memória do oponente com dano de combate não
  bloqueado e efeitos. Ficar sem cartas pra comprar também perde.
- Deck principal de **40 cartas singleton** (1 cópia de cada), com
  **1 Mito transformável** por deck.
- **Fontes** são o recurso, estilo Riftbound: deck separado (o tamanho
  varia por historiador, por balanceamento), canaliza **2 por turno**.

Não tem fraqueza entre Tempos. O que separa cada Tempo é o que as cartas
dele fazem.

## Como jogar

Abra o `index.html` no navegador ou jogue pelo
[GitHub Pages](https://profhohnny.github.io/acervo-linha-do-tempo/).
Tu jogas de Mira Talha contra a Valentina pilotada pela IA.

- Mão inicial de **4 cartas** (igual Riftbound), com **mulligan de Londres**: mulligar embaralha e compra 4 de novo; ao manter, escolhes 1 carta por mulligan para o fundo do grimório (mão final 4 − mulligans, teto de 3 mulligans). A IA faz o mesmo mulligan se a mão dela não tem jogada cedo.
- Carta jogável acende com contorno dourado; clique/toque abre o detalhe
  com custo e efeito antes de confirmar.
- No combate, **atacante é vermelho** (tag ⚔ ATACANTE, ou ⚔ DIRETO com
  seta pro orbe de Memória) e **bloqueador é ciano** (tag 🛡 BLOQUEIA com
  o mesmo número do par). Quem está fora do combate escurece.
- Pra defender: clique no teu bloqueador, depois no atacante que ele vai
  bloquear. Clicar de novo desfaz.
- Botões de **habilidade** e **Tese** da historiadora ficam no trilho
  lateral, com custo visível; desabilitam ao usar e voltam no teu próximo
  turno.

## Regras

### Historiador: fora de campo, no Gabinete

O historiador **nunca entra em campo**. Ele fica no Gabinete a partida
inteira, definindo os 2 Tempos do deck, e é ativado pagando Fontes:

- **Habilidade** — custa Energia (o valor varia por historiador, por
  balanceamento, e aparece na tela de escolha e no botão), **1× por turno**.
- **Tese** — custa Energia (também varia por historiador) + 1◆ de
  Evidência de cada um dos 2 Tempos, **1× por turno**. A Tese **não** é mais
  1× por partida: é a
  habilidade-assinatura cara do historiador, repetível todo turno se tu
  tiveres Fontes pra pagar.
- Habilidade e Tese podem ser ativadas na tua fase principal e na
  **janela de resposta** do combate.

### Fontes: canalizar, virar, reciclar

- Deck separado de Fontes, metade de cada Tempo; o total varia por
  historiador como alavanca de balanceamento.
- No início do teu turno, **canaliza 2 Fontes** desviradas. Sem terrenos
  no deck principal: sem mana screw, sem flood.
- **Virar** uma Fonte = **1 Energia** (genérica, paga qualquer custo).
- **Reciclar** uma Fonte (ela volta pro fundo do deck de Fontes) =
  **1 Evidência ◆ do Tempo dela**. Reciclar paga a cor agora, mas gasta
  tua rampa futura — é a decisão central do recurso.
- Custo escrito `3+◆◆` significa: vira 3 Fontes quaisquer **e** recicla
  2 Fontes do Tempo pedido. Custo só com número é só Energia.

### Deck: 40 singleton + Anacronismo

- **40 cartas, 1 cópia de cada** (singleton, espírito Commander/Brawl).
- Cartas dos teus 2 Tempos e neutras (§) custam o preço impresso.
- **Anacronismo**: carta fora dos teus Tempos pode entrar no deck, mas
  custa **+3 Energia e +1◆** (Evidência de qualquer um dos teus Tempos)
  pra jogar. A carta marca o Anacronismo no detalhe antes de confirmar.
- **1 Mito transformável por deck**, de um dos teus 2 Tempos.
  Anacronismo não libera Mito fora da identidade.

### Turno e fases

1. **Início** (automático): desvirar tudo → canalizar 2 Fontes →
   **comprar 1 carta em todo turno, inclusive o primeiro** (igual
   Riftbound). A compensação de quem começa é de Fonte: no turno 1 ele
   canaliza só 1 Fonte; quem vai em segundo canaliza 2 no seu primeiro
   turno (+1 Fonte relativa).
2. **Fase principal**: jogar Personagens, Relíquias, Instituições e
   Episódios; ativar habilidade/Tese; transformar Mito.
3. **Combate**: declarar atacantes (viram ao atacar) → defensor declara
   bloqueadores → **janela de resposta** (Intervenções, habilidade e
   Tese, prioridade do defensor e depois do atacante) → dano simultâneo
   (Iniciativa bate primeiro). Atacante não bloqueado causa dano igual ao
   Poder na Memória do defensor.
4. **Fase principal 2**: jogar mais cartas, inclusive combate extra onde
   o efeito permitir.
5. **Fim**: dano marcado sai das criaturas; mão máxima de 7.

Criatura que acabou de entrar tem **enjoo de convocação**: não ataca no
turno em que entra (Ímpeto ignora), mas pode bloquear.

### Tipos de carta

| Tipo | O que é |
|---|---|
| **Personagem** | Criatura com **Poder/Resistência** (ex.: 4/3). Ataca virando; dano ≥ Resistência destrói. |
| **Intervenção** | Instantânea: pode jogar na janela de resposta do combate. |
| **Episódio** | Feitiço: só na tua fase principal. |
| **Relíquia** | Permanente tipo artefato/equipamento, sem teto em campo. |
| **Instituição** | Permanente tipo encantamento. |
| **Fonte** | Recurso, do deck separado de 12. |
| **Historiador** | Fica no Gabinete, fora de campo (ver acima). |

Zonas: **grimório** (deck), **mão**, **campo**, **Fontes**,
**Arquivo** (descarte/cemitério) e **Esquecimento** (exílio).

### Mitos transformáveis

Cada deck tem **1 carta lendária transformável de 2 faces**:
**Figura → Mito**, numa **transformação única (1× na partida**, sem
estágio intermediário). Não se empilha carta da mão: a mesma permanente
vira de face, mantendo dano, marcadores e virado/desvirado.
A face **Mito é full art**.

- Transformar custa **Energia + Evidência ◆ do Tempo** e exige um
  **requisito temático** próprio de cada personagem e estágio — por
  exemplo sacrificar um Personagem, controlar uma Instituição, ou ter
  3 Personagens no Arquivo. O painel de transformação mostra custo e
  requisito com ✓/✕ antes de confirmar.
- Transformação única: 1× na partida, nunca no turno em que ela entrou;
  o Mito não transforma de novo.
- São **5 Mitos, um por Tempo**, cada um de um personagem diferente, pra
  todos rodarem entre os 10 historiadores (cada historiador escolhe entre
  os Mitos dos seus 2 Tempos):

| Tempo | Mito | Transformação única 3+◆◆ — requisito |
|---|---|---|
| Pré-História | **Luzia, Mãe das Origens** | Sacrifique outro Personagem que tu controlas |
| Antiguidade | **Alexandre Magno** | Controle 3+ Personagens |
| Idade Média | **Santa Joana** | Controle uma Instituição |
| Idade Moderna | **Leonardo, Mente Universal** | Controle uma Relíquia |
| Idade Contemporânea | **Voz das Ruas** | Controle 3+ Personagens Trabalhadores |
| Idade Contemporânea (engrenagem) | **Voz das Ruas** | Controle 3+ Trabalhadores / tenha 3+ Personagens no Arquivo |

### Palavras-chave

| Keyword | Efeito |
|---|---|
| **Ímpeto** | Pode atacar no turno em que entra. |
| **Guarda** | Atacar não vira esta criatura. |
| **Avanço** | Dano excedente do bloqueio passa pra Memória do defensor. |
| **Letal** | Qualquer dano dela destrói a criatura atingida. |
| **Elevado** | Só pode ser bloqueada por Elevado ou Alcance. |
| **Alcance** | Pode bloquear Elevado. |
| **Iniciativa** | Causa dano de combate primeiro. |
| **Baluarte** | Previne 1 de dano que seria causado a ela. |
| **Cerco** | Só pode ser bloqueada por 0 ou 2+ criaturas. |
| **Assalto N** | +N/+0 enquanto ataca. |
| **Sustento** | Dano que ela causa cura tua Memória na mesma quantidade. |
| **Perene** | Indestrutível. |
| **Anacronismo** | Carta fora dos teus Tempos: +3 Energia e +1◆ pra jogar. |

### Símbolos

| Símbolo | Significado |
|---|---|
| pip circular | Pré-História |
| pip circular | Antiguidade |
| pip circular | Idade Média |
| pip circular | Idade Moderna |
| pip circular | Idade Contemporânea |
| § | Neutra (entra em qualquer deck) |
| ◆ | Evidência do Tempo: recicle uma Fonte daquele Tempo |
| Número no custo | Energia genérica: vire Fontes quaisquer |
| ⚔ / 🛡 no selo | Poder / Resistência atual da criatura |
| ⚔ vermelho no combate | Atacante (DIRETO = vai na Memória) |
| 🛡 ciano no combate | Bloqueador, com o número do par que ele bloqueia |

## Os 10 historiadores

Todos ficam no Gabinete, fora de campo e começam com **20 de
Memória**. Os custos de habilidade e Tese variam por historiador por
balanceamento e aparecem na tela de escolha; **cada uma é 1× por turno**.

| Historiador | Tempos | Habilidade | Tese |
|---|---|---|---|
| **Mira Talha**, a Cronista da Pedra | Pré-História + Antiguidade | **Escavação** — olhe o topo do grimório; tu podes colocá-la na tua mão e descartar outra carta. | **Primeira Inscrição** — devolva um Personagem do teu Arquivo pro campo. |
| **Bento Fagulha**, o Guardião da Fogueira | Pré-História + Idade Média | **Fogueira Acesa** — um Personagem teu ganha escudo que previne os próximos 3 de dano; cada outro previne 1. | **A Noite Longa** — neste turno teus Personagens não podem ser destruídos. Compre 1 e canalize 1 Fonte. |
| **Cora Ventania**, a Cartógrafa das Origens | Pré-História + Idade Moderna | **Rota Antiga** — desvire um Personagem teu. | **Terra à Vista** — busque um Personagem com custo total 6 ou menos no grimório, ponha-o na tua mão e canalize 1 Fonte. |
| **Ravi Cinzas**, o Arqueólogo do Amanhã | Pré-História + Idade Contemporânea | **Camada por Camada** — descarte 1 carta: compre 2. | **Extinção Reversa** — devolva até 2 Personagens do teu Arquivo pro campo, virados, com 1 de dano cada. |
| **Helena Muralha**, a Arquiteta dos Reinos | Antiguidade + Idade Média | **Fundação** — tua próxima Relíquia ou Instituição neste turno custa 2 a menos. | **Cidade Eterna** — teus Personagens ganham +0/+3 até o fim do turno e escudo que previne os próximos 2 de dano de cada um. |
| **Tomás Horizonte**, o Navegador de Bibliotecas | Antiguidade + Idade Moderna | **Catálogo** — olhe as 2 cartas do topo do grimório e devolva na ordem que quiser. | **A Biblioteca Perdida** — compre 3 cartas e descarte 1. |
| **Zara Coluna**, a Voz das Ruínas | Antiguidade + Idade Contemporânea | **Discurso** — Personagem teu ganha +1/+0 até o fim do turno. | **Monumento Vivo** — desvire teus atacantes: há uma fase de combate adicional. |
| **Inês Travessia**, a Cronista das Caravelas | Idade Média + Idade Moderna | **Diário de Bordo** — teu próximo Documento (Intervenção/Episódio) neste turno custa 3 a menos. | **Novo Mundo** — canalize 2 Fontes extras, desviradas, e compre 1 carta. |
| **Caio Vitral**, o Restaurador de Catedrais | Idade Média + Idade Contemporânea | **Restauração** — um Personagem teu ganha marcador +0/+1 e escudo que previne os próximos 2 de dano. | **Luz Refeita** — compre 1, teus Personagens ganham +0/+2 até o fim do turno e escudo que previne os próximos 2 de dano de cada um, e desvire um Personagem teu. |
| **Valentina Maré-Alta**, a Senhora das Marés Longas | Idade Moderna + Idade Contemporânea | **Maré Longa** — desvire 2 Fontes tuas. | **Um Século em um Dia** — compre 3 cartas e canalize 2 Fontes extras, desviradas. |

## Desenvolvimento

- `index.html` + `js/ui.js` — board e animações (só `transform`/`opacity`,
  sem animação infinita nem canvas decorativo: nada de flicker).
- `js/motor.js` — regras, sem DOM. API e eventos em
  [`MOTOR-v2.md`](MOTOR-v2.md).
- `js/ia.js` — IA de campo aberto e bloqueadores.
- `js/pool-v2.js` — pool de cartas convertido da v1.
- QA do motor: `node testes/qa-motor.mjs` (226 passes, 0 falhas;
  simulação IA×IA terminando por nocaute).

Ressalvas do protótipo: janela de resposta única (sem pilha completa),
alvo de alguns efeitos automático no motor, e nem todo o pool foi
rerenderizado no frame novo Magic×Riftbound ainda.
