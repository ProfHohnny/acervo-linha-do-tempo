# § ACERVO: Linha do Tempo

Cardgame de historiadores, Fontes e Marcos Históricos. Tu escolhes um
historiador, ele define os 2 Tempos Históricos do teu deck, e a partida é
uma briga pra escrever a tua versão da história antes do oponente: vence
quem registrar **6 Marcos** na própria Linha do Tempo.

Não tem fraqueza entre Tempos. Personagem medieval não bate mais forte num
antigo só por ser medieval. O que separa cada Tempo é o que as cartas dele
fazem.

**[▶ Jogar agora](https://profhohnny.github.io/acervo-linha-do-tempo/)** ·
**[📜 Ver os historiadores, habilidades e Teses](historiadores.html)**

## Como jogar

Abra o `index.html` no navegador ou jogue pela
[página do GitHub Pages](https://profhohnny.github.io/acervo-linha-do-tempo/).
Escolha um dos 10 historiadores; a IA pilota outro deck. Antes de escolher,
tu podes consultar a
[página dos historiadores](historiadores.html), com Tempos, habilidade e
Tese de cada um, dentro e fora da partida.

No celular, o primeiro toque numa carta jogável lê a carta em tamanho
grande e o segundo toque joga. No computador, passar o mouse amplia a
leitura.

Esqueceu o que a habilidade do historiador faz no meio da partida? Toque
no **botão ✦ no topo da tela** ou no **retrato de um dos historiadores**.
Abre um painel com a ficha dos dois historiadores em jogo: habilidade,
Tese e se cada uma está pronta ou já foi usada. Consultar não ativa nada
nem passa o turno; feche no **✕**, tocando fora do painel ou com **Esc**.

Atalhos: **E** encerrar, **A** atacar, **H** habilidade, **T** Tese,
**M** manter a mão, **1–9** cartas da mão, **L** registro, **S** som e
**?** regras.

## Resumo das regras

- Cada jogador tem um **historiador** fora do deck, um deck principal de
  **40 cartas** e um deck separado de **12 Fontes**.
- O historiador define os **2 Tempos** do deck. Cartas neutras também podem
  entrar.
- Mão inicial de **5 cartas**, com opção de mulligan.
- Em campo ficam **1 personagem ativo** e até **3 no banco**. Só o ativo
  ataca e é o alvo normal dos ataques. Personagem não ataca no turno em
  que entra.
- **Documento** é efeito de uso único. **Relíquia** fica na mesa, no máximo
  **2** por jogador.
- A ordem do turno é: registrar Marco, se puder → desvirar tudo →
  canalizar Fontes → comprar → jogar cartas → trocar o ativo, se quiser →
  atacar uma vez → encerrar.
- Normalmente, canalize **2 Fontes** e compre **1 carta** por turno. Trocar
  o ativo custa **1 Energia**.
- Quem começa canaliza **1 Fonte** e não compra no primeiro turno. Quem
  joga em segundo canaliza **4 Fontes** no primeiro turno e recebe cartas
  extras como compensação.
- Se tu começas o turno com pelo menos **2 Marcos a menos** que o
  oponente, a **Revisão Histórica** canaliza 1 Fonte extra.

### Fontes, Energia e Evidência

Fonte é recurso e também prova do Tempo dela:

- **Canalizar** coloca Fontes do deck de Fontes na mesa, desviradas.
- **Virar** uma Fonte gera **1 Energia**, que paga o número do custo.
- **Reciclar** uma Fonte, devolvendo ela pro fundo do deck de Fontes, gera
  **1 Evidência ◆ daquele Tempo**.
- Ataque normalmente custa Evidência do Tempo do personagem.

Exemplo: `3 + ◆` pede 3 de Energia e 1 de Evidência do Tempo da carta.
`Consagração 2 + ◆◆` pede 2 de Energia e 2 de Evidência pra evoluir.

### Marco e Linha do Tempo

Cada jogador tem uma Linha do Tempo com **6 casas**: 3 de cada Tempo do
historiador, chamadas **Origem**, **Apogeu** e **Legado**.

No começo do teu turno, o personagem ativo pode virar **Marco** se ele fez
história: atacou no teu turno anterior ou sofreu dano no turno do
oponente e sobreviveu. Esse estado aparece como **FEITO**.

Registrar move o personagem pra próxima casa vazia do Tempo dele. Ele sai
da batalha pra sempre, o dano some e outro personagem do banco vira ativo.
Só dá pra registrar **1 Marco por turno**.

Fechar as 3 casas de um Tempo dispara a **Virada de Era**: compre 2 cartas
e busque no deck um personagem do outro Tempo. Completar as 6 casas vence
na hora. Também vence quem deixar o oponente sem ativo nem banco, ou quem
tiver mais Marcos quando o deck acabar.

### Evolução

Alguns personagens evoluem como memória histórica:

**Figura → Consagrado → Mito**

Só o ativo com **FEITO** evolui, pagando o custo de **Consagração**. A carta
nova entra por cima da anterior, cura 2 de dano e mantém o dano restante
marcado. Se a pilha cair, ela inteira vai pro descarte.

Limites: no máximo **2 Consagrações por jogador na partida**, só 1 Mito em
campo por jogador, e Consagrado ou Mito nunca entram direto da mão.

### Historiador: habilidade e Tese

O historiador fica na mesa como comandante:

- A **habilidade** pode ser usada 1 vez por turno. Ao usar, o botão gira,
  apaga e o historiador fica virado até o próximo turno.
- A **Tese** é o efeito grande, **1 vez por partida**.
- Os dois botões circulares usam arte própria de cada historiador: um pra
  habilidade, outro pra Tese.
- Pra reler o que cada um faz **durante a partida**, toque no **botão ✦
  no topo da tela** ou no **retrato de um dos historiadores**. O painel
  mostra habilidade e Tese dos dois, com o estado de cada uma: habilidade
  pronta ou usada neste turno, Tese pronta ou já usada. Abrir e fechar o
  painel não ativa efeito nenhum.

## Significado dos símbolos

### Símbolos dos Tempos Históricos

| Símbolo | Tempo | Cor | O que representa | Identidade no jogo |
|---|---|---|---|---|
| ✋ | Pré-História | Ocre | Mão rupestre na parede da caverna | Corpos grandes, vida alta, dano bruto e volta do descarte |
| 🏛 | Antiguidade | Dourado | Templo e coluna clássica | Exércitos, buffs em grupo e construção com Relíquias |
| 🛡 | Idade Média | Roxo | Escudo | Defesa, cura, fé e personagens caros e duros |
| 🧭 | Idade Moderna | Azul-marinho | Bússola | Navegação, compra, busca, troca de ativo e dano no banco |
| ⚙ | Idade Contemporânea | Vermelho | Engrenagem | Tecnologia, mídia, efeitos em massa e dano em área |
| § | Neutra | Cinza amarronzado | Selo do arquivo | Carta sem Tempo; pode entrar em qualquer deck |

Os símbolos dos Tempos aparecem na linha de tipo da carta, nas Fontes, na
Linha do Tempo e pintados na arte full art do historiador. Na carta do
historiador, os dois símbolos mostram os Tempos que o deck dele pode usar.

### Símbolos de custo e recurso

| Símbolo | Nome | Significado |
|---|---|---|
| `1`, `2`, `3`... | Energia | Número do custo. Pague virando essa quantidade de Fontes |
| ◆ | Evidência | Recicle 1 Fonte do Tempo da carta pra pagar cada ◆ |
| `+` | Custo somado | Junta Energia e Evidência, como em `3 + ◆` |
| ⬆ | Consagração | Custo pra evoluir Figura pra Consagrado ou Consagrado pra Mito |
| ⚡ | Energia disponível | No painel de Fontes, mostra quantas Fontes estão de pé |
| ◆ no painel de Fontes | Evidência disponível | Mostra quantas Fontes de cada Tempo estão na mesa |
| Fonte de pé | Fonte pronta | Pode ser virada pra gerar Energia ou reciclada pra gerar Evidência |
| Fonte virada | Fonte gasta | Já gerou Energia neste turno; desvira no começo do próximo |

Atenção: o **◆ do custo** é Evidência. O **◆ pequeno na linha de tipo** é
raridade. O contexto manda.

### Símbolos da carta

| Símbolo ou marca | Significado |
|---|---|
| Número no canto superior | Custo total da carta |
| Símbolo do Tempo + nome do Tempo | Tempo Histórico da carta |
| Personagem | Fica em campo, tem Vida, ataque e pode virar Marco |
| Documento | Efeito único; depois de resolver, vai pro descarte |
| Relíquia | Carta de apoio que fica na mesa |
| Figura | Primeiro estágio de uma linha de evolução |
| Consagrado | Segundo estágio; evolui da Figura |
| Mito | Terceiro e último estágio; evolui do Consagrado |
| Avulso | Personagem fora de uma linha de evolução |
| Número de Vida | Quanto de dano o personagem aguenta antes do nocaute |
| Vida atual/total | Vida restante e Vida máxima do personagem em campo |
| `−2`, `−3`... | Dano já marcado no personagem |
| Nome do ataque + custo | Ataque do personagem e Evidência necessária pra usar |
| “X de dano” | Dano que o ataque causa |
| Data no rodapé | Data histórica ou aproximada do personagem, documento ou relíquia |
| `c.` antes da data | “Circa”: data aproximada |
| `a.C.` | Antes de Cristo |

### Raridade

O losango **◆** na linha de tipo muda de cor conforme a raridade:

| Cor do losango | Raridade |
|---|---|
| Marrom apagado | Comum |
| Azul acinzentado | Incomum |
| Dourado | Rara |
| Vermelho de cera | Mítica |

Raridade não é força automática nem custo. Ela só indica o quanto a carta é
especial dentro da coleção.

### Símbolos da mesa e da partida

| Símbolo | Significado |
|---|---|
| § | Selo do Acervo; também marca casa de Marco preenchida e carta neutra |
| `0/6` até `6/6` | Quantos Marcos o jogador já registrou |
| Origem | Primeira casa de um Tempo na Linha do Tempo |
| Apogeu | Segunda casa de um Tempo |
| Legado | Terceira casa de um Tempo |
| Casa vazia | Ainda falta registrar um Marco daquele Tempo |
| Casa com § e nome | Marco já registrado naquela casa |
| VIRADA | As 3 casas daquele Tempo foram fechadas e a Virada de Era aconteceu |
| ✦ no topo da tela | Abre as fichas dos dois historiadores da partida, com habilidade, Tese e estado de cada uma; na trilha, ✦ separa os dois Tempos |
| Arte circular da esquerda | Botão da habilidade do historiador |
| Arte circular da direita | Botão da Tese do historiador |
| Botão aceso | Habilidade ou Tese pronta pra usar |
| Botão cinza e virado | Habilidade usada neste turno ou Tese já usada na partida |
| ⚑ FEITO | O ativo fez história e pode registrar Marco ou evoluir |
| ⚔️ | Atacar ou guardar o personagem lutando em vez de registrar Marco |
| 📜 | Registrar Marco ou abrir o registro da partida |
| ✨ | Evolução aconteceu |
| Pilha com § | Deck principal |
| Pilha com ◆ | Deck de Fontes |
| Pilha com carta virada pra cima | Descarte público; clique pra ver todas as cartas descartadas |
| Número sobre a pilha | Quantidade de cartas naquela pilha |

## Os 10 historiadores

A ficha completa de cada historiador, com retrato, Tempos, habilidade e
Tese, fica na **[página dos historiadores](historiadores.html)**. No jogo,
o mesmo link aparece na tela de título e no menu superior.

| Historiador | Tempos | Ideia do deck |
|---|---|---|
| Mira Talha, a Cronista da Pedra | ✋ Pré-História + 🏛 Antiguidade | Corpos grandes, cura e segunda chance |
| Bento Fagulha, o Guardião da Fogueira | ✋ Pré-História + 🛡 Idade Média | Vida alta, cura e proteção |
| Cora Ventania, a Cartógrafa das Origens | ✋ Pré-História + 🧭 Idade Moderna | Mobilidade e troca de ativo |
| Ravi Cinzas, o Arqueólogo do Amanhã | ✋ Pré-História + ⚙ Idade Contemporânea | Descarte como recurso |
| Helena Muralha, a Arquiteta dos Reinos | 🏛 Antiguidade + 🛡 Idade Média | Relíquias e ativo-fortaleza |
| Tomás Horizonte, o Navegador de Bibliotecas | 🏛 Antiguidade + 🧭 Idade Moderna | Controle de mão e do topo do deck |
| Zara Coluna, a Voz das Ruínas | 🏛 Antiguidade + ⚙ Idade Contemporânea | Dano alto e pressão |
| Inês Travessia, a Cronista das Caravelas | 🛡 Idade Média + 🧭 Idade Moderna | Aceleração de recurso e Documentos |
| Caio Vitral, o Restaurador de Catedrais | 🛡 Idade Média + ⚙ Idade Contemporânea | Cura, Vida extra e manutenção do banco |
| Valentina Maré-Alta, a Senhora das Marés Longas | 🧭 Idade Moderna + ⚙ Idade Contemporânea | Recurso, compra e mobilidade |

## Desenvolvimento

O jogo é HTML, CSS e JavaScript, sem etapa de build. O motor de regras fica
separado da interface e roda também nos testes em Node.

```bash
node testes/qa.mjs
```

O QA roda partidas IA contra IA e confere a estrutura do jogo.

## Créditos de assets

Texturas, sons e modelos 3D públicos usados no board são CC0, com fontes e
crivo registrados nos arquivos de crédito dentro das pastas `audio/`,
`img/texturas/` e `modelos3d/`.

---

*Quem registra 6 Marcos escreve a história. O outro vira nota de rodapé.*
