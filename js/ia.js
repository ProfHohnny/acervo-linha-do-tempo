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
  return v;
}

function jogarCartas(jogo, jogador) {
  let jogou = true, guarda = 0;
  while (jogou && guarda++ < 12 && !jogo.estado.fim) {
    jogou = false;
    const legais = jogo.acoesLegais(jogador.id).cartasJogaveis;
    if (!legais.length) break;
    const opp = jogo.estado.jogadores[jogador.id === "voce" ? "ia" : "voce"];
    /* dano direto letal primeiro */
    let idx = legais.find(i => {
      const c = jogo.cartaDe(jogador.mao[i].nome);
      return ["Pedra Lascada", "Bula Papal", "Canhão de Bordo"].includes(c.nome) &&
        opp.vida <= (c.nome === "Pedra Lascada" ? 2 : 3);
    });
    if (idx == null)
      idx = legais.sort((a, b) =>
        valorCarta(jogo, jogador.mao[b].nome) - valorCarta(jogo, jogador.mao[a].nome))[0];
    const nome = jogador.mao[idx].nome;
    let alvo = null;
    if (["Pedra Lascada", "Bula Papal", "Canhão de Bordo", "Pirata do Caribe",
         "Arqueiro de Muralha", "Rainha Nzinga", "Marie Curie"].includes(nome)) {
      const alvos = criaturas(jogo, opp)
        .sort((a, b) => jogo.poderDe(b) - jogo.poderDe(a));
      if (alvos.length) alvo = alvos[0].uid;
    }
    if (jogo.jogarCarta(idx, jogador.id, alvo)) jogou = true;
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
  /* Intervenção de dano pra matar atacante/bloqueador grande */
  const legais = jogo.acoesLegais(jogadorId).cartasJogaveis;
  for (const i of legais) {
    const c = jogo.cartaDe(jogador.mao[i].nome);
    if (!["Pedra Lascada", "Bula Papal", "Canhão de Bordo"].includes(c.nome)) continue;
    const dano = c.nome === "Pedra Lascada" ? 2 : 3;
    const opp = G.jogadores[jogadorId === "voce" ? "ia" : "voce"];
    const alvo = criaturas(jogo, opp)
      .filter(p => (p.atacando || p.bloqueando) &&
        jogo.resistenciaDe(p) - p.dano <= dano)
      .sort((a, b) => jogo.poderDe(b) - jogo.poderDe(a))[0];
    if (alvo) { jogo.jogarCarta(i, jogadorId, alvo.uid); break; }
  }
  if (jogo.podeAtivar(jogador, "habilidade") &&
      ["zara", "cora", "bento", "caio"].includes(jogador.historiador))
    jogo.ativarHabilidade(jogadorId);
  return jogo.passarPrioridade();
}

function jogarTurno(jogo, jogadorId) {
  const G = jogo.estado;
  const jogador = G.jogadores[jogadorId];
  if (G.atual !== jogadorId || G.fim) return false;
  /* principal 1: transformar, habilidade barata, cartas */
  for (const uid of jogo.acoesLegais(jogadorId).transformar)
    jogo.transformar(uid, jogadorId);
  jogarCartas(jogo, jogador);
  if (jogo.podeAtivar(jogador, "habilidade")) jogo.ativarHabilidade(jogadorId);
  jogarCartas(jogo, jogador);
  if (G.fim) return true;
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
  if (G.fase === "principal2") {
    jogarCartas(jogo, jogador);
    if (jogo.podeAtivar(jogador, "tese") &&
        (jogador.fontes.length >= 7 || jogador.mao.length <= 2))
      jogo.ativarTese(jogadorId);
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
  decidirAtacantes, maoInicialRuim, mulliganInicial };
global.AcervoIAV2 = api;
if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
