# Acervo v2 — API do motor (frente 1/5)

Arquivos: `js/pool-v2.js` (62 cartas de `cartas-v2.csv`), `js/motor.js`,
`js/ia.js`, `testes/qa-motor.mjs` (226 passes, 0 falhas; simulação 60
partidas IA×IA: 59 nocautes, ~12,9 turnos).

## Regras implementadas (decisões do Hohnny, 16/12/2026)

- **Historiador NÃO entra em campo.** Fica no Gabinete com os 2 Tempos.
  Habilidade: 1 Energia, **1x por turno**. Tese: 3 Energia + 1◆ de cada
  Tempo, **1x por turno** (não é mais 1x por partida). Ambos usáveis na
  fase principal e na janela de resposta.
- **Vitória por nocaute**: vida **20**; dano não bloqueado baixa a vida.
  Deck-out também perde. Sem Marco.
- **Deck 40 singleton** (1 cópia), **1 Mito transformável por deck**
  (linha Alexandre/Joana/Operária, prefere Tempo do historiador),
  faces de Transformação fora do deck.
- **Fontes Riftbound**: deck separado de 12 (6/6), canaliza **2/turno**
  desviradas; virar = 1 Energia; reciclar (fundo do deck de Fontes) =
  1 Evidência ◆ do Tempo. Custo `3+◆◆` = vira 3, recicla 2 do Tempo.
- **Campo aberto** Poder/Resistência, sem teto. Fases: início automático
  (desvirar → canalizar 2 → comprar; quem começa não compra no turno 1)
  → `principal` → declarar atacantes → `bloqueadores` (defensor) →
  `resposta` (prioridade defensor, depois atacante; Intervenções,
  habilidade e Tese) → dano simultâneo (Iniciativa primeiro) →
  `principal2` → fim (dano limpa, mão máx. 7).
- **Anacronismo**: carta fora dos 2 Tempos entra no deck (singleton de 40
  exige, pool próprio tem ~27) e custa **+2 Energia e +1◆** qualquer.
  `custoDe()` devolve `{custo, anacronismo, desconto}` pra UI marcar.
- **Transformação**: custo da carta + requisito. Padrão: marcador de
  **Feito** (atacou/bloqueou e sobreviveu). Se os dados trouxerem
  `carta.transformacao = {custo, requisito:{tipo, quantidade}}`, o motor
  aceita `feito`, `sacrificio`, `instituicao` (ter Instituição em campo)
  e `arquivo-criaturas` (N Personagens no Arquivo).
- Keywords: Ímpeto, Guarda, Avanço, Letal, Elevado, Alcance, Iniciativa,
  Baluarte (−1 dano), Cerco (0 ou 2+ bloqueadores), Assalto N, Sustento,
  Intocável (texto), Perene, Presságio (evento `olhar-topo`).
- Efeitos de entrada/documento das 62 cartas implementados por nome.
  Adaptações sem Marco: Fonte Falsa devolve permanente pra mão;
  Revisionismo exila carta do Arquivo e compra 1.

## Uso

```js
const jogo = AcervoMotorV2.criarJogo("mira", {
  oponente: "valentina", seed: 123,           // seed opcional
  aoMudar: () => render(),
  aoEvento: (tipo, dados) => animar(tipo, dados)
});
jogo.manterMao();            // ou jogo.mulligan() antes
jogo.jogarCarta(idx, "voce", alvoUid?);
jogo.ativarHabilidade("voce", alvoUid?);
jogo.ativarTese("voce", alvoUid?);
jogo.transformar(uid, "voce", sacrificioUid?);
jogo.declararAtacantes([uid, ...]);          // [] pula combate
jogo.declararBloqueadores({ [atkUid]: [blkUid, ...] });
jogo.passarPrioridade();                      // resposta: defensor→atacante→dano
jogo.avancarFase(); jogo.encerrarTurno();
jogo.acoesLegais("voce");    // {cartasJogaveis, atacantes, habilidade, tese, transformar}
jogo.podeJogar(jogador, idx); jogo.podeAtivar(jogador, "habilidade"|"tese");
jogo.podeAtacar(perm); jogo.bloqueadoresLegais(atkUid);
jogo.poderDe(perm); jogo.resistenciaDe(perm); jogo.keywordsDe(perm);
jogo.custoDe(jogador, nome); jogo.custoHabilidade(j); jogo.custoTese(j);
```

Estado `jogo.estado`: `{turno, fase, atual, prioridade, atacantes,
bloqueios, log[], fim, jogadores:{voce, ia}}`. Jogador: `{id, historiador,
vida, mao[{uid,nome}], deck, arquivo, campo[perm], fontes[{uid,tempo,
virada}], fontesDeck, habUsada, teseUsada}`. Permanente: `{uid, nome,
nomeBase, dono, virada, dano, feito, entrouTurno, atacando, bloqueando}`.

## Eventos (animação: quem ataca / quem bloqueia)

`turno, fase, canalizar, comprar, descartar, virar-fonte, reciclar-fonte,
jogar{anacronismo}, entrar, habilidade-carta, habilidade, tese, transformar,
sacrificio, atacar{atacante,nome,alvo,poder}, bloquear{bloqueador,nome,
atacante,atacanteNome}, dano{alvo,quantidade,fonte}, dano-jogador,
cura, cura-jogador, destruida, devolver-mao, virar-criatura, desvirar,
buff, ganha-keyword, olhar-topo, revelar-mao, vitoria, log`.

## IA (`js/ia.js`)

`AcervoIAV2.jogarTurno(jogo,"ia")` joga principal + declara atacantes e
para em `bloqueadores` pro humano defender; depois da resposta,
`continuarPosCombate(jogo,"ia")`. `declararBloqueios(jogo,"ia")` e
`responder(jogo,"ia")` (joga Intervenção pra matar atacante, passa a
prioridade). Heurística: curva/valor, ataque favorável ou letal, bloqueio
pra não morrer/troca boa, Tese com fôlego de Fontes.

## Ressalvas

- Sem pilha completa: resposta é janela única defensor→atacante.
- Alvo automático quando `alvoUid` não vem (maior Poder inimigo etc.).
- Balanceamento é ponto de partida: simulação IA×IA 30×30 em 60 partidas,
  mas espelho de heurística não é playtest humano.
