/* § ACERVO v2 — motor de regras (Commander/Riftbound, sem Pokémon).
   Decisões do Hohnny (16/12/2026):
   - Historiador NÃO entra em campo: fica no Gabinete, 2 Tempos (cores),
     habilidade e Tese ativadas pagando Fontes, 1x por turno CADA
     (Tese não é mais 1x por partida).
   - Vitória por NOCAUTE: vida 20, dano não bloqueado baixa a vida.
     Sem vitória por Marco. Deck-out também perde.
   - Deck de 40, SINGLETON (1 cópia), 1 Mito transformável por deck.
   - Fontes estilo Riftbound: deck separado de 12, canaliza 2/turno,
     virar = 1 Energia, reciclar (fundo do deck de Fontes) = 1 Evidência
     ◆ do Tempo da Fonte.
   - Campo aberto: várias criaturas Poder/Resistência, atacantes miram o
     jogador, defensor declara bloqueadores, fases principal/combate/
     principal 2, janela de resposta (Intervenções) após bloqueadores.
   - ANACRONISMO: carta fora dos 2 Tempos entra no deck e pode ser jogada
     pagando +2 Energia e +1◆ (Evidência de qualquer Tempo do historiador).
   Sem DOM. window.AcervoMotorV2 no navegador, module.exports no Node.
   Dados: ACERVO_CARTAS_V2 (js/pool-v2.js) ou hooks.cartas. */
(function (global) {
"use strict";

const TEMPOS = {
  "Pré-História":        { cor: "#c07a2a", simbolo: "✋" },
  "Antiguidade":         { cor: "#b8862b", simbolo: "🏛" },
  "Idade Média":         { cor: "#6d4a8a", simbolo: "🛡" },
  "Idade Moderna":       { cor: "#274b73", simbolo: "🧭" },
  "Idade Contemporânea": { cor: "#a33327", simbolo: "⚙" },
  "Neutra":              { cor: "#6b6257", simbolo: "§" }
};

/* Historiadores: Gabinete permanente. custoHab/custoTese em Fontes.
   Tese padrão: 3 Energia + 1◆ de cada Tempo, 1x por turno. */
const HISTORIADORES = {
  mira:      { nome:"Mira Talha", epiteto:"a Cronista da Pedra", tempos:["Pré-História","Antiguidade"],
    habilidade:"Escavação — 1 Energia: olhe o topo do grimório; se for Personagem, ponha na mão e descarte outra carta.",
    tese:"Primeira Inscrição — devolva um Personagem do teu Arquivo pro campo, virado.",
    resumo:"Corpos grandes, cura e segunda chance." },
  bento:     { nome:"Bento Fagulha", epiteto:"o Guardião da Fogueira", tempos:["Pré-História","Idade Média"],
    habilidade:"Fogueira Acesa — 1 Energia: remova 3 de dano de um Personagem teu e 1 de cada outro.",
    tese:"A Noite Longa — neste turno teus Personagens não podem ser destruídos. Compre 1 e canalize 1 Fonte.",
    resumo:"O deck que não morre: Resistência alta e cura." },
  cora:      { nome:"Cora Ventania", epiteto:"a Cartógrafa das Origens", tempos:["Pré-História","Idade Moderna"],
    habilidade:"Rota Antiga — 1 Energia: Personagem teu ganha Elevado até o fim do turno.",
    tese:"Terra à Vista — busque um Personagem no grimório, ponha na mão; ele custa 2 a menos neste turno.",
    resumo:"Mobilidade e evasão." },
  ravi:      { nome:"Ravi Cinzas", epiteto:"o Arqueólogo do Amanhã", tempos:["Pré-História","Idade Contemporânea"],
    habilidade:"Camada por Camada — 1 Energia, descarte 1 carta: compre 2.",
    tese:"Extinção Reversa — devolva até 2 Personagens do teu Arquivo pro campo, virados, com 1 de dano cada.",
    resumo:"Descarte como recurso e reanimação." },
  helena:    { nome:"Helena Muralha", epiteto:"a Arquiteta dos Reinos", tempos:["Antiguidade","Idade Média"],
    habilidade:"Fundação — 1 Energia: tua próxima Relíquia ou Instituição neste turno custa 2 a menos.",
    tese:"Cidade Eterna — remova todo o dano dos teus Personagens.",
    resumo:"Construir e segurar a muralha." },
  tomas:     { nome:"Tomás Horizonte", epiteto:"o Navegador de Bibliotecas", tempos:["Antiguidade","Idade Moderna"],
    habilidade:"Catálogo — 1 Energia: olhe as 2 cartas do topo do grimório e devolva na ordem que quiser.",
    tese:"A Biblioteca Perdida — compre 3 cartas e descarte 1.",
    resumo:"Controle de mão e seleção." },
  zara:      { nome:"Zara Coluna", epiteto:"a Voz das Ruínas", tempos:["Antiguidade","Idade Contemporânea"],
    habilidade:"Discurso — 1 Energia: Personagem teu ganha +2/+0 até o fim do turno. Passiva: teus atacantes têm +1/+0.",
    tese:"Monumento Vivo — compre 2, desvire teus atacantes: há uma fase de combate adicional.",
    resumo:"Agressão com plateia." },
  ines:      { nome:"Inês Travessia", epiteto:"a Cronista das Caravelas", tempos:["Idade Média","Idade Moderna"],
    habilidade:"Diário de Bordo — 1 Energia: teu próximo Documento (Intervenção/Episódio) neste turno custa 2 a menos.",
    tese:"Novo Mundo — canalize 2 Fontes extras, desviradas, e compre 1 carta.",
    resumo:"Aceleração e truques baratos." },
  caio:      { nome:"Caio Vitral", epiteto:"o Restaurador de Catedrais", tempos:["Idade Média","Idade Contemporânea"],
    habilidade:"Restauração — 1 Energia: remova 4 de dano de um Personagem teu. Passiva: outros Personagens teus têm +0/+1.",
    tese:"Luz Refeita — compre 1, remova todo o dano dos teus Personagens e desvire um Personagem teu.",
    resumo:"Manutenção: ninguém fica machucado." },
  valentina: { nome:"Valentina Maré-Alta", epiteto:"a Senhora das Marés Longas", tempos:["Idade Moderna","Idade Contemporânea"],
    habilidade:"Maré Longa — 1 Energia, descarte 1 carta: desvire 2 Fontes tuas.",
    tese:"Um Século em um Dia — compre 2 cartas e canalize 2 Fontes extras, desviradas.",
    resumo:"Recurso, compra e fôlego." }
};
const CUSTO_HAB = { energia: 1, evid: {}, evidQualquer: 0 };
const DESCARTA_HAB = { ravi: 1, valentina: 1 };

let CARTAS = [], POR_NOME = {};
function definirCartas(cartas) {
  CARTAS = cartas || [];
  POR_NOME = Object.fromEntries(CARTAS.map(c => [c.nome, c]));
}
definirCartas(global.ACERVO_CARTAS_V2 || []);
const carta = nome => POR_NOME[nome];
const FACES = () => new Set(CARTAS.map(c => c.transforma_em).filter(Boolean));
const LINHAS_MITO = ["Alexandre, Príncipe da Macedônia", "Operária da Fábrica", "Joana, a Camponesa"];

/* ---------- custos ---------- */
function parseCusto(txt, tempoCarta) {
  const c = { energia: 0, evid: {}, evidQualquer: 0 };
  if (!txt) return c;
  const m = String(txt).match(/(\d+)?\s*\+?\s*(◆*)/);
  if (m) {
    c.energia = m[1] ? +m[1] : 0;
    const n = (m[2] || "").length;
    if (n) {
      if (tempoCarta && tempoCarta !== "Neutra") c.evid[tempoCarta] = n;
      else c.evidQualquer = n;
    }
  }
  return c;
}
const custoTotal = c => c.energia + c.evidQualquer +
  Object.values(c.evid).reduce((a, b) => a + b, 0);
function custoCarta(jogador, cd) {
  const c = parseCusto(cd.custo_v2, cd.tempo);
  const hist = HISTORIADORES[jogador.historiador];
  let anacronismo = false;
  if (cd.tempo !== "Neutra" && !hist.tempos.includes(cd.tempo)) {
    anacronismo = true;
    c.energia += 2; c.evidQualquer += 1;
  }
  let desconto = 0;
  const campo = jogador.campo.map(p => p.nome);
  if ((cd.tipo_v2 === "Relíquia" || cd.tipo_v2 === "Instituição")) {
    if (campo.includes("Construtor de Göbekli Tepe") || campo.includes("Ferreiro da Vila")) desconto += 1;
    if (jogador.descontoReliquia) desconto += jogador.descontoReliquia;
  }
  if (cd.tipo_v2 === "Intervenção" || cd.tipo_v2 === "Episódio") {
    if (campo.includes("Gutenberg")) desconto += 1;
    if (campo.includes("Imprensa") && !jogador.imprensaUsada) desconto += 1;
    if (jogador.descontoDocumento) desconto += jogador.descontoDocumento;
  }
  if (jogador.descontoProximaCriatura && cd.tipo_v2 === "Personagem")
    desconto += jogador.descontoProximaCriatura;
  c.energia = Math.max(0, c.energia - desconto);
  return { custo: c, anacronismo, desconto };
}
function podePagar(jogador, custo) {
  /* simula o pagamento exato: recicla Evidência (virada primeiro), depois
     Energia exige Fonte desvirada restante */
  const fontes = jogador.fontes.map(f => ({ tempo: f.tempo, virada: f.virada }));
  const reciclar = tempo => {
    const cand = fontes.filter(f => !tempo || f.tempo === tempo)
      .sort((a, b) => (b.virada ? 1 : 0) - (a.virada ? 1 : 0))[0];
    if (!cand) return false;
    fontes.splice(fontes.indexOf(cand), 1);
    return true;
  };
  for (const [tempo, n] of Object.entries(custo.evid))
    for (let i = 0; i < n; i++) if (!reciclar(tempo)) return false;
  for (let i = 0; i < custo.evidQualquer; i++) if (!reciclar(null)) return false;
  return fontes.filter(f => !f.virada).length >= custo.energia;
}
function pagar(G, jogador, custo, motivo) {
  if (!podePagar(jogador, custo)) return false;
  const reciclar = fonte => {
    jogador.fontes.splice(jogador.fontes.indexOf(fonte), 1);
    jogador.fontesDeck.push(fonte); /* fundo do deck de Fontes */
    fonte.virada = false;
    evento(G, "reciclar-fonte", { jogador: jogador.id, tempo: fonte.tempo, motivo });
  };
  for (const [tempo, n] of Object.entries(custo.evid))
    for (let i = 0; i < n; i++) {
      const cand = jogador.fontes.filter(f => f.tempo === tempo)
        .sort((a, b) => (b.virada ? 1 : 0) - (a.virada ? 1 : 0))[0];
      reciclar(cand);
    }
  for (let i = 0; i < custo.evidQualquer; i++) {
    const cand = [...jogador.fontes]
      .sort((a, b) => (b.virada ? 1 : 0) - (a.virada ? 1 : 0))[0];
    reciclar(cand);
  }
  for (let i = 0; i < custo.energia; i++) {
    const f = jogador.fontes.find(f => !f.virada);
    f.virada = true;
    evento(G, "virar-fonte", { jogador: jogador.id, tempo: f.tempo, motivo });
  }
  return true;
}

/* ---------- deck ---------- */
function montarDeck(chaveHist) {
  const hist = HISTORIADORES[chaveHist];
  const faces = FACES();
  const pool = CARTAS.filter(c => !faces.has(c.nome));
  const proprio = c => hist.tempos.includes(c.tempo);
  const valor = c => custoTotal(parseCusto(c.custo_v2, c.tempo));
  /* 1 Mito transformável por deck: prefere linha de um Tempo do historiador */
  const mitos = LINHAS_MITO.map(carta).filter(Boolean)
    .sort((a, b) => (proprio(b) ? 1 : 0) - (proprio(a) ? 1 : 0));
  const mito = mitos[0];
  const resto = pool.filter(c => !LINHAS_MITO.includes(c.nome))
    .sort((a, b) => {
      const grupo = c => proprio(c) ? 0 : c.tempo === "Neutra" ? 1 : 2;
      return grupo(a) - grupo(b) || valor(a) - valor(b);
    });
  const deck = [mito, ...resto].filter(Boolean).slice(0, 40).map(c => c.nome);
  const fontes = [];
  for (let i = 0; i < 6; i++) fontes.push(hist.tempos[0], hist.tempos[1]);
  return { deck, fontes, mito: mito && mito.nome,
    anacronismos: deck.filter(n => { const c = carta(n);
      return c.tempo !== "Neutra" && !proprio(c); }).length };
}

/* ---------- estado ---------- */
let UID = 1;
function novoJogador(id, chaveHist, rng) {
  const { deck, fontes } = montarDeck(chaveHist);
  const embaralhar = a => { for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return {
    id, historiador: chaveHist, vida: 20,
    mao: [], deck: embaralhar(deck.map(nome => ({ uid: UID++, nome }))),
    arquivo: [], campo: [],
    fontes: [], fontesDeck: embaralhar(fontes.map(tempo => ({ uid: UID++, tempo, virada: false }))),
    habUsada: false, teseUsada: false, mulligans: 0,
    descontoReliquia: 0, descontoDocumento: 0, descontoProximaCriatura: 0,
    imprensaUsada: false, adaUsada: false, indestrutivelAte: -1
  };
}
function evento(G, tipo, dados) { if (G.hooks.aoEvento) G.hooks.aoEvento(tipo, dados || {}); }
function log(G, msg) { G.log.push(msg); evento(G, "log", { msg }); }
function mudou(G) { if (G.hooks.aoMudar) G.hooks.aoMudar(G); }
const oponente = (G, j) => G.jogadores[j.id === "voce" ? "ia" : "voce"];
const nomeJogador = j => HISTORIADORES[j.historiador].nome;

function keywordsDe(perm) {
  const base = (carta(perm.nome).keywords || "").split(",").map(s => s.trim()).filter(Boolean);
  return [...base, ...perm.keywordsTemp];
}
const temKw = (perm, kw) => keywordsDe(perm).some(k => k.startsWith(kw));
function bonusEstatico(G, perm) {
  let p = 0, r = 0;
  const dono = G.jogadores[perm.dono];
  for (const outro of dono.campo) {
    if (outro === perm) continue;
    if (outro.nome === "Domadora de Lobos") r += 1;
    if (outro.nome === "Matriarca do Clã" && carta(perm.nome).tempo === "Pré-História") r += 1;
    if (["Alexandre, o Conquistador", "Líder Sindical", "Joana, a Guerreira de Orléans"].includes(outro.nome)) r += 1;
    if (outro.nome === "Totem do Clã" && carta(perm.nome).tempo === "Pré-História") r += 1;
    if (outro.nome === "Vitral da Catedral" && carta(perm.nome).tempo === "Idade Média") r += 1;
  }
  if (dono.historiador === "caio") r += 1;
  if (dono.historiador === "zara" && perm.atacando) p += 1;
  if (dono.campo.some(x => x.nome === "Coluna Quebrada")) p += perm.atacando ? 1 : 0;
  return { p, r };
}
function poderDe(G, perm) {
  const assalto = keywordsDe(perm).find(k => k.startsWith("Assalto"));
  return (carta(perm.nome).poder || 0) + perm.tempP + bonusEstatico(G, perm).p +
    (perm.atacando && assalto ? +(assalto.split(" ")[1] || 1) : 0);
}
function resistenciaDe(G, perm) {
  return (carta(perm.nome).resistencia || 0) + perm.tempR + bonusEstatico(G, perm).r;
}
const ehCriatura = perm => carta(perm.nome).tipo_v2 === "Personagem";
const criaturas = j => j.campo.filter(ehCriatura);

function comprar(G, jogador, n) {
  for (let i = 0; i < n; i++) {
    if (!jogador.deck.length) { fimDeJogo(G, oponente(G, jogador), "deck-out"); return false; }
    const c = jogador.deck.pop();
    jogador.mao.push(c);
    evento(G, "comprar", { jogador: jogador.id, nome: c.nome });
  }
  return true;
}
function canalizar(G, jogador, n) {
  let feitas = 0;
  for (let i = 0; i < n && jogador.fontesDeck.length; i++) {
    const f = jogador.fontesDeck.pop();
    f.virada = false;
    jogador.fontes.push(f); feitas++;
    evento(G, "canalizar", { jogador: jogador.id, tempo: f.tempo,
      total: jogador.fontes.length });
  }
  if (feitas) log(G, `${nomeJogador(jogador)} canaliza ${feitas} Fonte(s) (${jogador.fontes.length} em jogo).`);
  return feitas;
}
function descartarPior(G, jogador) {
  if (!jogador.mao.length) return null;
  let idx = 0, maior = -1;
  jogador.mao.forEach((c, i) => {
    const v = custoTotal(parseCusto(carta(c.nome).custo_v2, carta(c.nome).tempo));
    if (v > maior) { maior = v; idx = i; }
  });
  const [c] = jogador.mao.splice(idx, 1);
  jogador.arquivo.push(c);
  evento(G, "descartar", { jogador: jogador.id, nome: c.nome });
  return c;
}
function curar(G, perm, qtd) {
  const antes = perm.dano;
  perm.dano = Math.max(0, perm.dano - qtd);
  if (antes !== perm.dano) evento(G, "cura", { alvo: perm.uid, nome: perm.nome, quantidade: antes - perm.dano });
}
function destruir(G, perm, motivo) {
  const dono = G.jogadores[perm.dono];
  if (dono.indestrutivelAte >= G.turno && motivo === "dano") { perm.dano = resistenciaDe(G, perm) - 1; return false; }
  if (temKw(perm, "Perene") && motivo === "dano") { perm.dano = resistenciaDe(G, perm) - 1; return false; }
  dono.campo.splice(dono.campo.indexOf(perm), 1);
  dono.arquivo.push({ uid: perm.uid, nome: perm.nomeBase || perm.nome });
  evento(G, "destruida", { alvo: perm.uid, nome: perm.nome, dono: perm.dono, motivo });
  log(G, `${perm.nome} vai pro Arquivo.`);
  return true;
}
function checarMortes(G) {
  for (const j of Object.values(G.jogadores))
    for (const perm of [...j.campo])
      if (ehCriatura(perm) && (perm.dano >= resistenciaDe(G, perm) || perm.letal))
        destruir(G, perm, "dano");
}
function causarDanoCriatura(G, perm, qtd, fontePerm) {
  if (qtd <= 0) return 0;
  let dano = qtd;
  if (temKw(perm, "Baluarte")) dano = Math.max(0, dano - 1);
  perm.dano += dano;
  if (fontePerm && temKw(fontePerm, "Letal") && dano > 0) perm.letal = true;
  if (fontePerm && temKw(fontePerm, "Sustento") && dano > 0) {
    const dono = G.jogadores[fontePerm.dono];
    dono.vida += dano;
    evento(G, "cura-jogador", { jogador: dono.id, quantidade: dano, vida: dono.vida });
  }
  evento(G, "dano", { alvo: perm.uid, nome: perm.nome, dono: perm.dono,
    quantidade: dano, fonte: fontePerm && fontePerm.uid, fonteNome: fontePerm && fontePerm.nome });
  return dano;
}
function causarDanoJogador(G, jogador, qtd, fontePerm) {
  if (qtd <= 0) return;
  jogador.vida -= qtd;
  if (fontePerm && temKw(fontePerm, "Sustento")) {
    const dono = G.jogadores[fontePerm.dono]; dono.vida += qtd;
  }
  evento(G, "dano-jogador", { jogador: jogador.id, quantidade: qtd,
    vida: jogador.vida, fonte: fontePerm && fontePerm.uid,
    fonteNome: fontePerm && fontePerm.nome });
  log(G, `${nomeJogador(jogador)} sofre ${qtd} de dano (vida ${jogador.vida}).`);
  if (jogador.vida <= 0) fimDeJogo(G, oponente(G, jogador), "nocaute");
}
function fimDeJogo(G, vencedor, motivo) {
  if (G.fim) return;
  G.fim = { vencedor: vencedor.id, motivo };
  G.fase = "fim-de-jogo";
  log(G, `🏆 ${nomeJogador(vencedor)} vence por ${motivo === "nocaute" ? "NOCAUTE" : motivo}!`);
  evento(G, "vitoria", { vencedor: vencedor.id, motivo });
  mudou(G);
}
function entrarEmCampo(G, jogador, nome, opts) {
  opts = opts || {};
  const perm = { uid: opts.uid || UID++, nome, nomeBase: opts.nomeBase || nome,
    dono: jogador.id, virada: !!opts.virada, dano: opts.dano || 0,
    feito: false, letal: false, entrouTurno: G.turno, atacando: false,
    bloqueando: null, tempP: 0, tempR: 0, keywordsTemp: [], naoDesvira: false,
    transformacoes: 0 };
  jogador.campo.push(perm);
  evento(G, "entrar", { jogador: jogador.id, alvo: perm.uid, nome });
  if (ehCriatura(perm)) efeitoEntrada(G, jogador, perm, opts.alvoUid);
  checarMortes(G);
  return perm;
}
function alvoAuto(G, jogador, filtro) {
  const opp = oponente(G, jogador);
  const candidatos = [...criaturas(opp), ...criaturas(jogador)]
    .filter(p => !filtro || filtro(p));
  return candidatos.sort((a, b) => poderDe(G, b) - poderDe(G, a))[0] || null;
}
function acharPerm(G, uid) {
  for (const j of Object.values(G.jogadores)) {
    const p = j.campo.find(x => x.uid === uid);
    if (p) return p;
  }
  return null;
}
function efeitoEntrada(G, jogador, perm, alvoUid) {
  const opp = oponente(G, jogador);
  const alvo = alvoUid ? acharPerm(G, alvoUid) : null;
  const txt = carta(perm.nome).texto_v2 || "";
  const ev = modo => evento(G, "habilidade-carta", { jogador: jogador.id,
    nome: perm.nome, modo: modo || "entrada", texto: txt });
  switch (perm.nome) {
    case "Pintora de Altamira": case "Cartógrafa": ev(); break; /* Presságio: UI pode mostrar topo */
    case "Xamã das Cavernas": case "Curandeira do Mosteiro": case "Médico de Campanha": {
      ev(); const t = alvo && alvo.dono === jogador.id ? alvo :
        criaturas(jogador).filter(p => p.dano > 0).sort((a, b) => b.dano - a.dano)[0];
      if (t) curar(G, t, 2); break; }
    case "Escriba do Nilo": case "Monge Copista":
      ev(); comprar(G, jogador, 1); descartarPior(G, jogador); break;
    case "Hipátia de Alexandria": case "Galileu Galilei":
      ev(); comprar(G, jogador, 1); break;
    case "Cleópatra": case "Rainha Regente": case "Fotógrafa de Guerra":
      ev(); evento(G, "revelar-mao", { jogador: opp.id,
        cartas: opp.mao.map(c => c.nome) }); break;
    case "Grumete": { ev();
      const t = criaturas(jogador).find(p => p.virada && p !== perm);
      if (t) { t.virada = false; evento(G, "desvirar", { alvo: t.uid, nome: t.nome }); } break; }
    case "Rainha Nzinga": { ev();
      const t = alvo && alvo.dono === opp.id ? alvo : alvoAuto(G, jogador, p => p.dono === opp.id);
      if (t) { t.virada = true; t.naoDesvira = true;
        evento(G, "virar-criatura", { alvo: t.uid, nome: t.nome }); } break; }
    case "Pirata do Caribe": case "Arqueiro de Muralha": { ev();
      const t = alvo && alvo.dono === opp.id ? alvo : alvoAuto(G, jogador, p => p.dono === opp.id);
      if (t) causarDanoCriatura(G, t, 1, perm); break; }
    case "Marie Curie": { ev();
      const t = alvo && alvo.dono === opp.id ? alvo : alvoAuto(G, jogador, p => p.dono === opp.id);
      if (t) causarDanoCriatura(G, t, 1, perm);
      const meu = criaturas(jogador).filter(p => p !== perm)
        .sort((a, b) => resistenciaDe(G, b) - resistenciaDe(G, a))[0];
      if (meu) causarDanoCriatura(G, meu, 1, perm); break; }
    case "Leonardo, o Inventor": { ev();
      const idx = jogador.deck.findIndex(c => carta(c.nome).tipo_v2 === "Relíquia");
      if (idx >= 0) jogador.mao.push(jogador.deck.splice(idx, 1)[0]); break; }
    default: if (txt) ev("passiva");
  }
}
function efeitoDocumento(G, jogador, cd, alvoUid) {
  const opp = oponente(G, jogador);
  const alvo = alvoUid ? acharPerm(G, alvoUid) : null;
  evento(G, "habilidade-carta", { jogador: jogador.id, nome: cd.nome,
    modo: cd.tipo_v2 === "Intervenção" ? "intervencao" : "episodio", texto: cd.texto_v2 });
  switch (cd.nome) {
    case "Fogueira Antiga": {
      const t = alvo && alvo.dono === jogador.id ? alvo :
        criaturas(jogador).sort((a, b) => b.dano - a.dano)[0];
      if (t) curar(G, t, 3); break; }
    case "Pedra Lascada": case "Bula Papal": case "Canhão de Bordo": {
      const dano = cd.nome === "Pedra Lascada" ? 2 : 3;
      const t = alvo || alvoAuto(G, jogador, p => p.dono === opp.id);
      if (t && t.dono === opp.id) causarDanoCriatura(G, t, dano, null);
      else causarDanoJogador(G, opp, dano, null);
      break; }
    case "Tábua de Argila": comprar(G, jogador, 1); descartarPior(G, jogador); break;
    case "Manuscrito Perdido": case "Crônica do Reino": comprar(G, jogador, 2); break;
    case "Jornal da Manhã": comprar(G, jogador, 2); descartarPior(G, jogador); break;
    case "Escavação": {
      const idx = jogador.arquivo.map((c, i) => [c, i])
        .filter(([c]) => carta(c.nome) && carta(c.nome).tipo_v2 === "Personagem").pop();
      if (idx) jogador.mao.push(jogador.arquivo.splice(idx[1], 1)[0]);
      break; }
    case "Fotografia Antiga": {
      const idx = jogador.arquivo.map((c, i) => [c, i])
        .filter(([c]) => carta(c.nome) &&
          ["Intervenção", "Episódio"].includes(carta(c.nome).tipo_v2)).pop();
      if (idx) jogador.mao.push(jogador.arquivo.splice(idx[1], 1)[0]);
      break; }
    case "Fonte Falsa": { /* sem Marco na v2: devolve permanente pra mão */
      const t = alvo && alvo.dono === opp.id ? alvo :
        [...opp.campo].sort((a, b) => custoTotal(parseCusto(carta(b.nome).custo_v2, carta(b.nome).tempo)) -
          custoTotal(parseCusto(carta(a.nome).custo_v2, carta(a.nome).tempo)))[0];
      if (t) { opp.campo.splice(opp.campo.indexOf(t), 1);
        opp.mao.push({ uid: t.uid, nome: t.nomeBase || t.nome });
        evento(G, "devolver-mao", { alvo: t.uid, nome: t.nome, dono: opp.id }); }
      break; }
    case "Revisionismo": { /* sem Marco: exila carta do Arquivo e compra */
      if (opp.arquivo.length) opp.arquivo.pop();
      comprar(G, jogador, 1); break; }
    case "Rota de Fuga": {
      const t = alvo && alvo.dono === jogador.id ? alvo :
        criaturas(jogador).sort((a, b) => b.dano - a.dano)[0];
      if (t) { jogador.campo.splice(jogador.campo.indexOf(t), 1);
        jogador.mao.push({ uid: t.uid, nome: t.nomeBase || t.nome });
        evento(G, "devolver-mao", { alvo: t.uid, nome: t.nome, dono: jogador.id }); }
      break; }
    case "Greve Geral":
      for (const p of criaturas(opp)) { p.virada = true; p.naoDesvira = true;
        evento(G, "virar-criatura", { alvo: p.uid, nome: p.nome }); }
      break;
    default: break;
  }
  checarMortes(G);
}

/* ---------- criação / fluxo ---------- */
function criarJogo(minhaChave, hooks) {
  hooks = hooks || {};
  if (hooks.cartas) definirCartas(hooks.cartas);
  if (!HISTORIADORES[minhaChave]) minhaChave = "mira";
  let seed = hooks.seed != null ? hooks.seed : Math.floor(Math.random() * 1e9);
  const rng = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const chaves = Object.keys(HISTORIADORES).filter(c => c !== minhaChave);
  const outra = HISTORIADORES[hooks.oponente] && hooks.oponente !== minhaChave
    ? hooks.oponente : chaves[Math.floor(rng() * chaves.length)];
  const G = {
    hooks, rng, turno: 0, fase: "mulligan", atual: null, primeiro: null,
    prioridade: null, atacantes: [], bloqueios: {}, combateExtra: false,
    log: [], fim: null,
    jogadores: { voce: novoJogador("voce", minhaChave, rng),
                 ia: novoJogador("ia", outra, rng) }
  };
  for (const j of Object.values(G.jogadores)) comprar(G, j, 7);
  G.primeiro = rng() < 0.5 ? "voce" : "ia";
  log(G, `${nomeJogador(G.jogadores[G.primeiro])} começa. Vida 20, deck singleton de 40, historiador no Gabinete.`);

  const atual = () => G.jogadores[G.atual];
  const defensor = () => oponente(G, atual());

  function iniciarTurno() {
    G.turno++;
    const j = atual();
    for (const p of Object.values(G.jogadores)) {
      p.habUsada = false; p.teseUsada = false;
      p.imprensaUsada = false; p.adaUsada = false;
    }
    j.descontoReliquia = 0; j.descontoDocumento = 0; j.descontoProximaCriatura = 0;
    for (const perm of j.campo) {
      if (perm.naoDesvira) { perm.naoDesvira = false; }
      else perm.virada = false;
    }
    for (const f of j.fontes) f.virada = false;
    G.fase = "principal"; G.atacantes = []; G.bloqueios = {}; G.prioridade = null;
    evento(G, "turno", { jogador: j.id, turno: G.turno });
    log(G, `— Turno ${G.turno}: ${nomeJogador(j)} (vida ${j.vida}) —`);
    canalizar(G, j, 2);
    if (!(G.turno === 1)) comprar(G, j, 1);
    mudou(G);
  }
  function limparFimDeTurno() {
    for (const j of Object.values(G.jogadores)) {
      for (const perm of j.campo) {
        perm.dano = 0; perm.letal = false; perm.tempP = 0; perm.tempR = 0;
        perm.keywordsTemp = []; perm.atacando = false; perm.bloqueando = null;
      }
      while (j.mao.length > 7) descartarPior(G, j);
    }
    G.atacantes = []; G.bloqueios = {};
  }

  const jogo = {
    estado: G, HISTORIADORES, TEMPOS,
    cartaDe: nome => carta(nome),
    poderDe: perm => poderDe(G, perm),
    resistenciaDe: perm => resistenciaDe(G, perm),
    keywordsDe, custoDe: (jogador, nome) => custoCarta(jogador, carta(nome)),
    podePagar: (jogador, custo) => podePagar(jogador, custo),

    manterMao() {
      if (G.fase !== "mulligan") return false;
      G.atual = G.primeiro;
      iniciarTurno();
      return true;
    },
    mulligan() {
      if (G.fase !== "mulligan") return false;
      const j = G.jogadores.voce;
      j.mulligans++;
      j.deck.push(...j.mao); j.mao = [];
      for (let i = j.deck.length - 1; i > 0; i--) {
        const k = Math.floor(rng() * (i + 1)); [j.deck[i], j.deck[k]] = [j.deck[k], j.deck[i]];
      }
      comprar(G, j, Math.max(4, 7 - j.mulligans));
      mudou(G); return true;
    },

    podeJogar(jogador, idx) {
      const inst = jogador.mao[idx]; if (!inst || G.fim) return false;
      const cd = carta(inst.nome);
      const { custo } = custoCarta(jogador, cd);
      if (!podePagar(jogador, custo)) return false;
      if (cd.tipo_v2 === "Intervenção")
        return (G.fase === "resposta" && G.prioridade === jogador.id) ||
               (jogador === atual() && ["principal", "principal2"].includes(G.fase));
      return jogador === atual() && ["principal", "principal2"].includes(G.fase);
    },
    jogarCarta(idx, jogadorId, alvoUid) {
      const jogador = G.jogadores[jogadorId || G.atual];
      if (!jogo.podeJogar(jogador, idx)) return false;
      const inst = jogador.mao[idx], cd = carta(inst.nome);
      const { custo, anacronismo } = custoCarta(jogador, cd);
      if (!pagar(G, jogador, custo, cd.nome)) return false;
      jogador.mao.splice(idx, 1);
      if (jogador.descontoProximaCriatura && cd.tipo_v2 === "Personagem")
        jogador.descontoProximaCriatura = 0;
      if (jogador.descontoReliquia && ["Relíquia", "Instituição"].includes(cd.tipo_v2))
        jogador.descontoReliquia = 0;
      if (jogador.descontoDocumento && ["Intervenção", "Episódio"].includes(cd.tipo_v2))
        jogador.descontoDocumento = 0;
      if (jogador.campo.some(p => p.nome === "Imprensa") &&
          ["Intervenção", "Episódio"].includes(cd.tipo_v2)) jogador.imprensaUsada = true;
      evento(G, "jogar", { jogador: jogador.id, nome: cd.nome, tipo: cd.tipo_v2,
        tempo: cd.tempo, anacronismo });
      log(G, `${nomeJogador(jogador)} joga ${cd.nome}${anacronismo ? " (Anacronismo!)" : ""}.`);
      if (["Personagem", "Relíquia", "Instituição"].includes(cd.tipo_v2)) {
        entrarEmCampo(G, jogador, cd.nome, { uid: inst.uid, alvoUid });
      } else {
        efeitoDocumento(G, jogador, cd, alvoUid);
        jogador.arquivo.push(inst);
      }
      const ada = jogador.campo.find(p => p.nome === "Ada Lovelace");
      if (ada && ["Intervenção", "Episódio"].includes(cd.tipo_v2) && !jogador.adaUsada) {
        jogador.adaUsada = true; comprar(G, jogador, 1);
      }
      mudou(G); return true;
    },

    custoHabilidade(jogador) { return { ...CUSTO_HAB, evid: {} }; },
    custoTese(jogador) {
      const t = HISTORIADORES[jogador.historiador].tempos;
      return { energia: 3, evid: { [t[0]]: 1, [t[1]]: 1 }, evidQualquer: 0 };
    },
    podeAtivar(jogador, tipo) {
      if (G.fim) return false;
      const naJanela = (jogador === atual() && ["principal", "principal2"].includes(G.fase)) ||
        (G.fase === "resposta" && G.prioridade === jogador.id);
      if (!naJanela) return false;
      if (tipo === "habilidade")
        return !jogador.habUsada && podePagar(jogador, jogo.custoHabilidade(jogador)) &&
          (!DESCARTA_HAB[jogador.historiador] || jogador.mao.length > 0);
      return !jogador.teseUsada && podePagar(jogador, jogo.custoTese(jogador));
    },
    ativarHabilidade(jogadorId, alvoUid) {
      const jogador = G.jogadores[jogadorId || G.atual];
      if (!jogo.podeAtivar(jogador, "habilidade")) return false;
      pagar(G, jogador, jogo.custoHabilidade(jogador), "habilidade");
      if (DESCARTA_HAB[jogador.historiador]) descartarPior(G, jogador);
      jogador.habUsada = true;
      const hist = HISTORIADORES[jogador.historiador];
      evento(G, "habilidade", { jogador: jogador.id, historiador: hist.nome, texto: hist.habilidade });
      log(G, `✦ ${hist.nome}: ${hist.habilidade.split("—")[0].trim()}`);
      const alvo = alvoUid ? acharPerm(G, alvoUid) : null;
      switch (jogador.historiador) {
        case "mira": {
          const topo = jogador.deck[jogador.deck.length - 1];
          evento(G, "olhar-topo", { jogador: jogador.id, nome: topo && topo.nome });
          if (topo && carta(topo.nome).tipo_v2 === "Personagem") {
            jogador.mao.push(jogador.deck.pop()); descartarPior(G, jogador);
          } else if (topo) jogador.deck.unshift(jogador.deck.pop());
          break; }
        case "bento": {
          const t = alvo && alvo.dono === jogador.id ? alvo :
            criaturas(jogador).sort((a, b) => b.dano - a.dano)[0];
          if (t) curar(G, t, 3);
          for (const p of criaturas(jogador)) if (p !== t) curar(G, p, 1);
          break; }
        case "cora": {
          const t = alvo && alvo.dono === jogador.id ? alvo :
            criaturas(jogador).sort((a, b) => poderDe(G, b) - poderDe(G, a))[0];
          if (t) { t.keywordsTemp.push("Elevado");
            evento(G, "ganha-keyword", { alvo: t.uid, nome: t.nome, keyword: "Elevado" }); }
          break; }
        case "ravi": comprar(G, jogador, 2); break;
        case "helena": jogador.descontoReliquia = 2; break;
        case "tomas": {
          const topo = jogador.deck.slice(-2);
          evento(G, "olhar-topo", { jogador: jogador.id, cartas: topo.map(c => c.nome) });
          break; }
        case "zara": {
          const t = alvo && alvo.dono === jogador.id ? alvo :
            criaturas(jogador).sort((a, b) => poderDe(G, b) - poderDe(G, a))[0];
          if (t) { t.tempP += 2;
            evento(G, "buff", { alvo: t.uid, nome: t.nome, poder: 2, resistencia: 0 }); }
          break; }
        case "ines": jogador.descontoDocumento = 2; break;
        case "caio": {
          const t = alvo && alvo.dono === jogador.id ? alvo :
            criaturas(jogador).sort((a, b) => b.dano - a.dano)[0];
          if (t) curar(G, t, 4);
          break; }
        case "valentina": {
          let n = 0;
          for (const f of jogador.fontes) if (f.virada && n < 2) { f.virada = false; n++; }
          evento(G, "desvirar-fontes", { jogador: jogador.id, quantidade: n });
          break; }
      }
      mudou(G); return true;
    },
    ativarTese(jogadorId, alvoUid) {
      const jogador = G.jogadores[jogadorId || G.atual];
      if (!jogo.podeAtivar(jogador, "tese")) return false;
      pagar(G, jogador, jogo.custoTese(jogador), "tese");
      jogador.teseUsada = true;
      const hist = HISTORIADORES[jogador.historiador];
      evento(G, "tese", { jogador: jogador.id, historiador: hist.nome, texto: hist.tese });
      log(G, `🔴 TESE de ${hist.nome}: ${hist.tese.split("—")[0].trim()}`);
      const reanimar = max => {
        let feitos = 0;
        for (let i = jogador.arquivo.length - 1; i >= 0 && feitos < max; i--) {
          const c = jogador.arquivo[i];
          if (carta(c.nome) && carta(c.nome).tipo_v2 === "Personagem") {
            jogador.arquivo.splice(i, 1);
            entrarEmCampo(G, jogador, c.nome, { uid: c.uid, virada: true,
              dano: max > 1 ? 1 : 0 });
            feitos++;
          }
        }
      };
      switch (jogador.historiador) {
        case "mira": reanimar(1); break;
        case "bento":
          jogador.indestrutivelAte = G.turno;
          comprar(G, jogador, 1); canalizar(G, jogador, 1); break;
        case "cora": {
          const idx = jogador.deck.map((c, i) => [c, i])
            .filter(([c]) => carta(c.nome).tipo_v2 === "Personagem")
            .sort((a, b) => custoTotal(parseCusto(carta(b[0].nome).custo_v2, carta(b[0].nome).tempo)) -
                            custoTotal(parseCusto(carta(a[0].nome).custo_v2, carta(a[0].nome).tempo)))[0];
          if (idx) jogador.mao.push(jogador.deck.splice(idx[1], 1)[0]);
          jogador.descontoProximaCriatura = 2; break; }
        case "ravi": reanimar(2); break;
        case "helena": for (const p of criaturas(jogador)) curar(G, p, 99); break;
        case "tomas": comprar(G, jogador, 3); descartarPior(G, jogador); break;
        case "zara":
          comprar(G, jogador, 2);
          for (const p of criaturas(jogador)) if (p.atacando) p.virada = false;
          G.combateExtra = true; break;
        case "ines": canalizar(G, jogador, 2); comprar(G, jogador, 1); break;
        case "caio": {
          comprar(G, jogador, 1);
          for (const p of criaturas(jogador)) curar(G, p, 99);
          const t = alvoUid ? acharPerm(G, alvoUid) :
            criaturas(jogador).find(p => p.virada);
          if (t && t.dono === jogador.id) { t.virada = false;
            evento(G, "desvirar", { alvo: t.uid, nome: t.nome }); }
          break; }
        case "valentina": comprar(G, jogador, 2); canalizar(G, jogador, 2); break;
      }
      checarMortes(G); mudou(G); return true;
    },

    /* Transformação (Mito): custo + requisito. Padrão: marcador de Feito.
       Dados podem trazer carta.transformacao = { custo:"2+◆◆",
       requisito:{tipo:"sacrificio"|"instituicao"|"arquivo-criaturas"|"feito",
       quantidade:n} } — frente de cartas/mitos pode sobrescrever. */
    infoTransformacao(perm) {
      const cd = carta(perm.nome);
      if (!cd.transforma_em) return null;
      const t = cd.transformacao || {};
      const custoTxt = t.custo ||
        (cd.texto_v2.match(/([\d+◆]+),/) || [])[1] || "1+◆";
      return { para: cd.transforma_em,
        custo: parseCusto(custoTxt, cd.tempo),
        requisito: t.requisito || { tipo: "feito", quantidade: 1 } };
    },
    podeTransformar(jogador, perm) {
      const info = jogo.infoTransformacao(perm);
      if (!info || G.fim) return false;
      if (!(jogador === atual() && ["principal", "principal2"].includes(G.fase))) return false;
      if (!podePagar(jogador, info.custo)) return false;
      const req = info.requisito;
      if (req.tipo === "feito") return perm.feito;
      if (req.tipo === "sacrificio")
        return criaturas(jogador).filter(p => p !== perm).length >= (req.quantidade || 1);
      if (req.tipo === "instituicao")
        return jogador.campo.some(p => carta(p.nome).tipo_v2 === "Instituição");
      if (req.tipo === "arquivo-criaturas")
        return jogador.arquivo.filter(c => carta(c.nome) &&
          carta(c.nome).tipo_v2 === "Personagem").length >= (req.quantidade || 3);
      return true;
    },
    transformar(uid, jogadorId, sacrificioUid) {
      const jogador = G.jogadores[jogadorId || G.atual];
      const perm = jogador.campo.find(p => p.uid === uid);
      if (!perm || !jogo.podeTransformar(jogador, perm)) return false;
      const info = jogo.infoTransformacao(perm);
      pagar(G, jogador, info.custo, "transformacao");
      if (info.requisito.tipo === "feito") perm.feito = false;
      if (info.requisito.tipo === "sacrificio") {
        const vitima = sacrificioUid ? acharPerm(G, sacrificioUid) :
          criaturas(jogador).filter(p => p !== perm)
            .sort((a, b) => poderDe(G, a) - poderDe(G, b))[0];
        if (vitima) { evento(G, "sacrificio", { alvo: vitima.uid, nome: vitima.nome });
          destruir(G, vitima, "sacrificio"); }
      }
      const de = perm.nome;
      perm.nome = info.para; perm.transformacoes++;
      evento(G, "transformar", { jogador: jogador.id, alvo: perm.uid, de, para: perm.nome });
      log(G, `§ ${de} se transforma em ${perm.nome}!`);
      if (perm.nome === "Voz das Ruas, Mito Urbano")
        for (const p of criaturas(defensor())) causarDanoCriatura(G, p, 1, perm);
      if (perm.nome === "Santa Joana, Voz das Chamas")
        for (const p of criaturas(jogador)) curar(G, p, 99);
      checarMortes(G); mudou(G); return true;
    },

    /* ---------- combate ---------- */
    podeAtacar(perm) {
      return ehCriatura(perm) && !perm.virada &&
        (perm.entrouTurno < G.turno || temKw(perm, "Ímpeto"));
    },
    declararAtacantes(uids) {
      if (G.fase !== "principal" && !(G.fase === "principal2" && G.combateExtra)) return false;
      const jogador = atual();
      G.atacantes = [];
      for (const uid of uids || []) {
        const perm = jogador.campo.find(p => p.uid === uid);
        if (!perm || !jogo.podeAtacar(perm)) continue;
        perm.atacando = true;
        if (!temKw(perm, "Guarda")) perm.virada = true;
        G.atacantes.push(uid);
        evento(G, "atacar", { jogador: jogador.id, atacante: uid, nome: perm.nome,
          alvo: defensor().id, poder: poderDe(G, perm) });
      }
      if (!G.atacantes.length) {
        G.fase = G.fase === "principal" ? "principal2" : "principal2";
        G.combateExtra = false;
        evento(G, "fase", { fase: G.fase, jogador: jogador.id });
        mudou(G); return true;
      }
      G.fase = "bloqueadores"; G.bloqueios = {};
      log(G, `⚔ ${nomeJogador(jogador)} ataca com ${G.atacantes.length} criatura(s)!`);
      evento(G, "fase", { fase: G.fase, jogador: defensor().id });
      mudou(G); return true;
    },
    bloqueadoresLegais(atacanteUid) {
      const atk = acharPerm(G, atacanteUid);
      if (!atk) return [];
      return criaturas(defensor()).filter(p => !p.virada && !p.bloqueando &&
        (!temKw(atk, "Elevado") || temKw(p, "Elevado") || temKw(p, "Alcance")));
    },
    declararBloqueadores(mapa) {
      if (G.fase !== "bloqueadores") return false;
      const usados = new Set();
      G.bloqueios = {};
      for (const [atkUid, blkUids] of Object.entries(mapa || {})) {
        const atk = acharPerm(G, +atkUid);
        if (!atk || !G.atacantes.includes(+atkUid)) continue;
        const legais = (blkUids || []).filter(uid => {
          const p = acharPerm(G, uid);
          return p && !usados.has(uid) &&
            jogo.bloqueadoresLegais(+atkUid).some(x => x.uid === uid);
        });
        if (temKw(atk, "Cerco") && legais.length === 1) continue;
        G.bloqueios[atkUid] = legais;
        for (const uid of legais) {
          usados.add(uid);
          const p = acharPerm(G, uid);
          p.bloqueando = +atkUid;
          evento(G, "bloquear", { jogador: defensor().id, bloqueador: uid,
            nome: p.nome, atacante: +atkUid, atacanteNome: atk.nome });
        }
      }
      G.fase = "resposta"; G.prioridade = defensor().id;
      evento(G, "fase", { fase: "resposta", jogador: G.prioridade });
      mudou(G); return true;
    },
    passarPrioridade() {
      if (G.fase !== "resposta") return false;
      if (G.prioridade === defensor().id) {
        G.prioridade = atual().id;
        evento(G, "fase", { fase: "resposta", jogador: G.prioridade });
        mudou(G); return true;
      }
      resolverCombate();
      return true;
    },
    avancarFase() {
      if (G.fim) return false;
      if (G.fase === "principal") return jogo.declararAtacantes([]);
      if (G.fase === "principal2" && G.combateExtra) return jogo.declararAtacantes([]);
      if (G.fase === "principal2") return jogo.encerrarTurno();
      return false;
    },
    encerrarTurno() {
      if (!["principal", "principal2"].includes(G.fase)) return false;
      limparFimDeTurno();
      G.atual = defensor().id;
      G.combateExtra = false;
      iniciarTurno();
      return true;
    },
    acoesLegais(jogadorId) {
      const jogador = G.jogadores[jogadorId];
      return {
        cartasJogaveis: jogador.mao.map((c, i) => i).filter(i => jogo.podeJogar(jogador, i)),
        atacantes: jogador === atual() && G.fase === "principal"
          ? criaturas(jogador).filter(p => jogo.podeAtacar(p)).map(p => p.uid) : [],
        habilidade: jogo.podeAtivar(jogador, "habilidade"),
        tese: jogo.podeAtivar(jogador, "tese"),
        transformar: criaturas(jogador).filter(p => jogo.podeTransformar(jogador, p))
          .map(p => p.uid)
      };
    }
  };

  function resolverCombate() {
    const jogador = atual(), def = defensor();
    G.fase = "dano-combate"; G.prioridade = null;
    evento(G, "fase", { fase: "dano-combate", jogador: jogador.id });
    const passo = iniciativa => {
      const danos = []; /* [alvoPerm|null, qtd, fontePerm] */
      for (const atkUid of G.atacantes) {
        const atk = acharPerm(G, atkUid);
        if (!atk) continue;
        const temIniciativa = temKw(atk, "Iniciativa");
        if (iniciativa !== temIniciativa) continue;
        let poder = poderDe(G, atk);
        const blks = (G.bloqueios[atkUid] || []).map(uid => acharPerm(G, uid)).filter(Boolean);
        if (!blks.length) {
          danos.push([null, poder, atk]);
        } else {
          for (const blk of blks) {
            if (poder <= 0) break;
            const letal = Math.max(0, resistenciaDe(G, blk) - blk.dano);
            const qtd = Math.min(poder, Math.max(letal, 1));
            danos.push([blk, qtd, atk]); poder -= qtd;
          }
          if (poder > 0 && temKw(atk, "Avanço")) danos.push([null, poder, atk]);
        }
      }
      for (const [atkUid, blkUids] of Object.entries(G.bloqueios)) {
        const atk = acharPerm(G, +atkUid);
        if (!atk) continue;
        for (const uid of blkUids) {
          const blk = acharPerm(G, uid);
          if (!blk) continue;
          if (iniciativa !== temKw(blk, "Iniciativa")) continue;
          danos.push([atk, poderDe(G, blk), blk]);
        }
      }
      for (const [alvo, qtd, fonte] of danos) {
        if (alvo) causarDanoCriatura(G, alvo, qtd, fonte);
        else causarDanoJogador(G, def, qtd, fonte);
        if (G.fim) return;
      }
      checarMortes(G);
    };
    passo(true);
    if (!G.fim) passo(false);
    for (const uid of G.atacantes) {
      const p = acharPerm(G, uid);
      if (p) { p.feito = true; p.atacando = false; }
    }
    for (const p of criaturas(def)) if (p.bloqueando) { p.feito = true; p.bloqueando = null; }
    G.atacantes = []; G.bloqueios = {};
    if (!G.fim) {
      G.fase = "principal2";
      evento(G, "fase", { fase: "principal2", jogador: jogador.id });
    }
    mudou(G);
  }

  return jogo;
}

const api = { criarJogo, HISTORIADORES, TEMPOS, montarDeck, definirCartas,
  parseCusto, LINHAS_MITO };
global.AcervoMotorV2 = api;
if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
