/* § ACERVO v2 — IA (campo aberto, bloqueadores, Gabinete).
   Síncrona por decisão; a UI anima pelos eventos do motor.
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
const aguardandoHumano = jogo =>
  !!(jogo.estado.pendente || jogo.estado.escolhaPendente);

function jogarCartas(jogo, jogador) {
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
      const candidatas = legais.filter(seguravel);
      if (!candidatas.length) break;
      idx = candidatas.sort((a, b) =>
        valorCarta(jogo, jogador.mao[b].nome) - valorCarta(jogo, jogador.mao[a].nome))[0];
    }
    const nome = jogador.mao[idx].nome;
    const efeito = jogo.cartaDe(nome).efeito;
    /* Documento mira antes; ETB/trigger resolve no motor já com a
       carta em campo (pode mirar ela mesma quando o texto permite). */
    const alvo = efeito && efeito.quando === "conjurar"
      ? escolherAlvo(jogo, jogador, efeito) : null;
    if (jogo.jogarCarta(idx, jogador.id, alvo)) jogou = true;
    if (aguardandoHumano(jogo)) break; /* trigger teu pausou: UI espera */
  }
}

function decidirAtacantes(jogo, jogador) {
  const opp = jogo.estado.jogadores[jogador.id === "voce" ? "ia" : "voce"];
  const bloqueadores = criaturas(jogo, opp).filter(p => !p.virada);
  const poderTotal = criaturas(jogo, jogador)
    .filter(p => jogo.podeAtacar(p))
    .reduce((s, p) => s + jogo.poderDe(p), 0);
  const tudo = poderTotal >= opp.vida;
  return criaturas(jogo, jogador).filter(p => jogo.podeAtacar(p)).filter(p => {
    if (tudo) return true;
    const legais = bloqueadores.filter(b =>
      !jogo.keywordsDe(p).some(k => k.startsWith("Elevado")) ||
      jogo.keywordsDe(b).some(k => k.startsWith("Elevado") || k.startsWith("Alcance")));
    if (!legais.length) return true;
    const melhorBloqueio = Math.max(...legais.map(b => jogo.poderDe(b)));
    const mataBloqueador = legais.some(b => jogo.poderDe(p) >= jogo.resistenciaDe(b) - b.dano);
    const sobrevive = jogo.resistenciaDe(p) - p.dano > melhorBloqueio;
    return sobrevive || mataBloqueador && jogo.poderDe(p) >= 3 ||
      opp.vida <= 8;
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
    const precisa = danoTotal >= jogador.vida || jogo.poderDe(atk) >= 4;
    const trocaBoa = legais.find(b =>
      jogo.poderDe(b) >= jogo.resistenciaDe(atk) - atk.dano &&
      jogo.resistenciaDe(b) - b.dano > jogo.poderDe(atk));
    const troca = legais.find(b =>
      jogo.poderDe(b) >= jogo.resistenciaDe(atk) - atk.dano);
    const escolha = trocaBoa || (precisa ? (troca ||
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

function responder(jogo, jogadorId) {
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
      else if (e.acao === "dano-qualquer" && opp.vida <= q) alvo = "memoria-" + opp.id;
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
    if (alvo != null) { jogo.jogarCarta(i, jogadorId, alvo); break; }
  }
  if (!aguardandoHumano(jogo) && jogo.podeAtivar(jogador, "habilidade") &&
      ["zara", "cora", "bento", "caio"].includes(jogador.historiador))
    jogo.ativarHabilidade(jogadorId, alvoPoder(jogo, jogador, "habilidade"));
  if (aguardandoHumano(jogo)) return false;
  return jogo.passarPrioridade();
}

function jogarTurno(jogo, jogadorId) {
  const G = jogo.estado;
  const jogador = G.jogadores[jogadorId];
  if (G.atual !== jogadorId || G.fim || aguardandoHumano(jogo)) return false;
  /* principal 1: transformar, habilidade barata, cartas */
  for (const uid of jogo.acoesLegais(jogadorId).transformar)
    jogo.transformar(uid, jogadorId);
  jogarCartas(jogo, jogador);
  if (aguardandoHumano(jogo)) return false;
  if (jogo.podeAtivar(jogador, "habilidade"))
    jogo.ativarHabilidade(jogadorId, alvoPoder(jogo, jogador, "habilidade"));
  jogarCartas(jogo, jogador);
  if (G.fim || aguardandoHumano(jogo)) return !G.fim ? false : true;
  /* combate */
  jogo.declararAtacantes(decidirAtacantes(jogo, jogador));
  if (G.fase === "bloqueadores") {
    /* defensor humano decide; IA só bloqueia se for ela a defensora */
    return true;
  }
  return continuarPosCombate(jogo, jogadorId);
}
function continuarPosCombate(jogo, jogadorId) {
  const G = jogo.estado;
  const jogador = G.jogadores[jogadorId];
  if (G.fim || G.atual !== jogadorId) return true;
  if (aguardandoHumano(jogo)) return false;
  if (G.fase === "principal2") {
    jogarCartas(jogo, jogador);
    if (aguardandoHumano(jogo)) return false;
    if (jogo.podeAtivar(jogador, "tese") &&
        (jogador.fontes.length >= 7 || jogador.mao.length <= 2))
      jogo.ativarTese(jogadorId, alvoPoder(jogo, jogador, "tese"));
    jogarCartas(jogo, jogador);
    if (!G.fim) jogo.encerrarTurno();
  }
  return true;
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
  return !(jogador.mao.some(c => custoTotalCarta(jogo, c.nome) <= 3) &&
    jogador.mao.some(c => jogo.cartaDe(c.nome).tipo_v2 === "Personagem" &&
      custoTotalCarta(jogo, c.nome) <= 5));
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

const api = { jogarTurno, continuarPosCombate, declararBloqueios, responder,
  decidirAtacantes, maoInicialRuim, mulliganInicial, escolherAlvo, alvoPoder };
global.AcervoIAV2 = api;
if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
