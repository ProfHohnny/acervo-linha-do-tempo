# Acervo v2 — API do motor (frente 1/5)

Arquivos: `js/pool-v2.js` (128 cartas geradas por `../gerar_cartas_v2.py`
a partir da fonte canônica; `../cartas-v2.csv` é a mesma lista), `js/motor.js`,
`js/ia.js`, `testes/qa-motor.mjs` e `testes/qa-cartas-v2.mjs` (carta a carta).

## Regras implementadas (decisões do Hohnny, 16/12/2026)

- **Historiador NÃO entra em campo.** Fica no Gabinete com os 2 Tempos.
  Habilidade: 1 Energia, **1x por turno**. Tese: 3 Energia + 1◆ de cada
  Tempo, **1x por turno** (não é mais 1x por partida). Ambos usáveis na
  fase principal e na janela de resposta.
- **Vitória por nocaute**: **todos os historiadores começam com 20 de
  Memória**, sem exceção. Balanceamento não usa mais vida inicial:
  fica em cartas, custos de habilidade/Tese e total de Fontes.
  Dano não bloqueado baixa a Memória. Deck-out também perde. Sem Marco.
- **Deck 40 singleton** (1 cópia), **1 Mito transformável por deck**:
  1 linha por Tempo (Luzia, Alexandre, Joana, Leonardo, Voz das Ruas),
  obrigatoriamente de um Tempo do historiador; `montarDeck(chave, mitoId)`
  aceita a escolha (`luzia|alexandre|joana|leonardo|voz-das-ruas`) e sem
  escolha alterna entre os 2 Tempos pra rodar os 5. Faces fora do deck.
  Seleção do resto por curva/tipo (próprio > neutra > anacronismo).
- **Fontes Riftbound**: deck separado de 12 (6/6), canaliza **2/turno**
  desviradas; virar = 1 Energia; reciclar (fundo do deck de Fontes) =
  1 Evidência ◆ do Tempo. Custo `3+◆◆` = vira 3, recicla 2 do Tempo.
  Compensação: quem começa canaliza só **1 Fonte** no 1º turno, mas
  **compra 1 em todo turno, inclusive o primeiro** (Riftbound 1v1:
  quem vai em segundo canaliza +1 Fonte relativa). Mão inicial de **4**
  com mulligan de Londres (compra 4 de novo, 1 pro fundo por mulligan,
  teto 3; IA mulliga 1x se a mão não tem jogada cedo).
- **Campo aberto** Poder/Resistência, sem teto. Fases: início automático
  (desvirar → canalizar 2 → comprar 1, inclusive no turno 1)
  → `principal` → declarar atacantes → `bloqueadores` (defensor) →
  `resposta` (prioridade defensor, depois atacante; Intervenções,
  habilidade e Tese) → dano simultâneo (Iniciativa primeiro) →
  `principal2` → fim (dano limpa, mão máx. 7).
- **Anacronismo**: carta fora dos 2 Tempos entra no deck (singleton de 40
  exige, pool próprio tem ~27) e custa **+3 Energia e +1◆** qualquer.
  `custoDe()` devolve `{custo, anacronismo, desconto}` pra UI marcar.
- **Transformação ÚNICA Figura→Mito** (sem intermediário):
  custo **3+◆◆** + requisito temático da Figura
  (`carta.transformacao = {custo, requisito:{tipo, quantidade, texto}}`),
  1x na partida por carta (`perm.transformacoes >= 1` trava; a face Mito
  não tem `transforma_em`), nunca no turno em que entrou, só na principal.
  Pool: 123 cartas (118 conjuráveis + 5 faces Mito full art).
  Tipos: `sacrificar_personagem`, `sacrificar_instituicao`,
  `controlar_instituicao`, `controlar_reliquia`,
  `controlar_personagens_min`, `controlar_trabalhadores_min`,
  `controlar_nao_personagens_min`, `arquivo_personagens_min`,
  `dano_combate_jogador_neste_turno`. Sacrifício é custo adicional
  (`transformar(uid, jogador, sacrificioUid?)`). Dano/virado se mantêm;
  sair de campo reseta pra Figura. `infoTransformacao(perm)` devolve
  `{para, custo, custoTexto, requisito}` e `requisitoAtendido(jogador, perm)`
  separa requisito de custo pra UI montar o checklist.
- Keywords todas implementadas: Ímpeto, Guarda, Avanço, Letal, Elevado,
  Alcance, Iniciativa, Baluarte (−1 dano de cada fonte), Cerco (0 ou 2+
  bloqueadores), Assalto N, Sustento, Intocável (oponente não mira),
  Perene (não morre por dano) e Presságio (olha o topo e escolhe manter
  ou mandar pro fundo, na ordem que quiser).
- **Efeito é dado, não código por nome**: cada carta traz `efeito`
  estruturado (`{quando, acao, ...}`) e o motor tem um interpretador
  único (`executarEfeito`); ação desconhecida lança erro e o QA pega.
  Nenhum texto cita ativo/banco/Marco — Fonte Falsa devolve permanente
  pra mão, Revisionismo exila do Arquivo e compra, Rádio compra ao
  transformar, Mosqueteiro causa 1 ao atacar, Amelia concede Ímpeto a
  Elevado. Regra da lenda implementada.

## Uso

```js
const jogo = AcervoMotorV2.criarJogo("mira", {
  oponente: "valentina", seed: 123,           // seed opcional
  escolhaManual: true, alvoPendente: true,    // humano escolhe topo/busca/alvo
  aoMudar: () => render(),
  aoEvento: (tipo, dados) => animar(tipo, dados)
});
jogo.mulligan();             // Londres mão de 4: embaralha e compra 4 de novo (máx. 3)
jogo.manterMao([0, 2]);      // índices escolhidos p/ fundo do grimório (= nº de mulligans)
jogo.jogarCarta(idx, "voce", alvoUid?);
jogo.ativarHabilidade("voce", alvoUid?);
jogo.ativarTese("voce", alvoUid?);
jogo.transformar(uid, "voce", sacrificioUid?);
jogo.declararAtacantes([uid, ...]);          // [] pula combate
jogo.declararBloqueadores({ [atkUid]: [blkUid, ...] });
jogo.passarPrioridade();                      // resposta: defensor→atacante→dano
jogo.avancarFase(); jogo.encerrarTurno();
jogo.resolverEscolha(resposta); // topo/busca/revelar: ver abaixo
jogo.resolverPendente(alvoUidOuNull); // alvo de trigger/carta
jogo.acoesLegais("voce");    // {cartasJogaveis, atacantes, habilidade, tese, transformar}
jogo.podeJogar(jogador, idx); jogo.podeAtivar(jogador, "habilidade"|"tese");
jogo.podeAtacar(perm); jogo.bloqueadoresLegais(atkUid);
jogo.poderDe(perm); jogo.resistenciaDe(perm); jogo.keywordsDe(perm);
jogo.custoDe(jogador, nome); jogo.custoHabilidade(j); jogo.custoTese(j);
```

**Escolhas de topo/busca/revelar** (`hooks.escolhaManual`, ligado na UI):
Presságio, Catálogo do Tomás, Escavação da Mira, buscar no grimório
(Leonardo, Tese da Cora e ações `buscar*`) e revelar a mão da oponente
pausam o efeito em `estado.escolhaPendente`
(`{id, tipo: pressagio|escavacao|buscar|revelar-mao, titulo, instrucao,
cartas|opcoes, permitirFundo?, mao?}`), bloqueiam as demais ações e só
continuam (gatilhos seguintes incluídos) após
`jogo.resolverEscolha({id, topo:[uid...], fundo:[uid...]})` /
`{id, acao:"topo"|"mao", descartarUid}` / `{id, uid|null}` / `{id}`.
Buscar embaralha o grimório mesmo se não buscar nada. Sem o hook
(IA/simulação), a escolha resolve automaticamente na hora.

Estado `jogo.estado`: `{turno, fase, atual, prioridade, atacantes,
bloqueios, escolhaPendente, pendentes, log[], fim, jogadores:{voce, ia}}`. Jogador: `{id, historiador,
vida, mao[{uid,nome}], deck, arquivo, campo[perm], fontes[{uid,tempo,
virada}], fontesDeck, habUsada, teseUsada}`. Permanente: `{uid, nome,
nomeBase, dono, virada, dano, feito, entrouTurno, atacando, bloqueando}`.

## Eventos (animação: quem ataca / quem bloqueia)

`turno, fase, canalizar, comprar, descartar, virar-fonte, reciclar-fonte,
jogar{anacronismo}, entrar, habilidade-carta, habilidade, tese, transformar,
sacrificio, atacar{atacante,nome,alvo,poder}, bloquear{bloqueador,nome,
atacante,atacanteNome}, dano{alvo,quantidade,fonte}, dano-jogador,
cura, cura-jogador, destruida, devolver-mao, virar-criatura, desvirar,
buff, ganha-keyword, olhar-topo, pressagio, revelar-mao, buscar,
escolha-pendente, escolha-resolvida, pressagio-resolvido,
olhar-topo-resolvido, buscar-resolvido, embaralhar-grimorio,
alvo-pendente, alvo-resolvido, vitoria, log`.

## IA (`js/ia.js`)

`AcervoIAV2.jogarTurno(jogo,"ia")` joga principal + declara atacantes e
para em `bloqueadores` pro humano defender; depois da resposta,
`continuarPosCombate(jogo,"ia")`. `declararBloqueios(jogo,"ia")` e
`responder(jogo,"ia")` (joga Intervenção pra matar atacante, passa a
prioridade). Heurística: curva/valor, ataque favorável ou letal, bloqueio
pra não morrer/troca boa, Tese com fôlego de Fontes.

## Ressalvas

- Sem pilha completa: resposta é janela única defensor→atacante.
- Na UI humana, alvo/topo/busca nunca resolvem sozinhos: viram escolha
  pendente clicável. Alvo automático é só da IA/simulação.
- Balanceamento é ponto de partida: simulação IA×IA 30×30 em 60 partidas,
  mas espelho de heurística não é playtest humano.

## Balanceamento 16/12/2026 (agente 3/5)
Simulação IA×IA matriz completa, 1.800 jogos (2 sementes × 900): faixa
46,7–54,2% por historiador; Ravi 51,1%, Zara 48,1%, Cora 54,2%.
Alavancas: custos individuais de habilidade/Tese, Anacronismo +3 Energia
e +1◆, splash concentrado num Tempo, Cora com 10 Fontes, Caio com 14,
Bento com 19 de vida. Identidade: pool singleton atual só tem ~24 cartas
próprias+neutras por par, então deck de 40 carrega zero anacronismo (pool 22/Tempo + 8 neutras);
reduzir isso de verdade exige expandir o pool por Tempo.

## Arquétipos por temporalidade (16/12/2026, agente 4/5)

Nem todo deck é Aggro. Cada Tempo tem dois planos, no espírito do Magic,
e cada historiador mistura os seus dois Tempos com curva, tetos de tipo
e tags próprios no `montarDeck` (`ARQUETIPOS` no motor — o que fica de
fora do deck é o que separa os planos):

| Tempo | Arquétipos | Motores no pool |
|---|---|---|
| Pré-História | Ramp/Stompy · Aristocrata do sacrifício | Coletora/Ritual canalizam Fonte extra; Tecelã faz ficha; Anciã sacrifica e drena; Xamã/Totem drenam quando algo teu morre |
| Antiguidade | Control · Tron de monumentos | compra/descarte da mão alheia; Coluna/Aqueduto/Vitral: 3+ monumentos = time maior |
| Idade Média | Aristocrata de fichas · Control | Curandeira/Menestrel/Mosteiro fazem fichas; Abadessa drena na morte; Bula Papal varre 3 em todos |
| Idade Moderna | Tempo · Combo/Tron de artefatos | evasivos e truques baratos; Leonardo busca Relíquia, Relojoeira desvira Fonte, descontos de documento/artefato |
| Idade Contemporânea | Aggro/Burn · Aristocrata da greve | curva baixa, Ímpeto/Elevado, burn direto; Metalúrgica faz ficha Trabalhador, Líder drena na morte, Greve Geral trava a mesa |

Decks: Mira Ramp/Stompy-Control, Bento Aristocrata de fichas, Cora
Tempo/Ramp, Ravi Aristocrata/Reanimator, Helena Tron-Control, Tomás
Control/Combo (mais documentos, custo médio alto), Zara Aggro/Burn
(custo médio mais baixo), Inês Tempo fichas/artefatos, Caio
Aristocrata/Control greve, Valentina Tempo/Burn/Combo. Fichas usam
corpo/arte de Personagem pequeno do Tempo e somem ao morrer (não vão
pro Arquivo). Ações novas do interpretador: `canalizar-extra`,
`desvirar-fontes`, `ficha`, `sacrificar-drenar`, `drenar`,
`dano-todos`, estático `tron` e gatilho `gatilho-morte`.
