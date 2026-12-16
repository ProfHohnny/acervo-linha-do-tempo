/* § ACERVO v2 — IA (campo aberto, bloqueadores, Gabinete).
   Decisão síncrona, execução em PASSOS: cada ação (jogar carta,
   transformar, habilidade, outlet, declarar atacantes, Tese) é um
   yield de gerador. A API síncrona (jogarTurno etc.) drena os passos
   de uma vez — simulação/QA intactos. A UI usa as versões *Pausado
   com uma pausa entre passos pra dar tempo de ler a notificação e
   ver o board mudar ação por ação, sem o turno inteiro explodir
   numa rajada de eventos de uma vez (Hohnny 16/12).
   Uso: AcervoIAV2.jogarTurno(jogo, "ia") quando fase principal da IA;
   AcervoIAV2.declararBloqueios(jogo, "ia") na fase de bloqueadores;
   AcervoIAV2.responder(jogo, "ia") na janela de resposta (passa sozinha). */
(function (global) {
"use strict";

function criaturas(jogo, jogador) {
  return jogador.campo.filter(p => jogo.cartaDe(p.nome).tipo_v2 === "Personagem");
}
function valorCarta(jogo, nome) {
  const c = jogo.cartaDe(nome);
  let v = (c.poder || 0) * 2 + (c.resistencia || 0);
  if (c.tipo_v2 === "Personagem") v += 4;
  if (["Relíquia", "Instituição"].includes(c.tipo_v2)) v += 5;
  if (c.transforma_em) v += 6;
  /* motores de arquétipo valem mais que o corpo: rampa, ficha,
     pagador de morte, tron e compra são o plano, não enfeite */
  const a = (c.efeito || {}).acao || "";
  if (["canalizar-extra","ficha","fichas","comprar","loot","tron"].includes(a)) v += 5;
  if ((c.efeito || {}).quando === "gatilho-morte") v += 6;
  if (a === "dano-todos" || a === "virar-todos-oponente") v += 2;
  return v;
}
const danoDaCarta = c => c.efeito && c.efeito.acao === "dano-qualquer"
  ? (c.efeito.quantidade || 0) : 0;
/* Alvo da IA: mesma especificação/opções do motor que a mira humana
   usa — proteger/marcador/desvirar/sacrificar miram o lado certo,
   devolver mira permanente (não só Personagem), Intocável fora. */
function escolherAlvo(jogo, jogador, efeito, fonteUid) {
  if (!efeito || !jogo.especificacaoAlvo(efeito)) return null;
  return jogo.escolhaAutomaticaAlvo(jogador.id, efeito, fonteUid ?? null);
}
function alvoPoder(jogo, jogador, tipo) {
  const proprias = criaturas(jogo, jogador);
  const forte = lista => [...lista].sort((a, b) => jogo.poderDe(b) - jogo.poderDe(a))[0];
  if (tipo === "habilidade") {
    if (["bento", "zara", "caio"].includes(jogador.historiador))
      return (forte(proprias) || {}).uid ?? null;
    if (jogador.historiador === "cora")
      return (forte(proprias.filter(p => p.virada && jogo.poderDe(p) <= 3)) || {}).uid ?? null;
  }
  if (tipo === "tese" && jogador.historiador === "caio")
    return (forte(proprias.filter(p => p.virada)) || {}).uid ?? null;
  return null;
}

/* Plano por Tempo (1 arquétipo por cor, Hohnny 16/12): o historiador
   mistura os 2 Tempos, e a IA pilota o plano — não é todo deck aggro.
   aggro: curva baixa, ataca sempre, burn na cara, quase não bloqueia.
   control: segura remoção/varredura, bloqueia, só ataca com vantagem,
     ganha no fim. ramp: rampa primeiro, segura o início, desce grande.
   aristocrata: ficha é moeda — ataca/bloqueia com a pequena, protege
     o pagador de morte. combo: monta peças (Relíquia/Instituição/
     desconto/compra), segura o payoff até a máquina fechar. */
const PLANO_TEMPO = {
  "Pré-História": "ramp", "Antiguidade": "control",
  "Idade Média": "aristocrata", "Idade Moderna": "combo",
  "Idade Contemporânea": "aggro"
};
const TEMPOS_HIST = {
  mira:["Pré-História","Antiguidade"], bento:["Pré-História","Idade Média"],
  cora:["Pré-História","Idade Moderna"], ravi:["Pré-História","Idade Contemporânea"],
  helena:["Antiguidade","Idade Média"], tomas:["Antiguidade","Idade Moderna"],
  zara:["Antiguidade","Idade Contemporânea"], ines:["Idade Média","Idade Moderna"],
  caio:["Idade Média","Idade Contemporânea"], valentina:["Idade Moderna","Idade Contemporânea"]
};
function plano(jogador) {
  const planos = (TEMPOS_HIST[jogador.historiador] || []).map(t => PLANO_TEMPO[t]);
  const tem = x => planos.includes(x);
  return { planos, aggro: tem("aggro"), control: tem("control"),
    ramp: tem("ramp"), aristocrata: tem("aristocrata"), combo: tem("combo"),
    /* agressão 0..2: aggro puro ataca com tudo; control/ramp seguram */
    agressao: (tem("aggro") ? 2 : 0) + (tem("aristocrata") ? 1 : 0) -
      (tem("control") ? 1 : 0) - (tem("ramp") ? 1 : 0) - (tem("combo") ? 1 : 0) };
}
const ehPagador = (jogo, p) =>
  (jogo.cartaDe(p.nome).efeito || {}).quando === "gatilho-morte";
const ehMotor = (jogo, p) => ehPagador(jogo, p) ||
  ["canalizar-extra","ficha","fichas","tron"].includes((jogo.cartaDe(p.nome).efeito || {}).acao);

const aguardandoHumano = jogo =>
  !!(jogo.estado.pendente || jogo.estado.escolhaPendente);

function* jogarCartasPassos(jogo, jogador) {
  let jogou = true, guarda = 0;
  while (jogou && guarda++ < 12 && !jogo.estado.fim) {
    jogou = false;
    const legais = jogo.acoesLegais(jogador.id).cartasJogaveis;
    if (!legais.length) break;
    const opp = jogo.estado.jogadores[jogador.id === "voce" ? "ia" : "voce"];
    /* dano direto letal primeiro (qualquer burn, pelo efeito) */
    let idx = legais.find(i => {
      const c = jogo.cartaDe(jogador.mao[i].nome);
      return danoDaCarta(c) > 0 && opp.vida <= danoDaCarta(c);
    });
    /* control não varre a própria mesa: wrath/greve só com mesa
       oponente maior (ou pra não morrer) */
    const mesaMinha = criaturas(jogo, jogador).length;
    const mesaOpp = criaturas(jogo, opp).length;
    const seguravel = i => {
      const a = (jogo.cartaDe(jogador.mao[i].nome).efeito || {}).acao;
      if (a === "dano-todos") return mesaOpp >= 3 && mesaOpp > mesaMinha;
      if (a === "virar-todos-oponente") return mesaOpp >= 3;
      return true;
    };
    if (idx == null) {
      const pl = plano(jogador);
      const candidatas = legais.filter(seguravel).filter(i => {
        const c = jogo.cartaDe(jogador.mao[i].nome), a = (c.efeito || {}).acao;
        /* control guarda remoção pra ameaça de verdade; aggro guarda
           burn pra cara (só gasta em criatura se ela trava o relógio) */
        if (pl.control && !pl.aggro && a === "dano-qualquer" &&
            !criaturas(jogo, opp).some(p => jogo.poderDe(p) >= 3 &&
              jogo.resistenciaDe(p) - p.dano <= danoDaCarta(c))) return false;
        if (pl.aggro && a === "dano-qualquer" && c.tipo_v2 !== "Personagem" &&
            opp.vida > 10 && jogo.estado.turno < 6) return false;
        /* deck de 40 + mão de 4: comprar sem fechar é deck-out —
           control segura draw com mão cheia e grimório curto */
        if (["comprar","loot"].includes(a) && jogador.deck.length <= 8 &&
            jogador.mao.length >= 5) return false;
        /* combo não desce payoff caro sem peça montada se ainda tem
           peça barata pra montar */
        return true;
      });
      if (!candidatas.length) break;
      const prioridade = i => {
        const c = jogo.cartaDe(jogador.mao[i].nome), a = (c.efeito || {}).acao;
        let v = valorCarta(jogo, c.nome);
        if (pl.ramp && a === "canalizar-extra") v += 30;      /* rampa primeiro */
        if (pl.combo && ["Relíquia","Instituição"].includes(c.tipo_v2)) v += 20;
        if (pl.combo && ["comprar","loot","pressagio"].includes(a)) v += 12;
        if (pl.aristocrata && ["ficha","fichas"].includes(a)) v += 20;
        if (pl.aristocrata && (c.efeito || {}).quando === "gatilho-morte") v += 18;
        if (pl.control && ["comprar","loot"].includes(a)) v += 14;
        if (pl.aggro && c.tipo_v2 === "Personagem") v += 20 - custoTotalCarta(jogo, c.nome) * 3;
        if (pl.aggro && a === "buff-time") v += criaturas(jogo, jogador).length >= 3 ? 25 : -25;
        return v;
      };
      idx = candidatas.sort((a, b) => prioridade(b) - prioridade(a))[0];
    }
    const nome = jogador.mao[idx].nome;
    const efeito = jogo.cartaDe(nome).efeito;
    /* Documento mira antes; ETB/trigger resolve no motor já com a
       carta em campo (pode mirar ela mesma quando o texto permite). */
    let alvo = efeito && efeito.quando === "conjurar"
      ? escolherAlvo(jogo, jogador, efeito) : null;
    if (efeito && efeito.acao === "dano-qualquer" && plano(jogador).aggro &&
        opp.vida <= danoDaCarta(jogo.cartaDe(nome)) + 7)
      alvo = "memoria-" + opp.id; /* burn fecha o relógio, não troca */

    if (jogo.jogarCarta(idx, jogador.id, alvo)) jogou = true;
    if (jogou) yield { acao: "jogar", nome }; /* pausa de leitura entre cartas */
    if (aguardandoHumano(jogo)) break; /* trigger teu pausou: UI espera */
  }
}
function jogarCartas(jogo, jogador) {
  for (const _ of jogarCartasPassos(jogo, jogador)) { /* drena síncrono */ }
}

function decidirAtacantes(jogo, jogador) {
  const opp = jogo.estado.jogadores[jogador.id === "voce" ? "ia" : "voce"];
  const pl = plano(jogador);
  const bloqueadores = criaturas(jogo, opp).filter(p => !p.virada);
  const prontos = criaturas(jogo, jogador).filter(p => jogo.podeAtacar(p));
  const poderTotal = prontos.reduce((s, p) => s + jogo.poderDe(p), 0);
  if (poderTotal >= opp.vida) return prontos.map(p => p.uid); /* letal: tudo */
  const maquinaMontada = jogador.campo.filter(p =>
    jogo.cartaDe(p.nome).tipo_v2 !== "Personagem").length >= 3;
  return prontos.filter(p => {
    const legais = bloqueadores.filter(b =>
      !jogo.keywordsDe(p).some(k => k.startsWith("Elevado")) ||
      jogo.keywordsDe(b).some(k => k.startsWith("Elevado") || k.startsWith("Alcance")));
    if (!legais.length) return true;               /* dano grátis: todo plano */
    const melhorBloqueio = Math.max(...legais.map(b => jogo.poderDe(b)));
    const mataBloqueador = legais.some(b => jogo.poderDe(p) >= jogo.resistenciaDe(b) - b.dano);
    const sobrevive = jogo.resistenciaDe(p) - p.dano > melhorBloqueio;
    if (pl.aggro && pl.agressao >= 1) return true;  /* aggro: relógio, troca vale */
    if (pl.aristocrata && (p.ficha || jogo.poderDe(p) <= 2) && !ehPagador(jogo, p))
      return true;                                  /* ficha é moeda de morte */
    if (ehMotor(jogo, p) && !pl.aggro) return sobrevive; /* protege o motor */
    if (pl.combo && !maquinaMontada && jogo.estado.turno < 7)
      return sobrevive && mataBloqueador;           /* monta antes de bater */
    if (pl.control || pl.ramp) {
      /* virar a esquina: control que nunca ataca não fecha — tarde,
         com mesa maior ou máquina montada, o relógio é dele */
      const esquina = jogo.estado.turno >= 8 || maquinaMontada ||
        criaturas(jogo, jogador).length > criaturas(jogo, opp).length;
      if (esquina && jogo.poderDe(p) >= 2 &&
          (sobrevive || mataBloqueador || jogo.resistenciaDe(p) >= 5 || opp.vida <= 10))
        return true;
      return sobrevive || (mataBloqueador && jogo.poderDe(p) >= 4) || opp.vida <= 6;
    }
    return sobrevive || mataBloqueador && jogo.poderDe(p) >= 3 || opp.vida <= 8;
  }).map(p => p.uid);
}

function declararBloqueios(jogo, jogadorId) {
  const G = jogo.estado;
  const jogador = G.jogadores[jogadorId];
  const atacantes = G.atacantes.map(uid =>
    G.jogadores[G.atual].campo.find(p => p.uid === uid)).filter(Boolean)
    .sort((a, b) => jogo.poderDe(b) - jogo.poderDe(a));
  const danoTotal = atacantes.reduce((s, p) => s + jogo.poderDe(p), 0);
  const mapa = {}, usados = new Set();
  for (const atk of atacantes) {
    const legais = jogo.bloqueadoresLegais(atk.uid).filter(p => !usados.has(p.uid));
    if (!legais.length) continue;
    const pl = plano(jogador);
    const precisa = danoTotal >= jogador.vida ||
      (pl.aggro && pl.agressao >= 2 ? jogo.poderDe(atk) >= 6 && jogador.vida <= 10
       : pl.control || pl.ramp ? jogo.poderDe(atk) >= 3
       : jogo.poderDe(atk) >= 4);
    const trocaBoa = legais.find(b =>
      jogo.poderDe(b) >= jogo.resistenciaDe(atk) - atk.dano &&
      jogo.resistenciaDe(b) - b.dano > jogo.poderDe(atk));
    const troca = legais.find(b =>
      jogo.poderDe(b) >= jogo.resistenciaDe(atk) - atk.dano);
    /* aristocrata chumpa com ficha/pequena; aggro só bloqueia troca boa
       ou pra não morrer; control/ramp preservam a vida */
    const chump = legais.filter(b => b.ficha || jogo.poderDe(b) <= 2)
      .sort((a, b) => jogo.poderDe(a) - jogo.poderDe(b))[0];
    const escolha = trocaBoa ||
      (pl.aristocrata && chump && jogo.poderDe(atk) >= 3 ? chump : null) ||
      (precisa ? (troca ||
        legais.filter(b => !ehMotor(jogo, b) || danoTotal >= jogador.vida)
          .sort((a, b) => jogo.poderDe(a) - jogo.poderDe(b))[0] ||
        legais.sort((a, b) => jogo.poderDe(a) - jogo.poderDe(b))[0]) : null);
    if (escolha) {
      const cerco = jogo.keywordsDe(atk).some(k => k.startsWith("Cerco"));
      const lista = [escolha];
      usados.add(escolha.uid);
      if (cerco) {
        const segundo = legais.find(p => !usados.has(p.uid));
        if (segundo) { lista.push(segundo); usados.add(segundo.uid); }
        else { usados.delete(escolha.uid); continue; }
      }
      mapa[atk.uid] = lista.map(p => p.uid);
    }
  }
  return jogo.declararBloqueadores(mapa);
}

function* responderPassos(jogo, jogadorId) {
  const G = jogo.estado;
  const jogador = G.jogadores[jogadorId];
  if (G.fase !== "resposta" || G.prioridade !== jogadorId) return false;
  if (aguardandoHumano(jogo)) return false;
  const opp = G.jogadores[jogadorId === "voce" ? "ia" : "voce"];
  const legais = jogo.acoesLegais(jogadorId).cartasJogaveis;
  for (const i of legais) {
    const c = jogo.cartaDe(jogador.mao[i].nome), e = c.efeito;
    if (!e || e.quando !== "conjurar" || !jogo.especificacaoAlvo(e)) continue;
    const q = e.quantidade || 1;
    let alvo = null;
    if (e.acao.startsWith("dano")) {
      const t = criaturas(jogo, opp)
        .filter(p => (p.atacando || p.bloqueando) &&
          jogo.resistenciaDe(p) - p.dano <= q)
        .sort((a, b) => jogo.poderDe(b) - jogo.poderDe(a))[0];
      if (t) alvo = t.uid;
      else if (e.acao === "dano-qualquer" &&
          (opp.vida <= q || (plano(jogador).aggro && opp.vida <= q + 4)))
        alvo = "memoria-" + opp.id;
    } else if (e.acao === "proteger" || e.acao === "marcador") {
      const t = criaturas(jogo, jogador)
        .filter(p => p.atacando || p.bloqueando)
        .sort((a, b) => jogo.poderDe(b) - jogo.poderDe(a))[0];
      if (t) alvo = t.uid;
    } else if (["virar-congelar-oponente", "devolver-permanente-mao"].includes(e.acao)) {
      const t = criaturas(jogo, opp).filter(p => p.atacando)
        .sort((a, b) => jogo.poderDe(b) - jogo.poderDe(a))[0];
      if (t) alvo = t.uid;
    }
    if (alvo != null) {
      jogo.jogarCarta(i, jogadorId, alvo);
      yield { acao: "responder-carta", nome: c.nome };
      break;
    }
  }
  if (!aguardandoHumano(jogo) && jogo.podeAtivar(jogador, "habilidade") &&
      ["zara", "cora", "bento", "caio"].includes(jogador.historiador)) {
    jogo.ativarHabilidade(jogadorId, alvoPoder(jogo, jogador, "habilidade"));
    yield { acao: "habilidade" };
  }
  if (aguardandoHumano(jogo)) return false;
  return jogo.passarPrioridade();
}
function responder(jogo, jogadorId) {
  const gen = responderPassos(jogo, jogadorId);
  let r = gen.next();
  while (!r.done) r = gen.next();
  return r.value;
}

/* Aristocrats: com payoff de morte em campo, sacrifica o fodder menor
   (ficha primeiro) no outlet — cada morte drena/compra. Sem payoff, só
   sacrifica ficha se o outlet compra (troca corpo por carta). */
function* usarOutletsPassos(jogo, jogador) {
  for (let guarda = 0; guarda < 12; guarda++) {
    const outlets = jogo.acoesLegais(jogador.id).outlets || [];
    if (!outlets.length || jogo.estado.fim) return;
    const temPayoff = jogador.campo.some(p => {
      const e = jogo.cartaDe(p.nome).efeito;
      return e && e.quando === "gatilho-morte"; });
    const uid = outlets[0];
    const e = jogo.cartaDe(jogador.campo.find(p => p.uid === uid).nome).efeito;
    const fodder = jogador.campo.filter(p => p.uid !== uid &&
      jogo.cartaDe(p.nome).tipo_v2 === "Personagem");
    if (!fodder.length) return;
    if (!temPayoff && !(e.acao === "sacrificar-comprar" && fodder.some(p => p.ficha)))
      return;
    if (!jogo.ativarCarta(uid, jogador.id)) return;
    yield { acao: "outlet" }; /* cada sacrifício é um fato pra ler */
    if (aguardandoHumano(jogo)) return;
  }
}
function usarOutlets(jogo, jogador) {
  for (const _ of usarOutletsPassos(jogo, jogador)) { /* drena síncrono */ }
}
function* jogarTurnoPassos(jogo, jogadorId) {
  const G = jogo.estado;
  const jogador = G.jogadores[jogadorId];
  if (G.atual !== jogadorId || G.fim || aguardandoHumano(jogo)) return false;
  /* principal 1: transformar, habilidade barata, cartas */
  for (const uid of jogo.acoesLegais(jogadorId).transformar) {
    jogo.transformar(uid, jogadorId);
    yield { acao: "transformar" };
    if (aguardandoHumano(jogo)) return false;
  }
  yield* jogarCartasPassos(jogo, jogador);
  if (aguardandoHumano(jogo)) return false;
  if (jogo.podeAtivar(jogador, "habilidade")) {
    jogo.ativarHabilidade(jogadorId, alvoPoder(jogo, jogador, "habilidade"));
    yield { acao: "habilidade" };
    if (aguardandoHumano(jogo)) return false;
  }
  yield* jogarCartasPassos(jogo, jogador);
  yield* usarOutletsPassos(jogo, jogador);
  if (G.fim || aguardandoHumano(jogo)) return !G.fim ? false : true;
  /* combate: declara e pausa — humano lê quem ataca antes de bloquear */
  jogo.declararAtacantes(decidirAtacantes(jogo, jogador));
  yield { acao: "declarar-atacantes" };
  if (G.fase === "bloqueadores") {
    /* defensor humano decide; IA só bloqueia se for ela a defensora */
    return true;
  }
  return yield* continuarPosCombatePassos(jogo, jogadorId);
}
function* continuarPosCombatePassos(jogo, jogadorId) {
  const G = jogo.estado;
  const jogador = G.jogadores[jogadorId];
  if (G.fim || G.atual !== jogadorId) return true;
  if (aguardandoHumano(jogo)) return false;
  if (G.fase === "principal2") {
    yield* jogarCartasPassos(jogo, jogador);
    if (aguardandoHumano(jogo)) return false;
    if (jogo.podeAtivar(jogador, "tese") &&
        (jogador.fontes.length >= 6 || jogador.mao.length <= 3) &&
        !(jogador.deck.length <= 8 && jogador.mao.length >= 5 &&
          ["tomas","valentina"].includes(jogador.historiador))) {
      jogo.ativarTese(jogadorId, alvoPoder(jogo, jogador, "tese"));
      yield { acao: "tese" };
      if (aguardandoHumano(jogo)) return false;
    }
    yield* jogarCartasPassos(jogo, jogador);
    yield* usarOutletsPassos(jogo, jogador);
    if (!G.fim && !aguardandoHumano(jogo)) {
      yield { acao: "antes-encerrar" }; /* última leitura antes do banner */
      if (!G.fim) jogo.encerrarTurno();
    }
  }
  return true;
}
/* Drena um gerador de passos chamando pausa(passo) entre ações.
   Pausa que falha nunca trava a IA: erro é engolido e o passo segue. */
async function executarPausado(gen, pausa) {
  let r = gen.next();
  while (!r.done) {
    if (pausa) { try { await pausa(r.value); } catch (e) { /* ritmo não quebra partida */ } }
    r = gen.next();
  }
  return r.value;
}
const jogarTurnoPausado = (jogo, jogadorId, pausa) =>
  executarPausado(jogarTurnoPassos(jogo, jogadorId), pausa);
const continuarPosCombatePausado = (jogo, jogadorId, pausa) =>
  executarPausado(continuarPosCombatePassos(jogo, jogadorId), pausa);
const responderPausado = (jogo, jogadorId, pausa) =>
  executarPausado(responderPassos(jogo, jogadorId), pausa);
function drenar(gen) {
  let r = gen.next();
  while (!r.done) r = gen.next();
  return r.value;
}
function jogarTurno(jogo, jogadorId) {
  return drenar(jogarTurnoPassos(jogo, jogadorId));
}
function continuarPosCombate(jogo, jogadorId) {
  return drenar(continuarPosCombatePassos(jogo, jogadorId));
}


/* Mulligan de Londres (mão de 4): mesma régua do motor pra IA oponente.
   Mão boa = alguma carta de custo total <=3 e algum Personagem <=5.
   Devolve true se a mão deve ser mulligada. */
function custoTotalCarta(jogo, nome) {
  const txt = String(jogo.cartaDe(nome).custo_v2 || "0");
  const m = txt.match(/(\d+)?\s*\+?\s*(◆*)/);
  return (m && m[1] ? +m[1] : 0) + (m ? m[2].length : 0);
}
function maoInicialRuim(jogo, jogador) {
  const pl = plano(jogador);
  const mao = jogador.mao.map(c => jogo.cartaDe(c.nome));
  const custo = c => custoTotalCarta(jogo, c.nome);
  const barato = mao.some(c => custo(c) <= 3);
  if (pl.aggro && pl.agressao >= 1)
    return !mao.some(c => c.tipo_v2 === "Personagem" && custo(c) <= 3);
  if (pl.ramp)
    return !(mao.some(c => (c.efeito || {}).acao === "canalizar-extra") ||
      (barato && mao.some(c => custo(c) >= 5)));
  if (pl.control)
    return !(barato && mao.some(c =>
      ["comprar","loot","dano-qualquer","dano-todos","revelar-descartar"]
        .includes((c.efeito || {}).acao)));
  if (pl.aristocrata)
    return !(barato && mao.some(c =>
      ["ficha","fichas"].includes((c.efeito || {}).acao) ||
      (c.efeito || {}).quando === "gatilho-morte" || custo(c) <= 2));
  if (pl.combo)
    return !(barato && mao.some(c =>
      ["Relíquia","Instituição"].includes(c.tipo_v2) ||
      ["comprar","loot","pressagio"].includes((c.efeito || {}).acao)));
  return !(barato && mao.some(c => c.tipo_v2 === "Personagem" && custo(c) <= 5));
}
/* Aplica o mulligan da IA no assento "voce" (simulação IA×IA): mulliga 1x
   se a mão é ruim e manda a carta mais cara pro fundo ao manter. */
function mulliganInicial(jogo) {
  const j = jogo.estado.jogadores.voce;
  if (!maoInicialRuim(jogo, j)) { jogo.manterMao(); return false; }
  jogo.mulligan();
  const pior = j.mao.reduce((a, c, i) =>
    custoTotalCarta(jogo, c.nome) > custoTotalCarta(jogo, j.mao[a].nome) ? i : a, 0);
  jogo.manterMao([pior]);
  return true;
}

const api = { plano, jogarTurno, continuarPosCombate, declararBloqueios, responder,
  jogarTurnoPassos, continuarPosCombatePassos, responderPassos,
  jogarTurnoPausado, continuarPosCombatePausado, responderPausado,
  decidirAtacantes, maoInicialRuim, mulliganInicial, escolherAlvo, alvoPoder };
global.AcervoIAV2 = api;
if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
